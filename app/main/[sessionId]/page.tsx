"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PlayScreen } from "@/components/play/PlayScreen";
import type { ClientPuzzle } from "@/types/puzzle";
import { getMirror } from "@/lib/client/resume-store";
import { pickProgress } from "@/lib/client/progress-merge";

interface SessionPayload {
  sessionId: string;
  level: ClientPuzzle["level"];
  status: "active" | "completed" | "gave_up";
  puzzle: {
    size: number;
    cells: boolean[][];
    entries: Array<{number:number;direction:"across"|"down";row:number;col:number;length:number;clueText:string;clueId:number}>;
  };
  progress: { cells: Record<string,{letter:string;pencil:boolean}>; revealed:string[]; revision:number; pausedSeconds:number };
  hintsUsed: {checks:number;letters:number;words:number};
  elapsedSeconds: number;
  dailyNumber?: number;
  updatedAt?: string;
}

export default function MainPuzzlePage() {
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;
  const [payload, setPayload] = useState<SessionPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`/api/puzzle/${encodeURIComponent(sessionId)}`)
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) {
          if (response.status >= 500) throw new Error(body?.error?.message ?? "Server sedang tidak tersedia.");
          if (alive) setError(body?.error?.message ?? "Puzzle tidak dapat dimuat.");
          return null;
        }
        return body as SessionPayload;
      })
      .then((body) => {
        if (!alive || !body) return;
        if (body.status !== "active") {
          window.location.replace(`/selesai/${sessionId}`);
          return;
        }
        const mirror = getMirror(sessionId);
        const updatedAtMs = body.updatedAt ? Date.parse(body.updatedAt) : undefined;
        const merged = pickProgress({
          cells: body.progress.cells,
          elapsedSeconds: body.elapsedSeconds,
          revealed: body.progress.revealed,
          ...(updatedAtMs !== undefined && Number.isFinite(updatedAtMs) ? { updatedAtMs } : {}),
        }, mirror);
        if (merged.source === "local" && mirror) {
          const mergedCells = Object.fromEntries(Object.entries(merged.cells).map(([key, cell]) => [
            key,
            typeof cell === "string" ? { letter: cell, pencil: false } : cell,
          ]));
          setPayload({
            ...body,
            progress: {
              ...body.progress,
              cells: mergedCells,
              revision: Math.max(body.progress.revision, mirror.revision),
              pausedSeconds: Math.max(body.progress.pausedSeconds, mirror.pausedSeconds),
            },
            hintsUsed: mirror.hints,
            elapsedSeconds: merged.elapsedSeconds,
          });
        } else {
          setPayload(body);
        }
      })
      .catch((e: unknown) => {
        if (!alive) return;
        const mirror = getMirror(sessionId);
        if (mirror?.puzzle) {
          const cells = Object.fromEntries(Object.entries(mirror.cells).map(([key, cell]) => [
            key,
            typeof cell === "string" ? { letter: cell, pencil: false } : cell,
          ]));
          setPayload({
            sessionId,
            level: mirror.puzzle.level,
            status: "active",
            puzzle: {
              size: mirror.puzzle.rows,
              cells: mirror.puzzle.cells.map((row) => row.map((cell) => !cell.blocked)),
              entries: mirror.puzzle.entries.map((entry) => ({ ...entry, clueId: Number(entry.clueId) })),
            },
            progress: {
              cells,
              revealed: mirror.revealed,
              revision: mirror.revision,
              pausedSeconds: mirror.pausedSeconds,
            },
            hintsUsed: mirror.hints,
            elapsedSeconds: mirror.elapsedSeconds,
            ...(mirror.dailyNumber ? { dailyNumber: mirror.dailyNumber } : {}),
          });
          setError(null);
          return;
        }
        setError(e instanceof Error ? e.message : "Gagal memuat puzzle.");
      });
    return () => { alive = false; };
  }, [sessionId]);

  if (error) return <main className="grid min-h-screen place-items-center bg-[var(--bg)] p-5 text-[var(--text)]"><div className="max-w-sm rounded-2xl border border-[var(--cell-border)] bg-[var(--surface)] p-6"><h1 className="font-bold">Puzzle tidak tersedia</h1><p role="alert" className="mt-2 text-sm text-[var(--muted)]">{error}</p><Link href="/" className="mt-4 inline-block font-semibold text-[var(--primary)]">Kembali ke beranda</Link></div></main>;
  if (!payload) return <main className="grid min-h-screen place-items-center bg-[var(--bg)] text-sm text-[var(--muted)]">Memuat puzzle...</main>;

  const { puzzle: layout } = payload;
  const starts = new Map<string, number>();
  for (const entry of layout.entries) starts.set(`${entry.row},${entry.col}`, entry.number);
  const puzzle: ClientPuzzle = {
    sessionId,
    level: payload.level,
    rows: layout.size,
    cols: layout.size,
    cells: layout.cells.map((row,r)=>row.map((playable,c)=>({blocked:!playable,number:starts.get(`${r},${c}`)}))),
    entries: layout.entries.map((entry)=>({...entry,clueId:String(entry.clueId)})),
  };
  const initialCells = Object.fromEntries(Object.entries(payload.progress.cells).map(([key,cell])=>[key,cell.letter]));
  const initialPencilCells = Object.fromEntries(Object.entries(payload.progress.cells).filter(([,cell])=>cell.pencil).map(([key])=>[key,true]));
  return <PlayScreen puzzle={puzzle} initialCells={initialCells} initialPencilCells={initialPencilCells} initialRevealed={payload.progress.revealed} initialHints={payload.hintsUsed} initialElapsedSeconds={payload.elapsedSeconds} initialRevision={payload.progress.revision} initialPausedSeconds={payload.progress.pausedSeconds} isDaily={payload.dailyNumber!==undefined} dailyNumber={payload.dailyNumber} />;
}
