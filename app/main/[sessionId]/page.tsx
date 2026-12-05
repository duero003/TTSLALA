"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PlayScreen } from "@/components/play/PlayScreen";
import type { ClientPuzzle } from "@/types/puzzle";

interface SessionPayload {
  sessionId: string;
  level: ClientPuzzle["level"];
  status: "active" | "completed" | "gave_up";
  puzzle: Omit<ClientPuzzle, "sessionId" | "level">;
}

export default function MainPuzzlePage() {
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;
  const [puzzle, setPuzzle] = useState<ClientPuzzle | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`/api/puzzle/${encodeURIComponent(sessionId)}`)
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body?.error?.message ?? "Puzzle tidak dapat dimuat.");
        return body as SessionPayload;
      })
      .then((body) => {
        if (!alive) return;
        if (body.status !== "active") {
          window.location.replace(`/selesai/${sessionId}`);
          return;
        }
        setPuzzle({ ...body.puzzle, sessionId: body.sessionId, level: body.level });
      })
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : "Gagal memuat puzzle."));
    return () => { alive = false; };
  }, [sessionId]);

  if (error) return <main className="grid min-h-screen place-items-center bg-[var(--bg)] p-5 text-[var(--text)]"><div className="max-w-sm rounded-2xl border border-[var(--cell-border)] bg-[var(--surface)] p-6"><h1 className="font-bold">Puzzle tidak tersedia</h1><p role="alert" className="mt-2 text-sm text-[var(--muted)]">{error}</p><Link href="/" className="mt-4 inline-block font-semibold text-[var(--primary)]">Kembali ke beranda</Link></div></main>;
  if (!puzzle) return <main className="grid min-h-screen place-items-center bg-[var(--bg)] text-sm text-[var(--muted)]">Memuat puzzle...</main>;
  return <PlayScreen puzzle={puzzle} />;
}
