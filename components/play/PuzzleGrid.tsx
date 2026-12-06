"use client";

import type { RefObject } from "react";
import { cellKey } from "@/lib/grid/wordIndex";
import type { GridCells } from "@/hooks/useGridInput";
import { ActiveCellState, ClientEntry, ClientPuzzle } from "@/types/puzzle";
import styles from "./PuzzleGrid.module.css";

interface PuzzleGridProps {
  puzzle: ClientPuzzle;
  cells: GridCells;
  pencilCells: Record<string,boolean>;
  lockedCells: Record<string,boolean>;
  wrongCells: string[];
  active: ActiveCellState;
  activeEntry?: ClientEntry;
  hiddenInputRef: RefObject<HTMLInputElement | null>;
  selectCell: (row: number, col: number) => void;
  handleBeforeInput: (e: React.FormEvent<HTMLInputElement>) => void;
  handleKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}

export function PuzzleGrid({
  puzzle,
  cells,
  pencilCells,
  lockedCells,
  wrongCells,
  active,
  activeEntry,
  hiddenInputRef,
  selectCell,
  handleBeforeInput,
  handleKeyDown,
}: PuzzleGridProps) {
  return (
    <div
      className={styles.wrapper}
      style={{ ["--rows" as string]: puzzle.rows, ["--cols" as string]: puzzle.cols }}
    >
      <input
        ref={hiddenInputRef as unknown as RefObject<HTMLInputElement>}
        className={styles.hiddenInput}
        inputMode="text"
        autoCapitalize="characters"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        aria-hidden="true"
        tabIndex={-1}
        onBeforeInput={handleBeforeInput}
        onKeyDown={handleKeyDown}
      />
      <div className={styles.grid} role="grid" aria-label="Papan teka-teki silang">
        {puzzle.cells.map((rowCells, row) =>
          rowCells.map((cell, col) => {
            const key = cellKey(row, col);
            if (cell.blocked) {
              return <div key={key} className={styles.blocked} aria-hidden="true" />;
            }
            const letter = cells[key] ?? "";
            const directions = puzzle.entries
              .filter((entry) => entry.row === row && entry.col === col)
              .map((entry) => entry.direction === "across" ? "mendatar" : "menurun");
            const directionLabel = directions.length > 0 ? ` ${directions.join(" dan ")}` : "";
            const isActive = active.row === row && active.col === col;
            const inActiveWord =
              activeEntry != null &&
              ((activeEntry.direction === "across" &&
                row === activeEntry.row &&
                col >= activeEntry.col &&
                col < activeEntry.col + activeEntry.length) ||
                (activeEntry.direction === "down" &&
                  col === activeEntry.col &&
                  row >= activeEntry.row &&
                  row < activeEntry.row + activeEntry.length));
            return (
              <button
                key={key}
                type="button"
                role="gridcell"
                aria-label={`Baris ${row + 1}, kolom ${col + 1}${cell.number != null ? `, nomor ${cell.number}${directionLabel}` : ""}${letter ? `, huruf ${letter}` : ""}${lockedCells[key] ? ", terkunci" : ""}` }
                className={[styles.cell, isActive ? styles.active : "", !isActive && inActiveWord ? styles.inWord : "", lockedCells[key] ? styles.locked : "", wrongCells.includes(key) ? styles.wrong : ""].join(" ")}
                onClick={() => selectCell(row, col)}
              >
                {cell.number != null && <span className={styles.number}>{cell.number}</span>}
                <span className={[styles.letter, pencilCells[key] ? styles.pencil : ""].join(" ")}>{letter}</span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
