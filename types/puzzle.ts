export type Direction = "across" | "down";

export interface ClientCell {
  blocked: boolean;
  number?: number;
}

export interface ClientEntry {
  number: number;
  direction: Direction;
  row: number;
  col: number;
  length: number;
  clueId: string;
  clueText: string;
  wordId?: number;
}

export interface ClientPuzzle {
  sessionId: string;
  level: "mudah" | "sedang" | "sulit" | "mini7" | "mini9";
  rows: number;
  cols: number;
  cells: ClientCell[][]; // [row][col]
  entries: ClientEntry[];
}

export interface GridPosition {
  row: number;
  col: number;
}

export interface ActiveCellState extends GridPosition {
  direction: Direction;
}
