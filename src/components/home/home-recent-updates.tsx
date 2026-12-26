import Link from "next/link";
import { CalendarDays, CircleDot, Radio, Trophy } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { HomeUpdateMatch, HomeUpdates } from "@/lib/services/home-updates";

const outcomeStyles: Record<string, string> = {
  ONGOING: "border-amber-100 bg-amber-50 text-amber-700",
  WON: "border-emerald-100 bg-emerald-50 text-emerald-700",
  LOST: "border-rose-100 bg-rose-50 text-rose-700",
  SCHEDULED: "border-slate-200 bg-slate-50 text-slate-600",
  COMPLETED: "border-blue-100 bg-blue-50 text-blue-700",
};

const outcomeLabels: Record<string, string> = {
  ONGOING: "Live now",
  WON: "Won",
  LOST: "Lost",
  SCHEDULED: "Scheduled",
  COMPLETED: "Completed",
};

function MatchRow({ match }: { match: HomeUpdateMatch }) {
  const teamNames = (players: HomeUpdateMatch["teamOne"]) =>
    players.map((player) => player.name).join(" & ");

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-slate-900">
              {teamNames(match.teamOne) || "Team one"}
            </span>
            <span className="text-sm text-slate-400">vs</span>
            <span className="text-sm font-semibold text-slate-900">
              {teamNames(match.teamTwo) || "Team two"}
            </span>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{match.matchType === "DOUBLES" ? "Doubles" : "Singles"}</span>
            <span aria-hidden="true">·</span>
            <span>Best of {match.bestOf}</span>
            <span aria-hidden="true">·</span>
            <span>{new Date(match.scheduledAt).toLocaleDateString()}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-slate-900">{match.scoreLabel}</span>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${outcomeStyles[match.outcome] ?? outcomeStyles.COMPLETED}`}
          >
            {outcomeLabels[match.outcome] ?? "Completed"}
          </span>
          <Link
            href={`/matches/${match.id}`}
            className="rounded-full border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Open
          </Link>
        </div>
      </div>
    </li>
  );
}

function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm">
      <p className="font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-slate-500">{description}</p>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export function HomeUpdatesSkeleton() {
  return (
    <section aria-label="Loading recent updates" className="flex flex-col gap-10">
      <div className="max-w-2xl">
        <p className="h-3 w-32 animate-pulse rounded bg-slate-200" />
        <p className="mt-3 h-8 w-96 animate-pulse rounded bg-slate-200" />
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-5">
          <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        </div>
        <div className="flex flex-col gap-5">
          <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        </div>
      </div>
    </section>
  );
}

export function HomeRecentUpdates({ updates }: { updates: HomeUpdates }) {
  return (
    <section aria-labelledby="recent-updates-heading" className="flex flex-col gap-10">
      <div className="max-w-2xl">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-blue-600">Recent updates</p>
        <h2 id="recent-updates-heading" className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
          Live matches, results and platform news.
        </h2>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-5">
          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Radio className="h-5 w-5 text-amber-500" aria-hidden="true" />
              <h3 className="text-lg font-semibold text-slate-900">Ongoing matches</h3>
            </div>

            {updates.ongoing.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No live matches right now"
                  description="Matches that start scoring will show up here automatically."
                />
              </div>
            ) : (
              <ul className="mt-4 space-y-3">
                {updates.ongoing.map((match) => (
                  <MatchRow key={match.id} match={match} />
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-[#0B82FF]" aria-hidden="true" />
              <h3 className="text-lg font-semibold text-slate-900">Recent results</h3>
            </div>

            {updates.recent.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No completed matches yet"
                  description="Finished matches are listed here with the final score."
                />
              </div>
            ) : (
              <ul className="mt-4 space-y-3">
                {updates.recent.map((match) => (
                  <MatchRow key={match.id} match={match} />
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-5">
          {updates.isSignedIn ? (
            <>
              <Card className="p-5 sm:p-6">
                <h3 className="text-lg font-semibold text-slate-900">Your wins</h3>
                {updates.won.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState title="No wins yet" description="Your won matches appear here after you finish one." />
                  </div>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {updates.won.map((match) => (
                      <MatchRow key={match.id} match={match} />
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="p-5 sm:p-6">
                <h3 className="text-lg font-semibold text-slate-900">Your losses</h3>
                {updates.lost.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState title="No losses yet" description="Your lost matches appear here after you finish one." />
                  </div>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {updates.lost.map((match) => (
                      <MatchRow key={match.id} match={match} />
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="p-5 sm:p-6">
                <h3 className="text-lg font-semibold text-slate-900">Your activity</h3>
                {updates.activity.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      title="Nothing yet"
                      description="Follow players to see their matches in this feed."
                      action={
                        <Link href="/players" className="text-sm font-medium text-[#0B82FF] hover:underline">
                          Browse players
                        </Link>
                      }
                    />
                  </div>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {updates.activity.map((item) => (
                      <li key={item.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-medium text-slate-900">
                            {item.teamOne.join(" & ")} vs {item.teamTwo.join(" & ")}
                          </p>
                          <span className="text-sm font-semibold text-slate-900">
                            {item.gamesWon[0]}–{item.gamesWon[1]}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <Badge
                            className={
                              item.outcome === "WON"
                                ? outcomeStyles.WON
                                : item.outcome === "LOST"
                                  ? outcomeStyles.LOST
                                  : outcomeStyles.SCHEDULED
                            }
                          >
                            {outcomeLabels[item.outcome] ?? "Completed"}
                          </Badge>
                          <Link href={`/matches/${item.id}`} className="text-sm font-medium text-[#0B82FF] hover:underline">
                            Open match
                          </Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </>
          ) : (
            <Card className="p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <CircleDot className="h-5 w-5 text-[#0B82FF]" aria-hidden="true" />
                <h3 className="text-lg font-semibold text-slate-900">Track your own results</h3>
              </div>
              <p className="mt-2 text-sm text-slate-600">
                Sign in to follow this feed with your own wins, losses and player activity.
              </p>
              <Link
                href="/login"
                className="mt-4 inline-flex rounded-full bg-[#0B82FF] px-4 py-2 text-sm font-medium text-white"
              >
                Sign in
              </Link>
            </Card>
          )}

          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-slate-500" aria-hidden="true" />
              <h3 className="text-lg font-semibold text-slate-900">Platform updates</h3>
            </div>

            {updates.posts.length === 0 ? (
              <div className="mt-4">
                <EmptyState title="No posts yet" description="Announcements from the platform will appear here." />
              </div>
            ) : (
              <ul className="mt-4 space-y-3">
                {updates.posts.map((post) => (
                  <li key={post.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-sm font-semibold text-slate-900">{post.title}</p>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{post.body}</p>
                    <p className="mt-2 text-xs text-slate-400">
                      {post.author} · {new Date(post.publishedAt).toLocaleDateString()}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </section>
  );
}
