// Shared plain types for the puzzle API (PRD sections 6.1, 18.5).
// Zod-derived types (ClientLayout, StoredProgress, ...) live in schemas.ts.

export const LEVEL_IDS = ["mudah", "sedang", "sulit", "mini7", "mini9"] as const;
export type Level = (typeof LEVEL_IDS)[number];

export type Direction = "across" | "down";
export type SessionStatus = "active" | "completed" | "gave_up";

// --- PRD 18.5 (verbatim contract) -------------------------------------------
export interface ProgressCell {
  letter: string;
  pencil: boolean;
}

// string = legacy data, treated as ink. Every read of a progress cell must go
// through this function.
export function normalizeCell(c: ProgressCell | string | undefined): ProgressCell | null {
  if (!c) return null;
  return typeof c === "string" ? { letter: c, pencil: false } : c;
}
// -----------------------------------------------------------------------------

/** Cell keys are "row,col", both 0-based. */
export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

export interface HintsUsed {
  checks: number;
  letters: number;
  words: number;
}

/** One word from the bank with its active clues (input of the generator). */
export interface WordEntry {
  id: number;
  word: string;
  difficulty: 1 | 2 | 3;
  clues: { id: number; text: string }[];
}

/** Full generator output (PRD 6.1, server-side only). */
export interface GeneratedEntry {
  number: number;
  direction: Direction;
  row: number;
  col: number;
  length: number;
  word: string;
  clueText: string;
  clueId: number;
  wordId: number;
}

export interface GeneratedPuzzle {
  size: number;
  /** Solution letters, null = blocked cell. */
  grid: (string | null)[][];
  entries: GeneratedEntry[];
}

/** What is stored in puzzle_sessions.solution. Never sent to the browser. */
export interface StoredSolution {
  grid: (string | null)[][];
  entries: {
    number: number;
    direction: Direction;
    word: string;
    wordId: number;
    clueId: number;
  }[];
}
