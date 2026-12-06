import { LEVELS } from "../../config/game";
import type { LevelId } from "../../config/game";
import { Board } from "./board";
import type { PlacedWord } from "./board";
import { randInt } from "./prng";
import type { Rng } from "./prng";
import type { Direction, WordCandidate } from "./types";

const A_CODE = 65;
const POSITION_BITS = 16; // position within a word fits in 4 bits (words are <= 10 letters)
/** Max "undo last word and try again" steps per attempt when stuck below the minimum word count. */
const MAX_BACKTRACKS = { mini: 60, standard: 16 } as const;

interface Placement {
  poolIndex: number;
  row: number;
  col: number;
  direction: Direction;
}

function placementKey(p: Placement): string {
  return `${p.poolIndex}:${p.row}:${p.col}:${p.direction}`;
}

/** letter -> list of (poolIndex, position) packed as poolIndex * 16 + position. */
function buildLetterIndex(pool: readonly WordCandidate[]): number[][] {
  const index: number[][] = Array.from({ length: 26 }, () => []);
  pool.forEach((cand, wi) => {
    for (let k = 0; k < cand.word.length; k++) {
      index[cand.word.charCodeAt(k) - A_CODE].push(wi * POSITION_BITS + k);
    }
  });
  return index;
}

function rebuild(size: number, placed: readonly PlacedWord[]): Board {
  const board = new Board(size);
  for (const p of placed) board.place(p.poolIndex, p.word, p.row, p.col, p.direction);
  return board;
}

/**
 * One generation attempt (PRD 6.4 steps 2-5): place a long first word near the centre,
 * then repeatedly add the placement with the most crossings (random among ties)
 * until the target word count is reached or nothing fits.
 *
 * Two refinements keep the puzzles reliable without changing the rules of placement
 * (both only choose among placements that are already valid):
 * - Tie-break: among equally-crossing placements we sometimes keep only the shortest words
 *   (`shortWordBias`, strong for mini levels, light for larger ones), because small grids run
 *   out of room before reaching the minimum word count.
 * - Backtracking: if no placement fits while still below the minimum word count, undo the last
 *   word and try a different one (bounded by MAX_BACKTRACKS).
 */
export function runAttempt(level: LevelId, pool: readonly WordCandidate[], rng: Rng, shortWordBias = 0.7): Board {
  const cfg = LEVELS[level];
  let board = new Board(cfg.gridSize);
  if (pool.length === 0) return board;

  const used = new Uint8Array(pool.length);
  const target = randInt(rng, cfg.minWords, cfg.maxWords);

  // Step 2: first word, preferring a long one, horizontally near the centre.
  const byLength = pool.map((_, i) => i).sort((a, b) => pool[b].word.length - pool[a].word.length || a - b);
  // On tiny boards, reserve two cells of breathing room so the first long word
  // does not consume an entire row/column and block later crossings.
  const miniFirstPool = cfg.gate === "mini"
    ? byLength.filter((index) => pool[index].word.length <= cfg.gridSize - 2)
    : byLength;
  const firstOptions = (miniFirstPool.length > 0 ? miniFirstPool : byLength).slice(0, 5);
  const firstIndex = firstOptions[randInt(rng, 0, firstOptions.length - 1)];
  const first = pool[firstIndex].word;
  const centre = Math.floor(cfg.gridSize / 2);
  const firstRow = Math.min(cfg.gridSize - 1, Math.max(0, centre + randInt(rng, -1, 1)));
  const firstCol = Math.floor((cfg.gridSize - first.length) / 2);
  board.place(firstIndex, first, firstRow, firstCol, "across");
  used[firstIndex] = 1;

  const letterIndex = buildLetterIndex(pool);
  const banned = new Set<string>();
  let backtracks = 0;

  // Steps 3-5: grow by crossing placements.
  while (board.placed.length < target) {
    let bestCrossings = 0;
    let best: Placement[] = [];

    for (const anchor of board.anchors()) {
      const letter = board.letters[anchor.row * board.size + anchor.col];
      for (const packed of letterIndex[letter - A_CODE]) {
        const poolIndex = Math.floor(packed / POSITION_BITS);
        if (used[poolIndex] === 1) continue;
        const k = packed % POSITION_BITS;
        const row = anchor.direction === "down" ? anchor.row - k : anchor.row;
        const col = anchor.direction === "across" ? anchor.col - k : anchor.col;
        const crossings = board.evaluate(pool[poolIndex].word, row, col, anchor.direction);
        if (crossings < 1 || crossings < bestCrossings) continue;
        const placement: Placement = { poolIndex, row, col, direction: anchor.direction };
        if (banned.size > 0 && banned.has(placementKey(placement))) continue;
        if (crossings > bestCrossings) {
          bestCrossings = crossings;
          best = [];
        }
        best.push(placement);
      }
    }

    if (best.length === 0) {
      // Stuck. If we are still below the minimum, undo the last word and try something else.
      if (board.placed.length < cfg.minWords && board.placed.length > 1 && backtracks < MAX_BACKTRACKS[cfg.gate]) {
        const last = board.placed[board.placed.length - 1];
        banned.add(placementKey({ poolIndex: last.poolIndex, row: last.row, col: last.col, direction: last.direction }));
        used[last.poolIndex] = 0;
        board = rebuild(cfg.gridSize, board.placed.slice(0, -1));
        backtracks++;
        continue;
      }
      break;
    }

    let candidates = best;
    if (rng() < shortWordBias) {
      let shortest = Infinity;
      for (const b of best) shortest = Math.min(shortest, pool[b.poolIndex].word.length);
      candidates = best.filter((b) => pool[b.poolIndex].word.length === shortest);
    }
    const chosen = candidates[Math.floor(rng() * candidates.length)];
    board.place(chosen.poolIndex, pool[chosen.poolIndex].word, chosen.row, chosen.col, chosen.direction);
    used[chosen.poolIndex] = 1;
  }

  return board;
}
