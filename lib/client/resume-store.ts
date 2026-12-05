import type { Level } from "@/config/game";
import type { CellMap } from "@/lib/session/types";

/** Minimal storage interface so tests can inject a fake. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface ActiveRef {
  sessionId: string;
  level: Level;
  isDaily: boolean;
  savedAt: number;
}

export interface MirrorProgress {
  cells: CellMap;
  elapsedSeconds: number;
  hints: { checks: number; letters: number; words: number };
  savedAt: number;
}

const ACTIVE_KEY = "ttslala:active";
const progressKey = (id: string) => `ttslala:progress:${id}`;

/** localStorage can be missing, blocked or full: every access is guarded. */
export function browserStorage(): StorageLike | null {
  try {
    if (typeof window === "undefined") return null;
    const s = window.localStorage;
    const probe = "ttslala:probe";
    s.setItem(probe, "1");
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function readJson(storage: StorageLike | null, key: string): unknown {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

function writeJson(storage: StorageLike | null, key: string, value: unknown): void {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota or private mode: the server copy is the source of truth anyway */
  }
}

const LEVELS = ["mudah", "sedang", "sulit", "mini7", "mini9"] as const;
function toLevel(v: unknown): Level | null {
  return LEVELS.find((l) => l === v) ?? null;
}

export function getActive(storage: StorageLike | null = browserStorage()): ActiveRef | null {
  const v = readJson(storage, ACTIVE_KEY);
  if (!isRecord(v)) return null;
  const level = toLevel(v.level);
  if (typeof v.sessionId !== "string" || !level || typeof v.savedAt !== "number") return null;
  return { sessionId: v.sessionId, level, isDaily: v.isDaily === true, savedAt: v.savedAt };
}

/** Remember the one unfinished puzzle (latest only: the previous mirror is dropped). */
export function saveActive(ref: ActiveRef, storage: StorageLike | null = browserStorage()): void {
  if (!storage) return;
  const prev = getActive(storage);
  if (prev && prev.sessionId !== ref.sessionId) {
    try {
      storage.removeItem(progressKey(prev.sessionId));
    } catch {
      /* ignore */
    }
  }
  writeJson(storage, ACTIVE_KEY, ref);
}

export function clearActive(sessionId: string, storage: StorageLike | null = browserStorage()): void {
  if (!storage) return;
  try {
    const cur = getActive(storage);
    if (cur && cur.sessionId === sessionId) storage.removeItem(ACTIVE_KEY);
    storage.removeItem(progressKey(sessionId));
  } catch {
    /* ignore */
  }
}

export function saveMirror(sessionId: string, p: MirrorProgress, storage: StorageLike | null = browserStorage()): void {
  writeJson(storage, progressKey(sessionId), p);
}

export function getMirror(sessionId: string, storage: StorageLike | null = browserStorage()): MirrorProgress | null {
  const v = readJson(storage, progressKey(sessionId));
  if (!isRecord(v) || !isRecord(v.cells) || typeof v.savedAt !== "number") return null;
  const h = isRecord(v.hints) ? v.hints : {};
  const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : 0);
  const cells: CellMap = {};
  for (const [k, c] of Object.entries(v.cells)) {
    if (typeof c === "string") cells[k] = c;
    else if (isRecord(c) && typeof c.letter === "string") cells[k] = { letter: c.letter, pencil: c.pencil === true };
  }
  return {
    cells,
    elapsedSeconds: num(v.elapsedSeconds),
    hints: { checks: num(h.checks), letters: num(h.letters), words: num(h.words) },
    savedAt: v.savedAt,
  };
}
