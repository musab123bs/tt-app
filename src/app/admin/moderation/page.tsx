import { connection } from "next/server";

import { AdminErrorState, AdminPageHeader, AdminPanel, AdminTable, AdminTd, AdminTh, StatusBadge } from "@/components/admin/admin-ui";
import { getPrismaClient } from "@/lib/prisma";

export const instant = false;

export default async function AdminModerationPage() {
  await connection();

  const prisma = getPrismaClient();
  if (!prisma) return <AdminErrorState message="Database unavailable." />;

  let actions: {
    id: string;
    type: string;
    reason: string;
    startsAt: Date;
    endsAt: Date | null;
    revokedAt: Date | null;
    createdAt: Date;
    admin: { id: string; name: string; email: string };
    user: { id: string; name: string; email: string; status: string };
  }[];
  try {
    actions = await prisma.moderationAction.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        type: true,
        reason: true,
        startsAt: true,
        endsAt: true,
        revokedAt: true,
        createdAt: true,
        admin: { select: { id: true, name: true, email: true } },
        user: { select: { id: true, name: true, email: true, status: true } },
      },
    });
  } catch (error) {
    return <AdminErrorState message={error instanceof Error ? error.message : "Unable to load moderation history."} />;
  }

  const suspendedUsers = await prisma.user.findMany({
    where: { status: { in: ["SUSPENDED", "RESTRICTED"] }, deletedAt: null },
    orderBy: { updatedAt: "desc" },
    take: 50,
    select: {
      id: true,
      name: true,
      email: true,
      status: true,
      suspendedUntil: true,
      suspensionReason: true,
      updatedAt: true,
    },
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Moderation"
        description="Suspensions, restrictions and reactivations. Enforcement happens on the server for every protected action."
      />

      <AdminPanel title="Currently moderated accounts" description="Accounts that cannot create matches, register for tournaments or edit restricted profile fields.">
        {suspendedUsers.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">No accounts are currently suspended or restricted.</p>
        ) : (
          <AdminTable>
            <thead>
              <tr>
                <AdminTh>Account</AdminTh>
                <AdminTh>Status</AdminTh>
                <AdminTh>Reason</AdminTh>
                <AdminTh>Until</AdminTh>
                <AdminTh>Updated</AdminTh>
              </tr>
            </thead>
            <tbody>
              {suspendedUsers.map((user) => (
                <tr key={user.id} className="border-t border-slate-100">
                  <AdminTd>
                    <p className="font-medium text-slate-900">{user.name}</p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                  </AdminTd>
                  <AdminTd>
                    <StatusBadge value={user.status} />
                  </AdminTd>
                  <AdminTd className="max-w-xs text-xs text-slate-600">{user.suspensionReason ?? "—"}</AdminTd>
                  <AdminTd className="text-xs text-slate-500">
                    {user.suspendedUntil ? user.suspendedUntil.toLocaleDateString("en", { dateStyle: "medium" }) : "Indefinite"}
                  </AdminTd>
                  <AdminTd className="text-xs text-slate-500">
                    {user.updatedAt.toLocaleDateString("en", { dateStyle: "medium" })}
                  </AdminTd>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </AdminPanel>

      <AdminPanel title="Moderation history" description="The last 100 moderation actions.">
        {actions.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">No moderation actions have been recorded yet.</p>
        ) : (
          <AdminTable>
            <thead>
              <tr>
                <AdminTh>Action</AdminTh>
                <AdminTh>Account</AdminTh>
                <AdminTh>Reason</AdminTh>
                <AdminTh>Administrator</AdminTh>
                <AdminTh>When</AdminTh>
              </tr>
            </thead>
            <tbody>
              {actions.map((action) => (
                <tr key={action.id} className="border-t border-slate-100 align-top">
                  <AdminTd>
                    <StatusBadge value={action.type} />
                    {action.revokedAt ? <p className="mt-1 text-xs text-slate-500">Revoked</p> : null}
                  </AdminTd>
                  <AdminTd>
                    <p className="font-medium text-slate-900">{action.user.name}</p>
                    <p className="text-xs text-slate-500">{action.user.email}</p>
                  </AdminTd>
                  <AdminTd className="max-w-xs text-xs text-slate-600">{action.reason}</AdminTd>
                  <AdminTd className="text-xs text-slate-600">{action.admin.name}</AdminTd>
                  <AdminTd className="text-xs text-slate-500">
                    {action.createdAt.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}
                    {action.endsAt ? (
                      <p className="mt-1 text-slate-400">
                        Ends {action.endsAt.toLocaleDateString("en", { dateStyle: "medium" })}
                      </p>
                    ) : null}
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
