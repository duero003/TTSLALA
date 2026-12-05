import { ClientEntry, ClientPuzzle, Direction, GridPosition } from "@/types/puzzle";

export interface CellEntries {
  across?: ClientEntry;
  down?: ClientEntry;
}

export function cellKey(row: number, col: number): string {
  return `${row}-${col}`;
}

export function entryCells(entry: ClientEntry): GridPosition[] {
  const cells: GridPosition[] = [];
  for (let i = 0; i < entry.length; i++) {
    cells.push(
      entry.direction === "across"
        ? { row: entry.row, col: entry.col + i }
        : { row: entry.row + i, col: entry.col }
    );
  }
  return cells;
}

export function buildCellIndex(entries: ClientEntry[]): Map<string, CellEntries> {
  const map = new Map<string, CellEntries>();
  for (const entry of entries) {
    for (const pos of entryCells(entry)) {
      const key = cellKey(pos.row, pos.col);
      const existing = map.get(key) ?? {};
      existing[entry.direction] = entry;
      map.set(key, existing);
    }
  }
  return map;
}

// Urutan untuk Tab / Shift+Tab: nomor menaik, "across" sebelum "down" di nomor yang sama.
export function orderedEntries(entries: ClientEntry[]): ClientEntry[] {
  return [...entries].sort((a, b) => {
    if (a.number !== b.number) return a.number - b.number;
    return a.direction === b.direction ? 0 : a.direction === "across" ? -1 : 1;
  });
}

export function isBlocked(puzzle: ClientPuzzle, row: number, col: number): boolean {
  if (row < 0 || row >= puzzle.rows || col < 0 || col >= puzzle.cols) return true;
  return puzzle.cells[row][col].blocked;
}
