"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DISPLAY_NAME_MAX, NAME_RULE_MESSAGE, validateDisplayName } from "@/lib/profile/name";

export function DisplayNameForm({ initialName }: { initialName: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const clean = validateDisplayName(value);
  const unchanged = clean === initialName;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clean) {
      setNote({ kind: "error", text: NAME_RULE_MESSAGE });
      return;
    }
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch("/api/me/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: value }),
      });
      const body: unknown = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = (body as { error?: { message?: string } }).error?.message;
        setNote({ kind: "error", text: msg ?? "Gagal menyimpan nama. Coba lagi." });
        return;
      }
      setNote({ kind: "ok", text: "Nama tersimpan." });
      router.refresh();
    } catch {
      setNote({ kind: "error", text: "Tidak ada koneksi. Coba lagi." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label htmlFor="display-name" className="text-sm font-medium text-[var(--text)]">
        Nama tampilan
      </label>
      <div className="flex gap-2">
        <input
          id="display-name"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={DISPLAY_NAME_MAX + 5}
          autoComplete="nickname"
          className="min-w-0 flex-1 rounded-xl border border-[var(--cell-border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--primary)]"
        />
        <button
          type="submit"
          disabled={busy || !clean || unchanged}
          className="rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--primary-hover)] disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
        >
          Simpan
        </button>
      </div>
      <p className="text-xs text-[var(--muted)]">{NAME_RULE_MESSAGE} Nama ini tampil di leaderboard.</p>
      <p
        role="status"
        aria-live="polite"
        className={`min-h-5 text-xs ${note?.kind === "error" ? "text-[var(--wrong)]" : "text-[var(--correct)]"}`}
      >
        {note?.text}
      </p>
    </form>
  );
}
