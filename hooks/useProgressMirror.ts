"use client";

import { useCallback, useEffect, useRef } from "react";
import type { Level } from "@/config/game";
import { browserStorage, saveActive, saveMirror } from "@/lib/client/resume-store";
import type { CellMap } from "@/lib/session/types";
import type { ClientPuzzle } from "@/types/puzzle";

export interface MirrorSnapshot {
  cells: CellMap;
  elapsedSeconds: number;
  hints: { checks: number; letters: number; words: number };
  revision: number;
  pausedSeconds: number;
  revealed: string[];
  puzzle: ClientPuzzle;
  dailyNumber?: number;
}

interface Options {
  sessionId: string;
  level: Level;
  isDaily: boolean;
  /** return the current play state; called every few seconds and when the tab hides */
  getSnapshot: () => MirrorSnapshot;
  intervalMs?: number;
}

/**
 * Keeps a localStorage copy of the play state (PRD 7.4 fallback) and remembers which
 * session is unfinished so the home screen can offer "Lanjutkan puzzle". The server
 * autosave (POST /api/puzzle/:id/progress) stays the source of truth.
 */
export function useProgressMirror({ sessionId, level, isDaily, getSnapshot, intervalMs = 3000 }: Options): () => void {
  const snapshotRef = useRef(getSnapshot);
  const writeRef = useRef<() => void>(() => undefined);
  snapshotRef.current = getSnapshot;

  useEffect(() => {
    const storage = browserStorage();
    if (!storage) return;
    saveActive({ sessionId, level, isDaily, savedAt: Date.now() }, storage);

    let last = "";
    const write = () => {
      const snap = snapshotRef.current();
      const json = JSON.stringify(snap);
      if (json === last) return;
      last = json;
      const now = Date.now();
      saveMirror(sessionId, { ...snap, savedAt: now }, storage);
      saveActive({ sessionId, level, isDaily, savedAt: now }, storage);
    };
    writeRef.current = write;
    const onHide = () => {
      if (document.visibilityState === "hidden") write();
    };

    write();
    const timer = window.setInterval(write, intervalMs);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", write);
    window.addEventListener("beforeunload", write);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", write);
      window.removeEventListener("beforeunload", write);
      write();
    };
  }, [sessionId, level, isDaily, intervalMs]);

  return useCallback(() => writeRef.current(), []);
}
