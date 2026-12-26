import { connection } from "next/server";

import { AnnouncementForm } from "@/components/admin/announcement-form";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  AdminPanel,
} from "@/components/admin/admin-ui";
import { listAnnouncements } from "@/lib/services/announcements";

export const instant = false;

export default async function AdminAnnouncementsPage() {
  await connection();

  let announcements: Awaited<ReturnType<typeof listAnnouncements>>;
  try {
    announcements = await listAnnouncements({ includeExpired: true });
  } catch (error) {
    return (
      <AdminErrorState
        message={error instanceof Error ? error.message : "Unable to load announcements."}
      />
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Announcements"
        description="Publish platform news to every active player. Each publication is recorded in the audit log."
      />

      <AdminPanel
        title="Publish an announcement"
        description="Announcements are delivered to active players and appear on their announcements page."
      >
        <div className="p-5">
          <AnnouncementForm />
        </div>
      </AdminPanel>

      <AdminPanel title="Published announcements" description="Most recent first.">
        {announcements.length === 0 ? (
          <AdminEmptyState
            title="No announcements published"
            description="Once you publish an announcement it will be listed here with its publish date."
          />
        ) : (
          <ul className="divide-y divide-slate-200">
            {announcements.map((announcement) => {
              const expired = announcement.expired;
              return (
                <li key={announcement.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{announcement.title}</p>
                      <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">{announcement.body}</p>
                    </div>
                    {expired ? (
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                        Expired
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                        Live
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    Published {announcement.publishedAt.toISOString().slice(0, 10)}
                    {announcement.expiresAt
                      ? ` · Expires ${announcement.expiresAt.toISOString().slice(0, 10)}`
                      : ""}
                    {announcement.createdBy?.name ? ` · ${announcement.createdBy.name}` : ""}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </AdminPanel>
    </div>
  );
}
