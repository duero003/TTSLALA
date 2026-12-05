import type { ClientLayout, ProgressInput, StoredProgress } from "./schemas";
import { normalizeCell } from "./types";
import type { ProgressCell } from "./types";

export type ProgressSaveResult =
  | { kind: "saved"; progress: StoredProgress; elapsedSeconds: number }
  | { kind: "stale"; revision: number }
  | { kind: "invalid_cell"; key: string };

/**
 * Pure merge of a client autosave into the stored progress (PRD 7.4).
 * No I/O, so it is easy to unit test.
 *
 * Rules:
 *  - Out-of-order saves (revision <= stored) are ignored, not errors.
 *  - Every cell must be a playable square of this puzzle.
 *  - Cells locked by hints (`revealed`) are server-owned: the client cannot
 *    change or clear them.
 *  - Elapsed time can never run ahead of the wall clock since started_at and
 *    never goes backwards. Pause time is capped by the wall clock too.
 *  - hints_used is NOT part of this save (server-owned, written by the check
 *    and hint endpoints), so a client cannot reset its hint count.
 */
export function applyProgressSave(args: {
  layout: ClientLayout;
  stored: StoredProgress;
  storedElapsedSeconds: number;
  input: ProgressInput;
  startedAtMs: number;
  nowMs: number;
}): ProgressSaveResult {
  const { layout, stored, input } = args;

  if (input.revision <= stored.revision) {
    return { kind: "stale", revision: stored.revision };
  }

  const cells: Record<string, ProgressCell> = {};
  for (const [key, cell] of Object.entries(input.cells)) {
    const [rowPart, colPart] = key.split(",");
    const row = Number(rowPart);
    const col = Number(colPart);
    if (layout.cells[row]?.[col] !== true) {
      return { kind: "invalid_cell", key };
    }
    cells[key] = { letter: cell.letter, pencil: cell.pencil };
  }

  // Hint-revealed cells stay exactly as the server stored them (always ink).
  for (const key of stored.revealed) {
    const kept = normalizeCell(stored.cells[key]);
    if (kept) {
      cells[key] = { letter: kept.letter, pencil: false };
    } else {
      delete cells[key];
    }
  }

  const wallSeconds = Math.max(0, Math.floor((args.nowMs - args.startedAtMs) / 1000));
  const elapsedSeconds = Math.max(
    args.storedElapsedSeconds,
    Math.min(Math.floor(input.elapsedSeconds), wallSeconds),
  );
  const pausedSeconds = Math.max(
    stored.pausedSeconds,
    Math.min(Math.floor(input.pausedSeconds), wallSeconds),
  );

  return {
    kind: "saved",
    elapsedSeconds,
    progress: {
      cells,
      revealed: stored.revealed,
      pausedSeconds,
      revision: input.revision,
    },
  };
}
