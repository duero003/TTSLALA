import type { Direction } from "./types";

export const ACROSS_BIT = 1;
export const DOWN_BIT = 2;

export interface PlacedWord {
  /** Index into the attempt's candidate pool. */
  poolIndex: number;
  word: string;
  row: number;
  col: number;
  direction: Direction;
}

export interface Anchor {
  row: number;
  col: number;
  /** Direction a NEW word crossing this cell must have. */
  direction: Direction;
}

/** Mutable crossword board used while generating. Letters are stored as char codes (0 = empty). */
export class Board {
  readonly size: number;
  readonly letters: Uint8Array;
  /** Which directions pass through each cell (ACROSS_BIT | DOWN_BIT). */
  readonly mask: Uint8Array;
  readonly placed: PlacedWord[] = [];

  constructor(size: number) {
    this.size = size;
    this.letters = new Uint8Array(size * size);
    this.mask = new Uint8Array(size * size);
  }

  /**
   * Check a placement (PRD 6.4 step 3). Returns the number of crossings (>= 0),
   * or -1 if the placement is invalid. Does not itself require a crossing.
   */
  evaluate(word: string, row: number, col: number, direction: Direction): number {
    const { size, letters, mask } = this;
    const across = direction === "across";
    const dr = across ? 0 : 1;
    const dc = across ? 1 : 0;
    const len = word.length;
    const endRow = row + dr * (len - 1);
    const endCol = col + dc * (len - 1);

    if (row < 0 || col < 0 || endRow >= size || endCol >= size) return -1;

    const beforeRow = row - dr;
    const beforeCol = col - dc;
    if (beforeRow >= 0 && beforeCol >= 0 && letters[beforeRow * size + beforeCol] !== 0) return -1;
    const afterRow = endRow + dr;
    const afterCol = endCol + dc;
    if (afterRow < size && afterCol < size && letters[afterRow * size + afterCol] !== 0) return -1;

    const ownBit = across ? ACROSS_BIT : DOWN_BIT;
    let crossings = 0;
    for (let i = 0; i < len; i++) {
      const r = row + dr * i;
      const c = col + dc * i;
      const idx = r * size + c;
      const existing = letters[idx];
      if (existing !== 0) {
        // Crossing letters must match, and we may not overlap a word of our own direction.
        if (existing !== word.charCodeAt(i) || (mask[idx] & ownBit) !== 0) return -1;
        crossings++;
      } else if (across) {
        // New letter: nothing may sit directly above/below (would form an unintended run).
        if (r > 0 && letters[idx - size] !== 0) return -1;
        if (r < size - 1 && letters[idx + size] !== 0) return -1;
      } else {
        if (c > 0 && letters[idx - 1] !== 0) return -1;
        if (c < size - 1 && letters[idx + 1] !== 0) return -1;
      }
    }
    return crossings;
  }

  place(poolIndex: number, word: string, row: number, col: number, direction: Direction): void {
    const across = direction === "across";
    const bit = across ? ACROSS_BIT : DOWN_BIT;
    for (let i = 0; i < word.length; i++) {
      const idx = (across ? row : row + i) * this.size + (across ? col + i : col);
      this.letters[idx] = word.charCodeAt(i);
      this.mask[idx] |= bit;
    }
    this.placed.push({ poolIndex, word, row, col, direction });
  }

  /** Cells that belong to exactly one word, i.e. where a perpendicular word can still cross. */
  anchors(): Anchor[] {
    const out: Anchor[] = [];
    for (const p of this.placed) {
      const across = p.direction === "across";
      const bit = across ? ACROSS_BIT : DOWN_BIT;
      for (let i = 0; i < p.word.length; i++) {
        const row = across ? p.row : p.row + i;
        const col = across ? p.col + i : p.col;
        if (this.mask[row * this.size + col] === bit) {
          out.push({ row, col, direction: across ? "down" : "across" });
        }
      }
    }
    return out;
  }

  filledCount(): number {
    let n = 0;
    for (let i = 0; i < this.letters.length; i++) if (this.letters[i] !== 0) n++;
    return n;
  }
}
