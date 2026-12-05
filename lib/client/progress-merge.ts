import { normalizeCell } from "@/lib/session/cells";
import type { CellKey, CellMap } from "@/lib/session/types";
import type { MirrorProgress } from "./resume-store";

export interface ServerProgress {
  cells: CellMap;
  elapsedSeconds: number;
  /** cells locked by hints; server is always right about these */
  revealed?: CellKey[];
  /** epoch ms of the server's last save, when the API provides it */
  updatedAtMs?: number;
}

export interface RestoredProgress {
  cells: CellMap;
  elapsedSeconds: number;
  source: "server" | "local";
}

function filled(cells: CellMap): number {
  let n = 0;
  for (const c of Object.values(cells)) if (normalizeCell(c)) n++;
  return n;
}

/**
 * Decide what to show when a puzzle is reopened. The server copy wins unless the
 * localStorage mirror is clearly newer (an autosave that never reached the server,
 * e.g. the tab closed or the connection dropped). Hint-revealed cells always come
 * from the server so a stale mirror can never unlock or change them.
 */
export function pickProgress(server: ServerProgress, local: MirrorProgress | null): RestoredProgress {
  const asServer: RestoredProgress = { cells: server.cells, elapsedSeconds: server.elapsedSeconds, source: "server" };
  if (!local) return asServer;

  const serverEmpty = filled(server.cells) === 0;
  const localNewer = server.updatedAtMs === undefined ? serverEmpty : local.savedAt > server.updatedAtMs;
  const localHasMore = filled(local.cells) >= filled(server.cells);
  if (!(serverEmpty ? filled(local.cells) > 0 : localNewer && localHasMore)) return asServer;

  const cells: CellMap = { ...local.cells };
  for (const key of server.revealed ?? []) {
    const locked = server.cells[key];
    if (locked !== undefined) cells[key] = locked;
  }
  return { cells, elapsedSeconds: Math.max(local.elapsedSeconds, server.elapsedSeconds), source: "local" };
}
