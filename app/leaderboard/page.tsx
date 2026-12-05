import LeaderboardTabs from '@/components/LeaderboardTabs';

export default function LeaderboardPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold text-[--text]">Leaderboard</h1>
      <LeaderboardTabs />
    </div>
  );
}
