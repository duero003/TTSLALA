import type { ClientEntry, ClientPuzzle, Direction } from "@/types/puzzle";
import { entryCells } from "@/lib/grid/wordIndex";

export type SolutionMap = Record<string, string>; // "row-col" -> huruf benar (kapital)

export interface ProgressCell {
  letter: string;
  pencil: boolean;
  locked?: boolean;
}

export type ProgressMap = Record<string, ProgressCell>;

export function findWrongCells(
  progress: ProgressMap,
  solution: SolutionMap
): { wrongCells: Array<{ row: number; col: number }>; skippedPencil: number } {
  const wrongCells: Array<{ row: number; col: number }> = [];
  let skippedPencil = 0;
  for (const [key, cell] of Object.entries(progress)) {
    if (!cell.letter) continue;
    if (cell.pencil) {
      skippedPencil += 1;
      continue;
    }
    const correct = solution[key];
    if (correct && cell.letter.toUpperCase() !== correct.toUpperCase()) {
      const [row, col] = key.split("-").map(Number);
      wrongCells.push({ row, col });
    }
  }
  return { wrongCells, skippedPencil };
}

export function findEntry(
  puzzle: ClientPuzzle,
  row: number,
  col: number,
  direction: Direction
): ClientEntry | undefined {
  return puzzle.entries.find((entry) => {
    if (entry.direction !== direction) return false;
    return entryCells(entry).some((c) => c.row === row && c.col === col);
  });
}
