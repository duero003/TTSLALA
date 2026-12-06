import type { ClientLayout } from "./schemas";
import type { GeneratedPuzzle, StoredSolution } from "./types";

/**
 * Splits the full generator output into:
 *  - layout:   client-safe (no letters, no words)  -> puzzle_sessions.layout
 *  - solution: server-only                          -> puzzle_sessions.solution
 *
 * Fields are copied one by one (no spread) so a new field on the generator
 * output can never leak into the layout by accident.
 */
export function buildStoredPuzzle(g: GeneratedPuzzle): {
  layout: ClientLayout;
  solution: StoredSolution;
} {
  assertConsistent(g);

  const layout: ClientLayout = {
    size: g.size,
    cells: g.grid.map((row) => row.map((letter) => letter !== null && letter !== "")),
    entries: g.entries.map((e) => ({
      number: e.number,
      direction: e.direction,
      row: e.row,
      col: e.col,
      length: e.length,
      clueText: e.clueText,
      clueId: e.clueId,
    })),
  };

  const solution: StoredSolution = {
    grid: g.grid.map((row) => row.map((letter) => (letter === "" ? null : letter))),
    entries: g.entries.map((e) => ({
      number: e.number,
      direction: e.direction,
      word: e.word,
      wordId: e.wordId,
      clueId: e.clueId,
    })),
  };

  return { layout, solution };
}

/** Cheap sanity check so a generator bug fails loudly instead of storing garbage. */
function assertConsistent(g: GeneratedPuzzle): void {
  if (g.grid.length !== g.size || g.grid.some((row) => row.length !== g.size)) {
    throw new Error("Generator output: grid is not size x size");
  }
  if (g.entries.length === 0) {
    throw new Error("Generator output: no entries");
  }

  const covered = new Set<string>();
  for (const e of g.entries) {
    if (e.word.length !== e.length) {
      throw new Error(`Generator output: entry ${e.number} ${e.direction} length mismatch`);
    }
    for (let i = 0; i < e.length; i++) {
      const r = e.direction === "down" ? e.row + i : e.row;
      const c = e.direction === "across" ? e.col + i : e.col;
      const letter = g.grid[r]?.[c];
      if (letter !== e.word[i]) {
        throw new Error(`Generator output: entry ${e.number} ${e.direction} does not match grid at ${r},${c}`);
      }
      covered.add(`${r},${c}`);
    }
  }

  for (let r = 0; r < g.size; r++) {
    for (let c = 0; c < g.size; c++) {
      const letter = g.grid[r]?.[c];
      if (letter === null || letter === "") continue;
      if (typeof letter !== "string" || !/^[A-Z]$/.test(letter)) {
        throw new Error(`Generator output: invalid letter at ${r},${c}`);
      }
      if (!covered.has(`${r},${c}`)) {
        throw new Error(`Generator output: orphan letter at ${r},${c}`);
      }
    }
  }
}
