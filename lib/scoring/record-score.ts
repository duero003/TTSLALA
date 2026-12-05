import type { SupabaseClient } from '@supabase/supabase-js';

type RecordScoreInput = {
  supabase: SupabaseClient;
  userId: string;
  sessionId: string;
  level: string;
  score: number;
  elapsedSeconds: number;
  hintsTotal: number;
  isDaily: boolean;
  dailyDate: string | null;
};

/**
 * Menulis satu baris ke tabel `scores` setelah puzzle selesai dengan benar.
 * Panggil ini dari POST /api/puzzle/:id/finish, HANYA untuk user yang login
 * (guest tidak pernah ditulis ke scores).
 *
 * Gunakan supabase client service-role (server-only) di sini, karena RLS
 * tabel `scores` tidak punya public policy (lihat section 12 PRD).
 *
 * Untuk Daily Challenge: constraint unique(user_id, daily_date) di DB
 * yang menjamin cuma percobaan pertama yang kehitung. Kalau user retry
 * setelah selesai, insert ini akan kena unique_violation (kode 23505)
 * dan sengaja diabaikan di sini -- itu bukan error, itu caranya "hanya
 * percobaan pertama yang dicatat" (section 8 PRD).
 *
 * counts_for_leaderboard di-set true di sini untuk semua level.
 * Logika cap untuk Mode Mini (maks sekian skor Mini per hari yang
 * dihitung ke leaderboard) BELUM diimplementasi -- itu scope sesi 16
 * (section 18.2 & 18.5 PRD). Jangan lupa balik ke file ini nanti.
 */
export async function recordScore(input: RecordScoreInput) {
  const {
    supabase,
    userId,
    sessionId,
    level,
    score,
    elapsedSeconds,
    hintsTotal,
    isDaily,
    dailyDate,
  } = input;

  const { error } = await supabase.from('scores').insert({
    user_id: userId,
    session_id: sessionId,
    level,
    score,
    elapsed_seconds: elapsedSeconds,
    hints_total: hintsTotal,
    is_daily: isDaily,
    daily_date: dailyDate,
    counts_for_leaderboard: true,
  });

  if (error) {
    if (isDaily && error.code === '23505') {
      // User sudah pernah dapat skor Daily Challenge hari ini -- diharapkan, bukan error.
      return;
    }
    throw error;
  }
}
