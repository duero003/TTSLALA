// All database access for the puzzle API. Server-only: uses the service role key.
import { z } from "zod";
import { MAX_WORD_LENGTH, MIN_WORD_LENGTH, WORD_POOL_CACHE_SECONDS } from "@/config/game";
// ASSUMPTION: session 2 helper. Change this one import if your helper is named differently.
import { getServiceClient } from "@/lib/supabase/server";
import {
  clientLayoutSchema,
  hintsUsedSchema,
  levelSchema,
  storedProgressSchema,
} from "./schemas";
import type { ClientLayout, StoredProgress } from "./schemas";
import type { Level, StoredSolution, WordEntry } from "./types";

// --- Session rows --------------------------------------------------------------

// Explicit column list: `solution` and `seed` are NEVER selected for reads.
// (seed + word bank snapshot can regenerate the solution, so it is as secret as it.)
const SESSION_COLUMNS =
  "id, user_id, level, is_daily, daily_date, layout, progress, hints_used, elapsed_seconds, status, started_at, updated_at, finished_at";

const sessionRowSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid().nullable(),
  level: levelSchema,
  is_daily: z.boolean(),
  daily_date: z.string().nullable(),
  layout: clientLayoutSchema,
  progress: storedProgressSchema,
  hints_used: hintsUsedSchema,
  elapsed_seconds: z.number().int(),
  status: z.enum(["active", "completed", "gave_up"]),
  started_at: z.string(),
  updated_at: z.string(),
  finished_at: z.string().nullable(),
});
export type SessionRow = z.infer<typeof sessionRowSchema>;

export interface NewSessionInput {
  userId: string | null;
  level: Level;
  seed: string;
  layout: ClientLayout;
  solution: StoredSolution;
  isDaily?: boolean;
  dailyDate?: string | null;
}

export async function insertSession(input: NewSessionInput): Promise<string> {
  const { data, error } = await getServiceClient()
    .from("puzzle_sessions")
    .insert({
      user_id: input.userId,
      level: input.level,
      seed: input.seed,
      is_daily: input.isDaily ?? false,
      daily_date: input.dailyDate ?? null,
      layout: input.layout,
      solution: input.solution,
    })
    .select("id")
    .single();
  if (error) throw new Error(`insert puzzle_sessions: ${error.message}`);
  return z.object({ id: z.string().uuid() }).parse(data).id;
}

export async function getSession(id: string): Promise<SessionRow | null> {
  const { data, error } = await getServiceClient()
    .from("puzzle_sessions")
    .select(SESSION_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`select puzzle_sessions: ${error.message}`);
  if (!data) return null;
  return sessionRowSchema.parse(data);
}

/** Returns false when the session is no longer active (finished / gave up meanwhile). */
export async function saveProgress(
  id: string,
  progress: StoredProgress,
  elapsedSeconds: number,
): Promise<boolean> {
  const { data, error } = await getServiceClient()
    .from("puzzle_sessions")
    .update({
      progress,
      elapsed_seconds: elapsedSeconds,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("status", "active")
    .select("id");
  if (error) throw new Error(`update puzzle_sessions: ${error.message}`);
  return (data?.length ?? 0) > 0;
}

// --- Word pool (input for the generator) ----------------------------------------

const wordRowSchema = z.object({
  id: z.number().int(),
  word: z.string().regex(/^[A-Z]+$/),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  clues: z.array(z.object({ id: z.number().int(), clue: z.string(), active: z.boolean() })),
});

// Supabase caps one response at max_rows (default 1000), so page in small chunks.
const PAGE_SIZE = 500;

async function fetchWordPool(): Promise<WordEntry[]> {
  const db = getServiceClient();
  const pool: WordEntry[] = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await db
      .from("words")
      .select("id, word, difficulty, clues(id, clue, active)")
      .eq("active", true)
      .gte("length", MIN_WORD_LENGTH)
      .lte("length", MAX_WORD_LENGTH)
      .order("id", { ascending: true }) // stable order = reproducible generation
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(`select words: ${error.message}`);

    const rows = z.array(wordRowSchema).parse(data);
    for (const row of rows) {
      const clues = row.clues
        .filter((c) => c.active)
        .sort((a, b) => a.id - b.id)
        .map((c) => ({ id: c.id, text: c.clue }));
      if (clues.length === 0) continue; // a word without an active clue cannot be used
      pool.push({ id: row.id, word: row.word, difficulty: row.difficulty, clues });
    }
    if (rows.length < PAGE_SIZE) break;
  }

  if (pool.length === 0) throw new Error("Word bank is empty (did you run the import script?)");
  return pool;
}

let poolCache: { expiresAt: number; promise: Promise<WordEntry[]> } | null = null;

/**
 * Cached per server instance for WORD_POOL_CACHE_SECONDS, so most requests skip
 * the database round trips and stay well inside the 2 s generation budget.
 * Concurrent callers share one in-flight fetch.
 */
export function loadWordPool(now: number = Date.now()): Promise<WordEntry[]> {
  if (poolCache && poolCache.expiresAt > now) return poolCache.promise;

  const promise = fetchWordPool().catch((err: unknown) => {
    if (poolCache?.promise === promise) poolCache = null; // do not cache failures
    throw err;
  });
  poolCache = { expiresAt: now + WORD_POOL_CACHE_SECONDS * 1000, promise };
  return promise;
}


export interface DailyPuzzleRow {
  date: string;
  level: "sedang";
  seed: string;
  layout: ClientLayout;
  solution: StoredSolution;
}

const dailyPuzzleSchema = z.object({
  date: z.string(),
  level: z.literal("sedang"),
  seed: z.string(),
  layout: clientLayoutSchema,
  solution: z.object({
    grid: z.array(z.array(z.string().nullable())),
    entries: z.array(z.object({
      number: z.number().int(), direction: z.enum(["across","down"]),
      word: z.string(), wordId: z.number().int(), clueId: z.number().int(),
    })),
  }),
});

export async function getDailyPuzzle(date: string): Promise<DailyPuzzleRow | null> {
  const {data,error}=await getServiceClient().from("daily_puzzles").select("date,level,seed,layout,solution").eq("date",date).maybeSingle();
  if(error) throw new Error(`select daily_puzzles: ${error.message}`);
  return data ? dailyPuzzleSchema.parse(data) : null;
}

export async function insertDailyPuzzle(row: DailyPuzzleRow): Promise<void> {
  const {error}=await getServiceClient().from("daily_puzzles").upsert(row,{onConflict:"date",ignoreDuplicates:true});
  if(error) throw new Error(`insert daily_puzzles: ${error.message}`);
}

export async function getDailySession(userId: string | null, date: string): Promise<SessionRow | null> {
  let query=getServiceClient().from("puzzle_sessions").select(SESSION_COLUMNS)
    .eq("is_daily",true).eq("daily_date",date).in("status",["active","completed"])
    .order("started_at",{ascending:false}).limit(1);
  query=userId ? query.eq("user_id",userId) : query.is("user_id",null);
  const {data,error}=await query.maybeSingle();
  if(error) throw new Error(`select daily session: ${error.message}`);
  return data ? sessionRowSchema.parse(data) : null;
}
