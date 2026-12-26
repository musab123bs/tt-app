import { connection } from "next/server";

import { AdminErrorState, AdminPageHeader, AdminPanel, AdminStatCard, AdminTable, AdminTd, AdminTh, StatusBadge } from "@/components/admin/admin-ui";
import { getPlayerLeaderboard } from "@/lib/services/analytics";
import type { LeaderboardPeriod } from "@/lib/analytics/calculations";

export const instant = false;

const PERIODS: { value: LeaderboardPeriod; label: string }[] = [
  { value: "overall", label: "All time" },
  { value: "weekly", label: "This week" },
  { value: "monthly", label: "This month" },
  { value: "yearly", label: "This year" },
];

export default async function AdminRankingsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  await connection();

  const params = await searchParams;
  const period = (PERIODS.some((option) => option.value === params.period) ? params.period : "overall") as LeaderboardPeriod;

  let leaderboard: Awaited<ReturnType<typeof getPlayerLeaderboard>>;
  try {
    leaderboard = await getPlayerLeaderboard(period);
  } catch (error) {
    return <AdminErrorState message={error instanceof Error ? error.message : "Unable to load rankings."} />;
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Rankings"
        description="Platform leaderboard computed from completed match records. Eligibility follows the ranking settings."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {PERIODS.map((option) => (
              <a
                key={option.value}
                href={`?period=${option.value}`}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                  period === option.value
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {option.label}
              </a>
            ))}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <AdminStatCard label="Ranked players" value={leaderboard.players.length} />
        <AdminStatCard
          label="Eligible players"
          value={leaderboard.players.filter((player) => player.eligible).length}
          accent="emerald"
        />
        <AdminStatCard label="Minimum matches" value={leaderboard.minimumMatches} accent="slate" />
      </div>

      <AdminPanel title="Leaderboard" description="Players ranked by win percentage, with tie-breaks applied.">
        {leaderboard.players.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">No completed matches have been recorded yet.</p>
        ) : (
          <AdminTable>
            <thead>
              <tr>
                <AdminTh>Rank</AdminTh>
                <AdminTh>Player</AdminTh>
                <AdminTh>Played</AdminTh>
                <AdminTh>Won</AdminTh>
                <AdminTh>Win rate</AdminTh>
                <AdminTh>Eligibility</AdminTh>
              </tr>
            </thead>
            <tbody>
              {leaderboard.players.map((player) => (
                <tr key={player.id} className="border-t border-slate-100">
                  <AdminTd className="font-semibold tabular-nums text-slate-900">{player.rank}</AdminTd>
                  <AdminTd>
                    <p className="font-medium text-slate-900">{player.name}</p>
                    {player.level ? <StatusBadge value={player.level} /> : null}
                  </AdminTd>
                  <AdminTd className="tabular-nums">{player.played}</AdminTd>
                  <AdminTd className="tabular-nums">{player.won}</AdminTd>
                  <AdminTd className="tabular-nums">{player.winPercentage}%</AdminTd>
                  <AdminTd>
                    <StatusBadge value={player.eligible ? "ACTIVE" : "PENDING"} />
                  </AdminTd>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </AdminPanel>
    </div>
  );
}
