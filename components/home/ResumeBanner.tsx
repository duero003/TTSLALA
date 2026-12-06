"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LEVEL_LABEL } from "@/config/game";
import { clearActive, getActive, getMirror } from "@/lib/client/resume-store";
import type { ResumableInfo } from "@/lib/session/resume";
import { formatTime } from "@/components/result/ResultScreen";

/** "Lanjutkan puzzle" banner for the home screen (PRD 5 route 1, 7.4). */
export function ResumeBanner() {
  const [info, setInfo] = useState<ResumableInfo | null>(null);

  useEffect(() => {
    let alive = true;
    const local = getActive();
    const qs = local ? `?id=${encodeURIComponent(local.sessionId)}` : "";
    fetch(`/api/puzzle/resume${qs}`)
      .then(async (response) => {
        if (response.status === 404) {
          if (local) clearActive(local.sessionId);
          return null;
        }
        if (!response.ok) throw new Error("Resume service unavailable");
        return response.json() as Promise<{ resumable: ResumableInfo | null }>;
      })
      .then((body) => {
        if (!alive || !body) return;
        setInfo(body.resumable);
        // The server says it's finished/expired: forget the stale local pointer.
        if (!body.resumable && local) clearActive(local.sessionId);
      })
      .catch(() => {
        if (!alive || !local) return;
        const mirror = getMirror(local.sessionId);
        if (!mirror?.puzzle) return;
        const totalCells = mirror.puzzle.cells.reduce(
          (total, row) => total + row.filter((cell) => !cell.blocked).length,
          0,
        );
        const filledCount = Object.values(mirror.cells).filter((cell) =>
          typeof cell === "string" ? cell.length > 0 : cell.letter.length > 0,
        ).length;
        setInfo({
          sessionId: local.sessionId,
          level: local.level,
          isDaily: local.isDaily,
          dailyDate: null,
          elapsedSeconds: mirror.elapsedSeconds,
          filledCount,
          totalCells,
          updatedAt: new Date(mirror.savedAt).toISOString(),
        });
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!info) return null;
  return (
    <section
      aria-label="Lanjutkan puzzle"
      className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--cell-border)] bg-[var(--surface)] p-4 shadow-sm"
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[var(--text)]">Lanjutkan puzzle</p>
        <p className="truncate text-xs text-[var(--muted)]">
          {info.isDaily ? "Tantangan Harian" : LEVEL_LABEL[info.level]} · {info.filledCount} dari {info.totalCells} kotak
          terisi · {formatTime(info.elapsedSeconds)}
        </p>
      </div>
      <Link
        href={`/main/${info.sessionId}`}
        className="shrink-0 rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--primary-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
      >
        Lanjutkan
      </Link>
    </section>
  );
}
