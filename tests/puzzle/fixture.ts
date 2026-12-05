import type { GeneratedPuzzle } from "@/lib/puzzle/types";

/**
 * Tiny hand-made 5x5 puzzle:
 *   K A K I .
 *   . . A . .
 *   . . Y . .
 *   . . U . .
 *   . . . . .
 * 1 across KAKI (0,0), 2 down KAYU (0,2)
 */
export function makeGenerated(): GeneratedPuzzle {
  const grid: (string | null)[][] = Array.from({ length: 5 }, () => Array<string | null>(5).fill(null));
  "KAKI".split("").forEach((l, i) => (grid[0]![i] = l));
  "KAYU".split("").forEach((l, i) => (grid[i]![2] = l));
  return {
    size: 5,
    grid,
    entries: [
      { number: 1, direction: "across", row: 0, col: 0, length: 4, word: "KAKI", clueText: "Anggota tubuh untuk berjalan", clueId: 11, wordId: 1 },
      { number: 2, direction: "down", row: 0, col: 2, length: 4, word: "KAYU", clueText: "Bahan dasar meja dari pohon", clueId: 22, wordId: 2 },
    ],
  };
}
