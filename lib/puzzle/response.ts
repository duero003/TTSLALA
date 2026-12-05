import { dailyNumber } from "./daily-number";
import type { ClientLayout, StoredProgress } from "./schemas";
import { normalizeCell } from "./types";
import type { HintsUsed, Level, ProgressCell, SessionStatus } from "./types";

/** Minimal shape needed to build the response (a SessionRow satisfies it). */
export interface SessionView {
  id: string;
  level: Level;
  status: SessionStatus;
  layout: ClientLayout;
  progress: StoredProgress;
  hints_used: HintsUsed;
  elapsed_seconds: number;
  is_daily: boolean;
  daily_date: string | null;
}

export interface SessionResponse {
  sessionId: string;
  level: Level;
  status: SessionStatus;
  puzzle: ClientLayout;
  progress: {
    cells: Record<string, ProgressCell>;
    revealed: string[];
    revision: number;
    pausedSeconds: number;
  };
  hintsUsed: HintsUsed;
  elapsedSeconds: number;
  /** Only for Daily Challenge sessions (PRD section 8). */
  dailyNumber?: number;
}

/**
 * The single place that shapes what the browser receives for a session.
 * Used by POST /new and GET /:id so both always match. Note what is NOT here:
 * no solution, no seed, no words.
 */
export function toSessionResponse(v: SessionView): SessionResponse {
  const cells: Record<string, ProgressCell> = {};
  for (const [key, raw] of Object.entries(v.progress.cells)) {
    const cell = normalizeCell(raw);
    if (cell) cells[key] = { letter: cell.letter, pencil: cell.pencil };
  }

  const response: SessionResponse = {
    sessionId: v.id,
    level: v.level,
    status: v.status,
    puzzle: v.layout,
    progress: {
      cells,
      revealed: v.progress.revealed,
      revision: v.progress.revision,
      pausedSeconds: v.progress.pausedSeconds,
    },
    hintsUsed: {
      checks: v.hints_used.checks,
      letters: v.hints_used.letters,
      words: v.hints_used.words,
    },
    elapsedSeconds: v.elapsed_seconds,
  };

  if (v.is_daily && v.daily_date) {
    response.dailyNumber = dailyNumber(v.daily_date);
  }
  return response;
}
