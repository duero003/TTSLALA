import {
  ALLOWED_CATEGORIES,
  MAX_CLUE_LENGTH,
  MAX_DIFFICULTY,
  MAX_WORD_LENGTH,
  MIN_DIFFICULTY,
  MIN_WORD_LENGTH,
} from "../../config/game";
import type { CsvRecord } from "./parse-csv";

export const CSV_HEADER = ["word", "clue", "difficulty", "category"] as const;

export type WordEntry = {
  word: string;
  difficulty: number;
  category: string;
  /** One or more distinct clues (alternate clues come from repeated rows). */
  clues: string[];
};

export type RowIssue = {
  line: number;
  word: string;
  problems: string[];
};

export type ValidationResult = {
  entries: WordEntry[];
  issues: RowIssue[];
  rowCount: number;
};

// Common Indonesian suffixes: "kucingnya", "bukuku", "mejaan" still give the answer away.
const ANSWER_SUFFIXES = new Set(["NYA", "KU", "MU", "LAH", "KAH", "AN", "KAN", "I"]);

/** True when the clue contains the answer as a whole word (or with a common suffix). */
export function clueContainsAnswer(clue: string, word: string): boolean {
  const tokens = clue
    .toUpperCase()
    .split(/[^A-Z]+/)
    .filter(Boolean);
  return tokens.some((token) => {
    if (token === word) return true;
    return token.startsWith(word) && ANSWER_SUFFIXES.has(token.slice(word.length));
  });
}

export function validateRecords(records: CsvRecord[]): ValidationResult {
  const entries = new Map<string, WordEntry>();
  const firstLineOfWord = new Map<string, number>();
  const clueLine = new Map<string, number>();
  const issues: RowIssue[] = [];

  if (records.length === 0) {
    return {
      entries: [],
      issues: [{ line: 1, word: "(file)", problems: ["File kosong. Baris pertama harus header: word,clue,difficulty,category"] }],
      rowCount: 0,
    };
  }

  const [header, ...rows] = records;
  const headerFields = header.fields.map((f) => f.trim().toLowerCase());
  if (headerFields.join(",") !== CSV_HEADER.join(",")) {
    return {
      entries: [],
      issues: [
        {
          line: header.line,
          word: "(header)",
          problems: [`Header harus persis: ${CSV_HEADER.join(",")} (ketemu: ${headerFields.join(",")})`],
        },
      ],
      rowCount: rows.length,
    };
  }

  for (const row of rows) {
    const problems: string[] = [];

    if (row.fields.length !== CSV_HEADER.length) {
      issues.push({
        line: row.line,
        word: row.fields[0]?.trim() || "(kosong)",
        problems: [
          `Harus ada ${CSV_HEADER.length} kolom, ketemu ${row.fields.length}. Clue yang mengandung koma harus dibungkus tanda kutip "..."`,
        ],
      });
      continue;
    }

    const [rawWord, rawClue, rawDifficulty, rawCategory] = row.fields;

    // word
    const word = rawWord.trim().toUpperCase();
    const wordOk = /^[A-Z]+$/.test(word);
    if (!wordOk) {
      problems.push("word hanya boleh huruf A-Z (tanpa spasi, angka, tanda baca, atau huruf beraksen)");
    } else if (word.length < MIN_WORD_LENGTH || word.length > MAX_WORD_LENGTH) {
      problems.push(`word harus ${MIN_WORD_LENGTH}-${MAX_WORD_LENGTH} huruf (ini ${word.length})`);
    }

    // clue
    const clue = rawClue.trim().replace(/\s+/g, " ");
    if (clue === "") {
      problems.push("clue kosong");
    } else {
      const length = Array.from(clue).length;
      if (length > MAX_CLUE_LENGTH) problems.push(`clue ${length} karakter, maksimal ${MAX_CLUE_LENGTH}`);
      if (/\(\s*\d+\s*huruf\s*\)/i.test(clue)) problems.push('clue tidak boleh memuat "(n huruf)"; UI sudah menampilkan panjang jawaban');
      if (wordOk && clueContainsAnswer(clue, word)) problems.push("clue memuat jawabannya sendiri");
    }

    // difficulty
    const difficultyText = rawDifficulty.trim();
    const difficulty = Number(difficultyText);
    if (difficultyText === "" || !Number.isInteger(difficulty) || difficulty < MIN_DIFFICULTY || difficulty > MAX_DIFFICULTY) {
      problems.push(`difficulty harus ${MIN_DIFFICULTY}, 2, atau ${MAX_DIFFICULTY} (ketemu "${difficultyText}")`);
    }

    // category
    const category = rawCategory.trim().toLowerCase();
    if (!ALLOWED_CATEGORIES.includes(category)) {
      problems.push(`category harus salah satu dari: ${ALLOWED_CATEGORIES.join(", ")} (ketemu "${rawCategory.trim()}")`);
    }

    // consistency with earlier rows of the same word
    if (problems.length === 0) {
      const existing = entries.get(word);
      if (existing) {
        const firstLine = firstLineOfWord.get(word);
        if (existing.difficulty !== difficulty) {
          problems.push(`difficulty ${difficulty} beda dengan baris ${firstLine} untuk kata yang sama (${existing.difficulty})`);
        }
        if (existing.category !== category) {
          problems.push(`category "${category}" beda dengan baris ${firstLine} untuk kata yang sama ("${existing.category}")`);
        }
      }
      const clueKey = `${word}\u0000${clue.toLowerCase()}`;
      const sameClueLine = clueLine.get(clueKey);
      if (sameClueLine !== undefined) {
        problems.push(`clue sama persis dengan baris ${sameClueLine}`);
      }

      if (problems.length === 0) {
        if (existing) {
          existing.clues.push(clue);
        } else {
          entries.set(word, { word, difficulty, category, clues: [clue] });
          firstLineOfWord.set(word, row.line);
        }
        clueLine.set(clueKey, row.line);
      }
    }

    if (problems.length > 0) {
      issues.push({ line: row.line, word: word || "(kosong)", problems });
    }
  }

  return { entries: Array.from(entries.values()), issues, rowCount: rows.length };
}
