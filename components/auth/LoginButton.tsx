"use client";

import { useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase/browser";

export function LoginButton({ next = "/" }: { next?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async () => {
    setBusy(true);
    setError(null);
    try {
      const { error: err } = await getSupabaseBrowser().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
      });
      if (err) throw err;
    } catch {
      setError("Gagal membuka login Google. Coba lagi.");
      setBusy(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={login}
        disabled={busy}
        className="w-full rounded-xl bg-[var(--primary)] px-4 py-3 text-sm font-medium text-white hover:bg-[var(--primary-hover)] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
      >
        {busy ? "Membuka Google..." : "Masuk dengan Google"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-[var(--wrong)]">
          {error}
        </p>
      )}
    </div>
  );
}
