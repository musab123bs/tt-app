import { connection } from "next/server";
import Link from "next/link";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { PageHeader } from "@/components/shared/page-header";
import { getActivityFeed } from "@/lib/services/social";
import { requireUser } from "@/lib/session";

export const instant = false;

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await connection();

  const session = await requireUser();
  const params = await searchParams;
  const page = Number.parseInt(params.page ?? "1", 10);

  const feed = await getActivityFeed(session.user.id, {
    page: Number.isFinite(page) && page > 0 ? page : 1,
  });

  return (
    <DashboardShell playerName={session.user.name ?? "Player"} playerImage={session.user.image ?? null}>
      <main className="p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Your feed"
          description="Matches involving the players you follow, newest first."
        />

        {feed.followedCount === 0 ? (
          <div className="mt-6 max-w-3xl rounded-2xl border border-dashed border-slate-300 bg-white p-8">
            <h2 className="font-semibold">Follow players to fill your feed</h2>
            <p className="mt-2 text-sm text-slate-500">
              Open any player profile and use the follow button. Their matches will then appear here.
            </p>
            <Link
              href="/players"
              className="mt-4 inline-flex rounded-full bg-[#0B82FF] px-4 py-2 text-sm font-medium text-white"
            >
              Browse players
            </Link>
          </div>
        ) : null}

        {feed.items.length === 0 ? (
          <p className="mt-6 max-w-3xl rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-500">
            No matches yet for the players you follow.
          </p>
        ) : (
          <ul className="mt-6 max-w-3xl space-y-2">
            {feed.items.map((item) => (
              <li key={item.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {item.player1.name} vs {item.player2.name}
                    </p>
                    <p className="mt-1 text-xs uppercase tracking-wide text-slate-400">
                      {item.status.toLowerCase().replace("_", " ")} · best of {item.bestOf}
                      {item.completedAt
                        ? ` · ${new Date(item.completedAt).toLocaleDateString()}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-slate-700">
                      {item.player1GamesWon}–{item.player2GamesWon}
                    </span>
                    <Link
                      href={`/matches/${item.id}`}
                      className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Open
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        {feed.pageCount > 1 ? (
          <div className="mt-4 flex max-w-3xl items-center justify-between text-sm text-slate-600">
            <Link
              href={`/feed?page=${Math.max(feed.page - 1, 1)}`}
              className={`rounded-full border border-slate-200 bg-white px-4 py-2 font-medium ${
                feed.page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-slate-50"
              }`}
            >
              Previous
            </Link>
            <span>
              Page {feed.page} of {feed.pageCount}
            </span>
            <Link
              href={`/feed?page=${Math.min(feed.page + 1, feed.pageCount)}`}
              className={`rounded-full border border-slate-200 bg-white px-4 py-2 font-medium ${
                feed.page >= feed.pageCount ? "pointer-events-none opacity-40" : "hover:bg-slate-50"
              }`}
            >
              Next
            </Link>
          </div>
        ) : null}
      </main>
    </DashboardShell>
  );
}
