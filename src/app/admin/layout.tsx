import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdminIdentity } from "@/lib/admin/authorization";
import { listNotifications } from "@/lib/admin/notifications";

export const instant = false;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminIdentity();

  let unread = 0;
  try {
    const notifications = await listNotifications({ onlyUnread: true, limit: 50 });
    unread = notifications.length;
  } catch {
    unread = 0;
  }

  return (
    <AdminShell adminName={admin.name} adminEmail={admin.email} unreadNotifications={unread}>
      <div className="p-4 sm:p-6 lg:p-8">{children}</div>
    </AdminShell>
  );
}
