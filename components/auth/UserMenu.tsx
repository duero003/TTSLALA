"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import type { Profile } from "@/lib/profile/repo";

/** Top bar item: "Masuk" for guests, avatar + name + "Keluar" when logged in. */
export function UserMenu() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/me/profile")
      .then((r) => (r.ok ? (r.json() as Promise<{ profile: Profile | null }>) : null))
      .then((b) => {
        if (alive) setProfile(b?.profile ?? null);
      })
      .catch(() => undefined)
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);

  const logout = async () => {
    try {
      await getSupabaseBrowser().auth.signOut();
    } finally {
      window.location.assign("/");
    }
  };

  if (!ready) return <span className="h-8 w-16" aria-hidden />;
  if (!profile) {
    return (
      <Link
        href="/masuk"
        className="rounded-xl bg-[var(--primary)] px-3 py-1.5 text-sm font-medium text-white hover:bg-[var(--primary-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
      >
        Masuk
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <Link href="/profil" className="flex items-center gap-2 text-sm text-[var(--text)] hover:underline">
        {profile.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profile.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-7 w-7 rounded-full" />
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--cell-active)] text-xs font-semibold text-[var(--text)]">
            {profile.displayName.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="max-w-[8rem] truncate">{profile.displayName}</span>
      </Link>
      <button
        type="button"
        onClick={logout}
        className="rounded-lg px-2 py-1 text-sm text-[var(--muted)] hover:bg-[var(--cell-word)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--primary)]"
      >
        Keluar
      </button>
    </div>
  );
}
