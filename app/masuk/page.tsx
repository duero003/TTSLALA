import { LoginButton } from "@/components/auth/LoginButton";
import { safeNext } from "@/lib/auth/safe-next";

export const metadata = { title: "Masuk | TTS LALA" };

export default async function MasukPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-4 py-8">
      <div className="w-full max-w-sm rounded-2xl border border-[var(--cell-border)] bg-[var(--surface)] p-6 shadow-sm">
        <h1 className="text-lg font-semibold text-[var(--text)]">Masuk ke TTS LALA</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Masuk supaya skormu tercatat di leaderboard. Tanpa masuk pun kamu tetap bisa bermain sebagai tamu.
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-[var(--cell-word)] px-3 py-2 text-sm text-[var(--wrong)]">
            Login gagal. Silakan coba lagi.
          </p>
        )}
        <div className="mt-5">
          <LoginButton next={safeNext(next)} />
        </div>
        <p className="mt-4 text-xs text-[var(--muted)]">
          Kami hanya menyimpan nama, email, dan foto profil Google serta skor permainan.
        </p>
      </div>
    </main>
  );
}
