import { LEVELS, MAX_ATTEMPTS } from "../../config/game";
import type { LevelId } from "../../config/game";
import type { Board } from "./board";
import { runAttempt } from "./engine";
import { eligibleWords, samplePool } from "./pool";
import { createRng, pickOne } from "./prng";
import { fitness, measureBoard } from "./quality";
import type { BoardMetrics } from "./quality";
import type { Direction, GeneratedPuzzle, PuzzleEntry, WordCandidate } from "./types";

/**
 * How strongly each attempt favours short words when breaking ties (see engine.ts). Attempts cycle
 * through the list so the 20 attempts are diverse. Mini grids need a strong bias to reach their
 * minimum word count; larger levels only a light one (they have plenty of density to spare).
 */
const SHORT_WORD_BIASES = {
  mini: [0.7, 0.9, 0.5, 0.8, 0.6],
  standard: [0.2, 0.4, 0.1],
} as const;

function biasFor(level: LevelId, attempt: number): number {
  const list = SHORT_WORD_BIASES[LEVELS[level].gate];
  return list[(attempt - 1) % list.length];
}

interface Candidate {
  board: Board;
  pool: WordCandidate[];
  metrics: BoardMetrics;
  score: number;
}

/**
 * Generate a puzzle (PRD section 6). Pure and deterministic: the same level, seed and
 * word list always give the same puzzle. Run it server-side only.
 *
 * A quality-gate miss is NOT an error: the best attempt is returned with
 * `stats.passedGate === false` so the caller can log it. Throws only when the word
 * bank is too small to place even one word.
 */
export function generatePuzzle(level: LevelId, seed: string, words: readonly WordCandidate[]): GeneratedPuzzle {
  const eligible = eligibleWords(words, level);
  if (eligible.length === 0) {
    throw new Error(`Word bank has no usable words for level "${level}".`);
  }

  let best: Candidate | null = null;
  let attempts = 0;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    attempts = attempt;
    const rng = createRng(`${seed}#${attempt}`);
    const pool = samplePool(eligible, level, rng);
    const board = runAttempt(level, pool, rng, biasFor(level, attempt));
    const metrics = measureBoard(board, level);
    const score = fitness(metrics, level);
    if (best === null || score > best.score) best = { board, pool, metrics, score };
    if (metrics.passedGate) break;
  }
  if (best === null) throw new Error("Generator produced no attempt."); // unreachable: MAX_ATTEMPTS >= 1

  const { board, pool, metrics } = best;
  const size = board.size;

  // Grid with letters.
  const grid: string[][] = Array.from({ length: size }, () => Array<string>(size).fill(""));
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const code = board.letters[r * size + c];
      if (code !== 0) grid[r][c] = String.fromCharCode(code);
    }
  }

  // Standard numbering: row-major, a cell is numbered if it starts an across or a down word.
  const startsAt = new Map<number, Direction[]>();
  const byStart = new Map<string, (typeof board.placed)[number]>();
  for (const p of board.placed) {
    const key = p.row * size + p.col;
    startsAt.set(key, [...(startsAt.get(key) ?? []), p.direction]);
    byStart.set(`${key}:${p.direction}`, p);
  }
  const clueRng = createRng(`${seed}#clues`);
  const entries: PuzzleEntry[] = [];
  let number = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const directions = startsAt.get(r * size + c);
      if (directions === undefined) continue;
      number++;
      for (const direction of ["across", "down"] as const) {
        if (!directions.includes(direction)) continue;
        const placed = byStart.get(`${r * size + c}:${direction}`);
        if (placed === undefined) continue;
        const cand = pool[placed.poolIndex];
        const clue = pickOne(cand.clues, clueRng);
        entries.push({
          number,
          direction,
          row: r,
          col: c,
          length: placed.word.length,
          word: placed.word,
          clueText: clue.text,
          clueId: clue.id,
          wordId: cand.id,
        });
      }
    }
  }

  return {
    level,
    seed,
    size,
    grid,
    entries,
    stats: {
      wordCount: metrics.wordCount,
      filledCells: metrics.filledCells,
      density: metrics.density,
      multiCrossRatio: metrics.multiCrossRatio,
      connected: metrics.connected,
      passedGate: metrics.passedGate,
      attempts,
    },
  };
}
