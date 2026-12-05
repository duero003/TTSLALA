import { RESUME_MAX_AGE_DAYS } from "@/config/game";
import type { Level } from "@/config/game";
import { buildSolutionMap, readSolutionEntries } from "@/lib/puzzle/engine";
import { normalizeCell, readProgress } from "./cells";
import type { Actor, Deps } from "./service";
import type { PuzzleRepo } from "./repo";
import type { SessionRow } from "./types";

export interface ResumableInfo {
  sessionId: string;
  level: Level;
  isDaily: boolean;
  dailyDate: string | null;
  elapsedSeconds: number;
  filledCount: number;
  totalCells: number;
  updatedAt: string;
}

function toInfo(row: SessionRow): ResumableInfo {
  const progress = readProgress(row.progress);
  const solution = buildSolutionMap(readSolutionEntries(row.solution));
  let filled = 0;
  for (const key of solution.keys()) if (normalizeCell(progress.cells[key])) filled++;
  return {
    sessionId: row.id,
    level: row.level,
    isDaily: row.isDaily,
    dailyDate: row.dailyDate,
    elapsedSeconds: row.elapsedSeconds,
    filledCount: filled,
    totalCells: solution.size,
    updatedAt: row.updatedAt,
  };
}

async function fromHint(repo: PuzzleRepo, actor: Actor, id: string, since: Date): Promise<SessionRow | null> {
  const row = await repo.getSession(id);
  if (!row || row.status !== "active") return null;
  // A session owned by someone else is silently ignored (never leaks that it exists).
  if (row.userId && row.userId !== actor.userId) return null;
  if (Date.parse(row.updatedAt) < since.getTime()) return null;
  return row;
}

/**
 * The one unfinished puzzle to offer as "Lanjutkan puzzle" (PRD 7.4, latest only).
 *  - guests: the session id remembered in localStorage (hintId)
 *  - logged-in users: their latest active session, or hintId if that one is newer
 */
export async function findResumable(deps: Deps, actor: Actor, hintId?: string): Promise<ResumableInfo | null> {
  const now = (deps.now ?? (() => new Date()))();
  const since = new Date(now.getTime() - RESUME_MAX_AGE_DAYS * 24 * 3600 * 1000);

  const candidates: SessionRow[] = [];
  if (hintId) {
    const hinted = await fromHint(deps.repo, actor, hintId, since);
    if (hinted) candidates.push(hinted);
  }
  if (actor.userId) {
    const latest = await deps.repo.getLatestActive(actor.userId, since);
    if (latest) candidates.push(latest);
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  return toInfo(candidates[0]);
}
