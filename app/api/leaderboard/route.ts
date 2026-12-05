import { NextResponse } from 'next/server';
import { createSupabaseServer } from '@/lib/supabase/server-client';

type Period = 'daily' | 'weekly' | 'all';

type RawRow = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  score?: number;
  total_score?: number;
};

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const period = (searchParams.get('period') ?? 'daily') as Period;

  if (!['daily', 'weekly', 'all'].includes(period)) {
    return NextResponse.json({ error: 'Period tidak valid' }, { status: 400 });
  }

  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();

  const rpcName = period === 'daily'
    ? 'leaderboard_daily'
    : period === 'weekly'
      ? 'leaderboard_weekly'
      : 'leaderboard_alltime';

  const { data, error } = await supabase.rpc(rpcName);
  if (error) {
    return NextResponse.json({ error: 'Gagal ambil leaderboard' }, { status: 500 });
  }

  const rows = (data ?? []) as RawRow[];
  const normalized = rows.map((row) => ({
    user_id: row.user_id,
    display_name: row.display_name,
    avatar_url: row.avatar_url,
    score: period === 'daily' ? (row.score ?? 0) : Number(row.total_score ?? 0),
  }));
  const top = normalized.slice(0, 50).map((row, index) => ({ ...row, rank: index + 1 }));

  let ownRank: { rank: number; score: number } | null = null;
  if (user) {
    const index = normalized.findIndex((row) => row.user_id === user.id);
    if (index >= 0) ownRank = { rank: index + 1, score: normalized[index].score };
  }

  return NextResponse.json({ period, top, ownRank });
}
