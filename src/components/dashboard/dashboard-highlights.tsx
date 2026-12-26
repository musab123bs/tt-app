import Link from "next/link";
import {
  Bell,
  CalendarDays,
  Megaphone,
  Radio,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import type { DashboardHighlights } from "@/lib/services/dashboard-highlights";

function HighlightIcon({ children, className }: { children: React.ReactNode; className: string }) {
  return (
    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${className}`}>
      {children}
    </div>
  );
}

export function DashboardHighlightsGrid({ highlights }: { highlights: DashboardHighlights }) {
  const {
    manOfTheMatch,
    playerOfTheMonth,
    liveMatches,
    upcomingTournament,
    news,
    alerts,
    unreadAlerts,
  } = highlights;

  return (
    <section aria-label="Highlights" className="mt-8">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Highlights</h2>
          <p className="mt-1 text-sm text-slate-500">
            Standout players, live matches, upcoming events, news and alerts.
          </p>
        </div>
        {unreadAlerts > 0 ? (
          <Link
            href="/notifications"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0B82FF] hover:underline"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadAlerts} unread alert{unreadAlerts === 1 ? "" : "s"}
          </Link>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-start gap-3">
            <HighlightIcon className="bg-amber-50 text-amber-600">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </HighlightIcon>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Man of the match
              </p>
              {manOfTheMatch ? (
                <>
                  <p className="mt-1 truncate text-lg font-semibold text-slate-900">
                    {manOfTheMatch.player.name}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {manOfTheMatch.points} points in your last match
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {manOfTheMatch.teamLabel} · {manOfTheMatch.matchLabel}
                  </p>
                  <Link
                    href={`/matches/${manOfTheMatch.matchId}`}
                    className="mt-3 inline-block text-sm font-medium text-[#0B82FF] hover:underline"
                  >
                    Open match
                  </Link>
                </>
              ) : (
                <p className="mt-2 text-sm text-slate-500">
                  Complete a match to see your man of the match.
                </p>
              )}
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start gap-3">
            <HighlightIcon className="bg-emerald-50 text-emerald-700">
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </HighlightIcon>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Player of the month
              </p>
              {playerOfTheMonth ? (
                <>
                  <p className="mt-1 truncate text-lg font-semibold text-slate-900">
                    {playerOfTheMonth.player.name}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {playerOfTheMonth.wins} win{playerOfTheMonth.wins === 1 ? "" : "s"} in{" "}
                    {playerOfTheMonth.played} match{playerOfTheMonth.played === 1 ? "" : "es"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {playerOfTheMonth.winRate}% win rate · last 30 days
                  </p>
                  <Link
                    href="/analytics"
                    className="mt-3 inline-block text-sm font-medium text-[#0B82FF] hover:underline"
                  >
                    Open leaderboard
                  </Link>
                </>
              ) : (
                <p className="mt-2 text-sm text-slate-500">
                  No rated matches in the last 30 days yet.
                </p>
              )}
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start gap-3">
            <HighlightIcon className="bg-blue-50 text-blue-700">
              <Radio className="h-5 w-5" aria-hidden="true" />
            </HighlightIcon>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Live matches
              </p>
              {liveMatches.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">
                  No match of yours is being scored right now.
                </p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {liveMatches.map((match) => (
                    <li key={match.id}>
                      <Link
                        href={`/matches/${match.id}`}
                        className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm hover:bg-slate-100"
                      >
                        <span className="min-w-0 truncate text-slate-700">
                          {match.teams[0]} vs {match.teams[1]}
                        </span>
                        <span className="shrink-0 font-semibold text-slate-900">{match.score}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start gap-3">
            <HighlightIcon className="bg-violet-50 text-violet-700">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </HighlightIcon>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Next tournament
              </p>
              {upcomingTournament ? (
                <>
                  <p className="mt-1 truncate text-lg font-semibold text-slate-900">
                    {upcomingTournament.name}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(
                      new Date(upcomingTournament.startDate),
                    )}
                    {upcomingTournament.location ? ` · ${upcomingTournament.location}` : ""}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    {upcomingTournament.participantCount}/{upcomingTournament.maxParticipants} players
                  </p>
                  <Link
                    href={`/tournaments/${upcomingTournament.id}`}
                    className="mt-3 inline-block text-sm font-medium text-[#0B82FF] hover:underline"
                  >
                    Open tournament
                  </Link>
                </>
              ) : (
                <p className="mt-2 text-sm text-slate-500">
                  No upcoming tournament is scheduled right now.
                </p>
              )}
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start gap-3">
            <HighlightIcon className="bg-rose-50 text-rose-700">
              <Megaphone className="h-5 w-5" aria-hidden="true" />
            </HighlightIcon>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">News</p>
              {news.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">No platform announcements yet.</p>
              ) : (
                <ul className="mt-2 space-y-3">
                  {news.map((item) => (
                    <li key={item.id}>
                      <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{item.body}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(
                          new Date(item.publishedAt),
                        )}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start gap-3">
            <HighlightIcon className="bg-slate-100 text-slate-700">
              <Bell className="h-5 w-5" aria-hidden="true" />
            </HighlightIcon>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Alerts</p>
              {alerts.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">You have no alerts right now.</p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {alerts.map((alert) => (
                    <li key={alert.id}>
                      <Link
                        href={alert.link ?? "/notifications"}
                        className={`block rounded-lg px-3 py-2 text-sm hover:bg-slate-50 ${
                          alert.isUnread ? "bg-blue-50/70" : "bg-slate-50"
                        }`}
                      >
                        <span className="font-medium text-slate-900">{alert.title}</span>
                        <span className="mt-0.5 block text-xs text-slate-500">{alert.body}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}
