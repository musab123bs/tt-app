import { connection } from "next/server";
import Link from "next/link";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { NotificationList } from "@/components/notifications/notification-list";
import { PageHeader } from "@/components/shared/page-header";
import { listUserNotifications } from "@/lib/services/notifications";
import { requireUser } from "@/lib/session";

export const instant = false;

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; unread?: string }>;
}) {
  await connection();

  const session = await requireUser();
  const params = await searchParams;

  const page = Number.parseInt(params.page ?? "1", 10);
  const onlyUnread = params.unread === "true";

  const result = await listUserNotifications(session.user.id, {
    page: Number.isFinite(page) && page > 0 ? page : 1,
    onlyUnread,
  });

  const items = result.items.map((item) => ({
    id: item.id,
    title: item.title,
    body: item.body,
    link: item.link,
    category: item.category,
    readAt: item.readAt?.toISOString() ?? null,
    createdAt: item.createdAt.toISOString(),
  }));

  return (
    <DashboardShell playerName={session.user.name ?? "Player"} playerImage={session.user.image ?? null}>
      <main className="p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Notifications"
          description="Match results, challenges, tournament updates and platform announcements."
        />

        <div className="mt-6 flex gap-2">
          <Link
            href="/notifications"
            className={`rounded-full px-4 py-2 text-sm font-medium ${
              onlyUnread ? "border border-slate-200 bg-white text-slate-700" : "bg-[#0B82FF] text-white"
            }`}
          >
            All
          </Link>
          <Link
            href="/notifications?unread=true"
            className={`rounded-full px-4 py-2 text-sm font-medium ${
              onlyUnread ? "bg-[#0B82FF] text-white" : "border border-slate-200 bg-white text-slate-700"
            }`}
          >
            Unread{result.unread > 0 ? ` (${result.unread})` : ""}
          </Link>
        </div>

        <div className="mt-4 max-w-3xl">
          <NotificationList
            items={items}
            total={result.total}
            page={result.page}
            pageCount={result.pageCount}
            onlyUnread={onlyUnread}
          />
        </div>
      </main>
    </DashboardShell>
  );
}
