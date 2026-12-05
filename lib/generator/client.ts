import type { ClientPuzzle, GeneratedPuzzle } from "./types";

/**
 * Strip everything that reveals the solution (PRD 3.1 / 6.1): no letters, no answers,
 * no word ids. Only playable flags, numbering, lengths and clue text remain.
 */
export function toClientPuzzle(puzzle: GeneratedPuzzle): ClientPuzzle {
  return {
    level: puzzle.level,
    size: puzzle.size,
    playable: puzzle.grid.map((row) => row.map((cell) => cell !== "")),
    entries: puzzle.entries.map((e) => ({
      number: e.number,
      direction: e.direction,
      row: e.row,
      col: e.col,
      length: e.length,
      clueText: e.clueText,
      clueId: e.clueId,
    })),
  };
}
