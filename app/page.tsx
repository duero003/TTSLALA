"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { ResumeBanner } from "@/components/home/ResumeBanner";
import type { Level } from "@/lib/puzzle/types";

const LEVELS: { id: Level; label: string; detail: string }[] = [
  { id: "mudah", label: "Mudah", detail: "15 × 15 · Cocok untuk pemanasan" },
  { id: "sedang", label: "Sedang", detail: "17 × 17 · Tantangan seimbang" },
  { id: "sulit", label: "Sulit", detail: "19 × 19 · Untuk pemain berpengalaman" },
];

export default function Home() {
  const router = useRouter();
  const search = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start(level: Level) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/puzzle/new", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error?.message ?? "Gagal membuat puzzle.");
      router.push(`/main/${body.sessionId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan. Coba lagi.");
      setBusy(false);
    }
  }

  const requestedLevel = search.get("level");
  const initialLevel = LEVELS.some((item) => item.id === requestedLevel) ? requestedLevel : null;

  return (
    <main className="min-h-screen bg-[var(--bg)] px-4 py-5 text-[var(--text)] sm:px-6">
      <div className="mx-auto flex max-w-5xl items-center justify-between">
        <Link href="/" className="text-2xl font-black tracking-tight text-[var(--primary)]">TTS LALA</Link>
        <div className="flex items-center gap-3">
          <Link href="/leaderboard" className="text-sm font-medium text-[var(--muted)] hover:text-[var(--primary)]">Peringkat</Link>
          <Link href="/profil" className="text-sm font-medium text-[var(--muted)] hover:text-[var(--primary)]">Profil</Link>
          <ThemeToggle />
        </div>
      </div>

      <section className="mx-auto mt-12 max-w-3xl text-center">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-[var(--primary)]">Asah pikiran setiap hari</p>
        <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-6xl">Satu kotak, satu kata.<br/>Temukan semuanya.</h1>
        <p className="mx-auto mt-4 max-w-xl text-base text-[var(--muted)]">Mainkan teka-teki silang berbahasa Indonesia. Pilih level, pecahkan petunjuk, dan kumpulkan skor terbaikmu.</p>
      </section>

      <div className="mx-auto mt-10 max-w-3xl">
        <ResumeBanner />
      </div>

      <section className="mx-auto mt-8 max-w-3xl">
        <div className="mb-4 flex items-end justify-between">
          <div><h2 className="text-xl font-bold">Pilih tingkat kesulitan</h2><p className="mt-1 text-sm text-[var(--muted)]">Setiap permainan menghasilkan susunan puzzle baru.</p></div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {LEVELS.map((level) => (
            <button key={level.id} type="button" disabled={busy} onClick={() => start(level.id)}
              className={`rounded-2xl border p-5 text-left transition hover:-translate-y-0.5 hover:border-[var(--primary)] hover:shadow-md disabled:opacity-50 ${initialLevel === level.id ? "border-[var(--primary)] bg-[var(--cell-word)]" : "border-[var(--cell-border)] bg-[var(--surface)]"}`}>
              <span className="block text-lg font-bold">{level.label}</span>
              <span className="mt-2 block text-sm text-[var(--muted)]">{level.detail}</span>
              <span className="mt-5 block text-sm font-semibold text-[var(--primary)]">{busy ? "Menyiapkan..." : "Mulai bermain →"}</span>
            </button>
          ))}
        </div>
        {error && <p role="alert" className="mt-4 rounded-xl bg-[var(--cell-word)] p-3 text-sm text-[var(--wrong)]">{error}</p>}
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href="/harian" className="rounded-xl border border-[var(--cell-border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold">Tantangan Harian</Link>
          <Link href="/mini" className="rounded-xl border border-[var(--cell-border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold">Mode Mini</Link>
        </div>
      </section>

      <footer className="mx-auto mt-16 flex max-w-3xl flex-wrap justify-center gap-x-5 gap-y-2 border-t border-[var(--cell-border)] pt-5 text-xs text-[var(--muted)]">
        <Link href="/tentang">Tentang</Link><Link href="/privasi">Privasi</Link><Link href="/kontak">Kontak</Link>
      </footer>
    </main>
  );
}
