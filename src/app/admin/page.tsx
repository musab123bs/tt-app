import { connection } from "next/server";

import Link from "next/link";

import {
  AdminEmptyState,
  AdminPanel,
  AdminStatCard,
  AdminTable,
  AdminTd,
  AdminTh,
  StatusBadge,
} from "@/components/admin/admin-ui";
import { getAdminOverview } from "@/lib/services/admin/overview";

export const instant = false;

export default async function AdminOverviewPage() {
  await connection();

  let overview: Awaited<ReturnType<typeof getAdminOverview>>;
  try {
    overview = await getAdminOverview();
  } catch (error) {
    return (
      <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
        {error instanceof Error ? error.message : "Unable to load the admin overview."}
      </div>
    );
  }

  const { users, matches, tournaments, reports, activity } = overview;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Platform overview</h1>
        <p className="mt-1 text-sm text-slate-500">
          Live platform statistics computed from the database.
        </p>
      </div>

      <section aria-label="User statistics" className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Users</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AdminStatCard label="Total users" value={users.total} />
          <AdminStatCard label="Active" value={users.active} accent="emerald" />
          <AdminStatCard label="Suspended" value={users.suspended} accent="amber" hint={`${users.restricted} restricted`} />
          <AdminStatCard
            label="New this week"
            value={users.newThisWeek}
            hint={`${users.newThisMonth} this month`}
          />
        </div>
        <p className="text-xs text-slate-500">
          {users.withCompletedProfile} player profile{users.withCompletedProfile === 1 ? "" : "s"} completed ·
          {" "}
          {users.deleted} deleted account{users.deleted === 1 ? "" : "s"} retained for historical records.
        </p>
      </section>

      <section aria-label="Match statistics" className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Matches</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AdminStatCard label="Total matches" value={matches.total} />
          <AdminStatCard label="Completed" value={matches.completed} accent="emerald" />
          <AdminStatCard label="Ongoing" value={matches.ongoing} hint={`${matches.scheduled} scheduled`} />
          <AdminStatCard label="Cancelled" value={matches.abandoned} accent="rose" hint={`${matches.underReview} under review`} />
        </div>
        <p className="text-xs text-slate-500">
          {matches.thisWeek} played this week · {matches.thisMonth} played this month.
        </p>
      </section>

      <section aria-label="Tournament statistics" className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Tournaments</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AdminStatCard label="Total" value={tournaments.total} />
          <AdminStatCard label="Upcoming" value={tournaments.upcoming} />
          <AdminStatCard label="Ongoing" value={tournaments.ongoing} accent="emerald" />
          <AdminStatCard
            label="Cancelled"
            value={tournaments.cancelled}
            accent="rose"
            hint={`${tournaments.completed} completed`}
          />
        </div>
      </section>

      <section aria-label="Report statistics">
        <AdminPanel
          title="Reports & disputes"
          description="Submissions waiting for moderation."
          action={
            <Link
              href="/admin/reports"
              className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Review reports
            </Link>
          }
        >
          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <AdminStatCard label="Total" value={reports.total} />
            <AdminStatCard label="Pending" value={reports.pending} accent="amber" />
            <AdminStatCard label="Under review" value={reports.underReview} />
            <AdminStatCard label="Resolved" value={reports.resolved} accent="emerald" hint={`${reports.rejected} rejected`} />
          </div>
        </AdminPanel>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminPanel title="Recent registrations" description="The newest accounts on the platform.">
          {activity.recentUsers.length === 0 ? (
            <AdminEmptyState title="No registrations yet" description="New accounts will appear here as they register." />
          ) : (
            <AdminTable>
              <thead>
                <tr>
                  <AdminTh>User</AdminTh>
                  <AdminTh>Role</AdminTh>
                  <AdminTh>Joined</AdminTh>
                </tr>
              </thead>
              <tbody>
                {activity.recentUsers.map((user) => (
                  <tr key={user.id} className="border-t border-slate-100">
                    <AdminTd>
                      <p className="font-medium text-slate-900">{user.name}</p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                    </AdminTd>
                    <AdminTd>
                      <StatusBadge value={user.role} />
                    </AdminTd>
                    <AdminTd className="text-xs text-slate-500">
                      {user.createdAt.toLocaleDateString("en", { dateStyle: "medium" })}
                    </AdminTd>
                  </tr>
                ))}
              </tbody>
            </AdminTable>
          )}
        </AdminPanel>

        <AdminPanel title="Recent matches" description="Latest scheduled and completed matches.">
          {activity.recentMatches.length === 0 ? (
            <AdminEmptyState title="No matches recorded" description="Matches will appear here once players start competing." />
          ) : (
            <AdminTable>
              <thead>
                <tr>
                  <AdminTh>Players</AdminTh>
                  <AdminTh>Status</AdminTh>
                  <AdminTh>Scheduled</AdminTh>
                </tr>
              </thead>
              <tbody>
                {activity.recentMatches.map((match) => (
                  <tr key={match.id} className="border-t border-slate-100">
                    <AdminTd className="font-medium text-slate-900">
                      {match.player1Name} vs {match.player2Name}
                    </AdminTd>
                    <AdminTd>
                      <StatusBadge value={match.status} />
                    </AdminTd>
                    <AdminTd className="text-xs text-slate-500">
                      {match.scheduledAt.toLocaleDateString("en", { dateStyle: "medium" })}
                    </AdminTd>
                  </tr>
                ))}
              </tbody>
            </AdminTable>
          )}
        </AdminPanel>

        <AdminPanel title="Recent tournaments" description="Newest competitions on the platform.">
          {activity.recentTournaments.length === 0 ? (
            <AdminEmptyState title="No tournaments yet" description="Tournaments will appear here once organizers create them." />
          ) : (
            <AdminTable>
              <thead>
                <tr>
                  <AdminTh>Tournament</AdminTh>
                  <AdminTh>Status</AdminTh>
                  <AdminTh>Starts</AdminTh>
                </tr>
              </thead>
              <tbody>
                {activity.recentTournaments.map((tournament) => (
                  <tr key={tournament.id} className="border-t border-slate-100">
                    <AdminTd className="font-medium text-slate-900">{tournament.name}</AdminTd>
                    <AdminTd>
                      <StatusBadge value={tournament.status} />
                    </AdminTd>
                    <AdminTd className="text-xs text-slate-500">
                      {tournament.startDate.toLocaleDateString("en", { dateStyle: "medium" })}
                    </AdminTd>
                  </tr>
                ))}
              </tbody>
            </AdminTable>
          )}
        </AdminPanel>

        <AdminPanel
          title="Recent administrative actions"
          description="Latest entries from the audit log."
          action={
            <Link
              href="/admin/audit-logs"
              className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              View all
            </Link>
          }
        >
          {activity.recentAudit.length === 0 ? (
            <AdminEmptyState title="No administrative actions yet" description="Administrative changes will be recorded here." />
          ) : (
            <AdminTable>
              <thead>
                <tr>
                  <AdminTh>Action</AdminTh>
                  <AdminTh>Target</AdminTh>
                  <AdminTh>When</AdminTh>
                </tr>
              </thead>
              <tbody>
                {activity.recentAudit.map((entry) => (
                  <tr key={entry.id} className="border-t border-slate-100">
                    <AdminTd>
                      <p className="font-medium text-slate-900">{entry.action.replaceAll("_", " ")}</p>
                      <p className="text-xs text-slate-500">by {entry.adminName}</p>
                    </AdminTd>
                    <AdminTd className="text-xs text-slate-600">
                      {entry.targetType}
                      {entry.reason ? <span className="block text-slate-500">{entry.reason}</span> : null}
                    </AdminTd>
                    <AdminTd className="text-xs text-slate-500">
                      {entry.createdAt.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}
                    </AdminTd>
                  </tr>
                ))}
              </tbody>
            </AdminTable>
          )}
        </AdminPanel>
      </div>
    </div>
  );
}
