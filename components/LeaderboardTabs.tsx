'use client';

import { useEffect, useState } from 'react';

type Period = 'daily' | 'weekly' | 'all';

type Row = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  score: number;
  rank: number;
};

const TABS: { key: Period; label: string }[] = [
  { key: 'daily', label: 'Harian' },
  { key: 'weekly', label: 'Mingguan' },
  { key: 'all', label: 'Sepanjang Waktu' },
];

export default function LeaderboardTabs() {
  const [period, setPeriod] = useState<Period>('daily');
  const [top, setTop] = useState<Row[]>([]);
  const [ownRank, setOwnRank] = useState<{ rank: number; score: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetch(`/api/leaderboard?period=${period}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setTop(data.top ?? []);
        setOwnRank(data.ownRank ?? null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [period]);

  return (
    <div className="mt-4">
      <div className="flex gap-2 border-b border-[--cell-border]">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setPeriod(tab.key)}
            className={`px-4 py-2 text-sm font-medium transition ${
              period === tab.key
                ? 'border-b-2 border-[--primary] text-[--primary]'
                : 'text-[--muted] hover:text-[--text]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="mt-6 text-center text-sm text-[--muted]">Memuat...</p>
      ) : top.length === 0 ? (
        <p className="mt-6 text-center text-sm text-[--muted]">Belum ada data.</p>
      ) : (
        <ol className="mt-4 divide-y divide-[--cell-border]">
          {top.map((row) => (
            <li key={row.user_id} className="flex items-center gap-3 py-3">
              <span className="w-6 text-sm font-semibold text-[--muted]">{row.rank}</span>
              {row.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={row.avatar_url} alt="" className="h-8 w-8 rounded-full" />
              ) : (
                <span className="h-8 w-8 rounded-full bg-[--cell-word]" />
              )}
              <span className="flex-1 text-sm font-medium text-[--text]">{row.display_name}</span>
              <span className="text-sm font-semibold text-[--primary]">{row.score}</span>
            </li>
          ))}
        </ol>
      )}

      {ownRank && !top.some((r) => r.rank === ownRank.rank) && (
        <div className="mt-4 rounded-lg bg-[--cell-word] px-4 py-2 text-sm text-[--text]">
          Peringkat kamu: #{ownRank.rank} — {ownRank.score} poin
        </div>
      )}
    </div>
  );
}
