import { connection } from "next/server";

import Link from "next/link";

import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  AdminPagination,
  AdminPanel,
  AdminTable,
  AdminTd,
  AdminTh,
  StatusBadge,
} from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { listPlayers } from "@/lib/services/admin/players";

export const instant = false;

const LEVELS = ["ALL", "BEGINNER", "INTERMEDIATE", "ADVANCED", "PROFESSIONAL"] as const;

export default async function AdminPlayersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; level?: string; page?: string }>;
}) {
  await connection();

  const params = await searchParams;
  const page = Math.max(Number.parseInt(params.page ?? "1", 10) || 1, 1);

  let result: Awaited<ReturnType<typeof listPlayers>>;
  try {
    result = await listPlayers({ search: params.q, level: params.level, page });
  } catch (error) {
    return <AdminErrorState message={error instanceof Error ? error.message : "Unable to load players."} />;
  }

  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q);
  if (params.level) query.set("level", params.level);
  const baseQuery = query.toString();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Player management"
        description="Review player profiles, statistics and participation. Corrections are tracked and never rewrite history."
      />

      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="min-w-[14rem] flex-1">
          <label htmlFor="admin-player-search" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Search
          </label>
          <input
            id="admin-player-search"
            type="search"
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Name, club or account name"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="admin-player-level" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Level
          </label>
          <select
            id="admin-player-level"
            name="level"
            defaultValue={params.level ?? "ALL"}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          >
            {LEVELS.map((level) => (
              <option key={level} value={level}>
                {level === "ALL" ? "All levels" : level.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" className="text-sm">
          Apply
        </Button>
      </form>

      <AdminPanel title="Player profiles" description={`${result.total} matching profiles`}>
        {result.items.length === 0 ? (
          <AdminEmptyState
            title="No players match these filters"
            description="Adjust the search term or level filter to find player profiles."
          />
        ) : (
          <AdminTable>
            <thead>
              <tr>
                <AdminTh>Player</AdminTh>
                <AdminTh>Level</AdminTh>
                <AdminTh>Visibility</AdminTh>
                <AdminTh>Account</AdminTh>
                <AdminTh>Activity</AdminTh>
                <AdminTh className="text-right">Profile</AdminTh>
              </tr>
            </thead>
            <tbody>
              {result.items.map((player) => (
                <tr key={player.id} className="border-t border-slate-100 align-top">
                  <AdminTd>
                    <p className="font-medium text-slate-900">{player.fullName}</p>
                    <p className="text-xs text-slate-500">{player.user.name} · {player.user.email}</p>
                    {player.clubName ? <p className="text-xs text-slate-400">{player.clubName}</p> : null}
                  </AdminTd>
                  <AdminTd>
                    <StatusBadge value={player.level} />
                  </AdminTd>
                  <AdminTd className="text-xs text-slate-600">
                    {player.isPublic ? "Public" : "Private"}
                    {player.profileImage ? <span className="block text-slate-400">Has profile image</span> : null}
                  </AdminTd>
                  <AdminTd>
                    <StatusBadge value={player.user.deletedAt ? "DELETED" : player.user.status} />
                  </AdminTd>
                  <AdminTd className="text-xs text-slate-500">
                    <p>{player.user._count.matchesAsPlayer1 + player.user._count.matchesAsPlayer2} matches recorded</p>
                    <p>{player.user._count.matchesWon} wins</p>
                    <p>{player.user._count.tournamentRegistrations} tournament entries</p>
                  </AdminTd>
                  <AdminTd className="text-right">
                    <Link
                      href={`/admin/players/${player.userId}`}
                      className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      Open
                    </Link>
                  </AdminTd>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        )}
        <AdminPagination page={result.page} pageCount={result.pageCount} total={result.total} query={baseQuery} />
      </AdminPanel>
    </div>
  );
}
