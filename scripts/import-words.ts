// Import data/words.csv into Supabase (tables: words, clues).
//
// Usage:
//   npm run import-words               -> validate, then upsert into Supabase
//   npm run import-words -- --dry-run  -> validate only (no database access)
//
// Behaviour:
// - Validates EVERY row and reports ALL problems. If any row is invalid, nothing is written.
// - Idempotent: safe to run repeatedly.
// - words: upserted by `word` (difficulty/category come from the CSV; `active` is never touched).
// - clues: the CSV is the source of truth for the words it contains. Missing clues are
//   inserted, clues no longer in the CSV are set active = false (never deleted, so saved
//   sessions keep working), clues that are in the CSV are set active = true.
// - Words that exist in the database but not in the CSV are left alone.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { parseCsv } from "../lib/words/parse-csv";
import { validateRecords } from "../lib/words/validate";

const CSV_PATH = resolve(process.cwd(), "data/words.csv");
const WRITE_BATCH = 500;
const ID_BATCH = 200;
const PAGE_SIZE = 1000;
const MAX_ANNOTATIONS = 10;

type WordRow = { id: number; word: string };
type ClueRow = { id: number; word_id: number; clue: string; active: boolean };
type Page = { data: unknown; error: { message: string } | null };

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

async function fetchAll<T>(fetchPage: (from: number, to: number) => PromiseLike<Page>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await fetchPage(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < PAGE_SIZE) break;
  }
  return out;
}

function annotate(line: number, message: string): void {
  if (process.env.GITHUB_ACTIONS !== "true") return;
  const safe = message.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
  console.log(`::error file=data/words.csv,line=${line}::${safe}`);
}

async function main(): Promise<number> {
  const dryRun = process.argv.includes("--dry-run");

  let text: string;
  try {
    text = readFileSync(CSV_PATH, "utf8");
  } catch {
    console.error("GAGAL: file data/words.csv tidak ditemukan. Buat dulu file-nya (header: word,clue,difficulty,category).");
    return 1;
  }

  const parsed = parseCsv(text);
  if (parsed.error) {
    console.error(`GAGAL: format CSV rusak.\n${parsed.error}`);
    annotate(1, parsed.error);
    return 1;
  }

  const { entries, issues, rowCount } = validateRecords(parsed.records);

  if (issues.length > 0) {
    console.error(`GAGAL: ${issues.length} baris bermasalah dari ${rowCount} baris. Tidak ada yang ditulis ke database.\n`);
    for (const issue of issues) {
      console.error(`Baris ${issue.line} [${issue.word}]`);
      for (const problem of issue.problems) console.error(`  - ${problem}`);
    }
    issues.slice(0, MAX_ANNOTATIONS).forEach((issue) => annotate(issue.line, `${issue.word}: ${issue.problems.join("; ")}`));
    return 1;
  }

  const clueCount = entries.reduce((sum, e) => sum + e.clues.length, 0);
  console.log(`CSV valid: ${rowCount} baris -> ${entries.length} kata unik, ${clueCount} clue.`);

  if (dryRun) {
    console.log("Mode --dry-run: tidak ada yang ditulis ke database.");
    return 0;
  }

  if (entries.length < 1000) {
    console.warn(`PERINGATAN: bank saat ini ${entries.length} kata unik. PRD merekomendasikan minimal 1.000 kata untuk peluncuran; bank starter ini tetap dapat diimpor sementara.`);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error("GAGAL: NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY harus diisi (di GitHub: Settings > Secrets and variables > Actions).");
    return 1;
  }
  const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  // 1. words
  const existingWords = await fetchAll<WordRow>((from, to) =>
    supabase.from("words").select("id, word").order("id").range(from, to),
  );
  const existingWordSet = new Set(existingWords.map((w) => w.word));
  const newWordCount = entries.filter((e) => !existingWordSet.has(e.word)).length;

  const idByWord = new Map<string, number>();
  for (const batch of chunk(entries, WRITE_BATCH)) {
    const payload = batch.map((e) => ({ word: e.word, difficulty: e.difficulty, category: e.category }));
    const { data, error } = await supabase.from("words").upsert(payload, { onConflict: "word" }).select("id, word");
    if (error) throw new Error(`Gagal upsert tabel words: ${error.message}`);
    for (const row of (data ?? []) as WordRow[]) idByWord.set(row.word, row.id);
  }

  // 2. clues
  const desired = new Map<string, { word_id: number; clue: string }>();
  for (const entry of entries) {
    const wordId = idByWord.get(entry.word);
    if (wordId === undefined) throw new Error(`ID untuk kata ${entry.word} tidak ditemukan setelah upsert.`);
    for (const clue of entry.clues) {
      desired.set(`${wordId}\u0000${clue}`, { word_id: wordId, clue });
    }
  }
  const csvWordIds = new Set(idByWord.values());

  const existingClues = await fetchAll<ClueRow>((from, to) =>
    supabase.from("clues").select("id, word_id, clue, active").order("id").range(from, to),
  );

  const existingKeys = new Set<string>();
  const activateIds: number[] = [];
  const deactivateIds: number[] = [];
  for (const row of existingClues) {
    if (!csvWordIds.has(row.word_id)) continue;
    const key = `${row.word_id}\u0000${row.clue}`;
    existingKeys.add(key);
    const shouldBeActive = desired.has(key);
    if (shouldBeActive && !row.active) activateIds.push(row.id);
    if (!shouldBeActive && row.active) deactivateIds.push(row.id);
  }

  const toInsert = Array.from(desired.entries())
    .filter(([key]) => !existingKeys.has(key))
    .map(([, value]) => ({ word_id: value.word_id, clue: value.clue, active: true }));

  // Insert first, then deactivate, so a word never has zero active clues midway.
  for (const batch of chunk(toInsert, WRITE_BATCH)) {
    const { error } = await supabase.from("clues").insert(batch);
    if (error) throw new Error(`Gagal insert tabel clues: ${error.message}`);
  }
  for (const batch of chunk(activateIds, ID_BATCH)) {
    const { error } = await supabase.from("clues").update({ active: true }).in("id", batch);
    if (error) throw new Error(`Gagal mengaktifkan clue: ${error.message}`);
  }
  for (const batch of chunk(deactivateIds, ID_BATCH)) {
    const { error } = await supabase.from("clues").update({ active: false }).in("id", batch);
    if (error) throw new Error(`Gagal menonaktifkan clue: ${error.message}`);
  }

  const untouched = existingWords.filter((w) => !idByWord.has(w.word)).length;
  console.log("Import selesai.");
  console.log(`  Kata: ${newWordCount} baru, ${entries.length - newWordCount} sudah ada (diperbarui).`);
  console.log(`  Clue: ${toInsert.length} baru, ${activateIds.length} diaktifkan lagi, ${deactivateIds.length} dinonaktifkan (sudah tidak ada di CSV).`);
  if (untouched > 0) console.log(`  Info: ${untouched} kata ada di database tapi tidak ada di CSV (dibiarkan apa adanya).`);
  return 0;
}

main()
  .then((code) => process.exit(code))
  .catch((err: unknown) => {
    console.error("GAGAL:", err instanceof Error ? err.message : err);
    process.exit(1);
  });
