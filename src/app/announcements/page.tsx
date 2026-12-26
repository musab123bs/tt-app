import { connection } from "next/server";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { PageHeader } from "@/components/shared/page-header";
import { listAnnouncements } from "@/lib/services/announcements";
import { requireUser } from "@/lib/session";

export const instant = false;

export default async function AnnouncementsPage() {
  await connection();

  const session = await requireUser();
  const announcements = await listAnnouncements();

  return (
    <DashboardShell playerName={session.user.name ?? "Player"} playerImage={session.user.image ?? null}>
      <main className="p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Announcements"
          description="Platform news published by the administration."
        />

        {announcements.length === 0 ? (
          <div className="mt-6 max-w-3xl rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h2 className="font-semibold">No announcements yet</h2>
            <p className="mt-2 text-sm text-slate-500">
              When the administration publishes platform news it will appear here and in your inbox.
            </p>
          </div>
        ) : (
          <ul className="mt-6 max-w-3xl space-y-3">
            {announcements.map((announcement) => (
              <li key={announcement.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs uppercase tracking-wide text-blue-700">
                  {new Date(announcement.publishedAt).toLocaleDateString()}
                  {announcement.expiresAt
                    ? ` · until ${new Date(announcement.expiresAt).toLocaleDateString()}`
                    : ""}
                </p>
                <h2 className="mt-1 text-lg font-semibold text-slate-900">{announcement.title}</h2>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                  {announcement.body}
                </p>
              </li>
            ))}
          </ul>
        )}
      </main>
    </DashboardShell>
  );
}
