"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LEVEL_LABEL } from "@/config/game";
import { clearActive, getActive } from "@/lib/client/resume-store";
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
      .then((r) => (r.ok ? (r.json() as Promise<{ resumable: ResumableInfo | null }>) : null))
      .then((body) => {
        if (!alive || !body) return;
        setInfo(body.resumable);
        // The server says it's finished/expired: forget the stale local pointer.
        if (!body.resumable && local) clearActive(local.sessionId);
      })
      .catch(() => {
        /* offline: just don't show the banner */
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
