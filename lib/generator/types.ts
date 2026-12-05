import type { LevelId } from "../../config/game";

export type Direction = "across" | "down";

export interface ClueOption {
  id: number;
  text: string;
}

/** A word from the bank, with its active clues. Loaded from the database by the API layer. */
export interface WordCandidate {
  id: number;
  word: string;
  difficulty: number;
  clues: ClueOption[];
}

/** Server-side entry (contains the answer). */
export interface PuzzleEntry {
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

export interface PuzzleStats {
  wordCount: number;
  filledCells: number;
  density: number;
  /** Share of words that cross two or more other words (0..1). */
  multiCrossRatio: number;
  connected: boolean;
  passedGate: boolean;
  /** How many attempts were run before the returned puzzle was chosen. */
  attempts: number;
}

/** Full puzzle with solution. NEVER send this to the browser. */
export interface GeneratedPuzzle {
  level: LevelId;
  seed: string;
  size: number;
  /** size x size; "" for blocked cells, otherwise a single letter A-Z. */
  grid: string[][];
  entries: PuzzleEntry[];
  stats: PuzzleStats;
}

/** Entry without the answer: safe for the browser. */
export interface ClientEntry {
  number: number;
  direction: Direction;
  row: number;
  col: number;
  length: number;
  clueText: string;
  clueId: number;
}

/** Layout without any letters: safe for the browser. */
export interface ClientPuzzle {
  level: LevelId;
  size: number;
  /** true = playable cell, false = blocked. */
  playable: boolean[][];
  entries: ClientEntry[];
}
