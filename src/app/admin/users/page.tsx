import { connection } from "next/server";

import Link from "next/link";

import { AdminDialog } from "@/components/admin/admin-dialog";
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
import { listUsers } from "@/lib/services/admin/users";

export const instant = false;

const ROLES = ["ALL", "PLAYER", "ADMIN", "COACH", "SCORER", "SUPER_ADMIN"] as const;
const STATUSES = ["ALL", "ACTIVE", "SUSPENDED", "RESTRICTED", "DELETED"] as const;

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; status?: string; page?: string }>;
}) {
  await connection();

  const params = await searchParams;
  const page = Math.max(Number.parseInt(params.page ?? "1", 10) || 1, 1);

  let result: Awaited<ReturnType<typeof listUsers>>;
  try {
    result = await listUsers({
      search: params.q,
      role: params.role,
      status: params.status,
      page,
    });
  } catch (error) {
    return <AdminErrorState message={error instanceof Error ? error.message : "Unable to load users."} />;
  }

  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q);
  if (params.role) query.set("role", params.role);
  if (params.status) query.set("status", params.status);
  const baseQuery = query.toString();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="User management"
        description="Search accounts, change roles and moderate access. Every action is audited."
      />

      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="min-w-[14rem] flex-1">
          <label htmlFor="admin-user-search" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Search
          </label>
          <input
            id="admin-user-search"
            type="search"
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Name, email or profile name"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="admin-user-role" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Role
          </label>
          <select
            id="admin-user-role"
            name="role"
            defaultValue={params.role ?? "ALL"}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          >
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {role.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="admin-user-status" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Status
          </label>
          <select
            id="admin-user-status"
            name="status"
            defaultValue={params.status ?? "ALL"}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" className="text-sm">
          Apply
        </Button>
      </form>

      <AdminPanel title="Registered users" description={`${result.total} matching accounts`}>
        {result.items.length === 0 ? (
          <AdminEmptyState
            title="No users match these filters"
            description="Adjust the search term, role or status filter to find accounts."
          />
        ) : (
          <AdminTable>
            <thead>
              <tr>
                <AdminTh>User</AdminTh>
                <AdminTh>Role</AdminTh>
                <AdminTh>Status</AdminTh>
                <AdminTh>Joined</AdminTh>
                <AdminTh>Activity</AdminTh>
                <AdminTh className="text-right">Actions</AdminTh>
              </tr>
            </thead>
            <tbody>
              {result.items.map((user) => (
                <tr key={user.id} className="border-t border-slate-100 align-top">
                  <AdminTd>
                    <p className="font-medium text-slate-900">{user.name}</p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                  </AdminTd>
                  <AdminTd>
                    <StatusBadge value={user.role} />
                  </AdminTd>
                  <AdminTd>
                    <StatusBadge value={user.status} />
                    {user.suspendedUntil ? (
                      <p className="mt-1 text-xs text-amber-700">
                        Until {user.suspendedUntil.toLocaleDateString("en", { dateStyle: "medium" })}
                      </p>
                    ) : null}
                  </AdminTd>
                  <AdminTd className="text-xs text-slate-500">
                    {user.createdAt.toLocaleDateString("en", { dateStyle: "medium" })}
                  </AdminTd>
                  <AdminTd className="text-xs text-slate-500">
                    <p>{user.completedMatches} completed matches</p>
                    <p>{user.tournaments} tournament entries</p>
                    {user.lastActiveAt ? (
                      <p className="mt-1 text-slate-400">
                        Active {user.lastActiveAt.toLocaleDateString("en", { dateStyle: "medium" })}
                      </p>
                    ) : null}
                  </AdminTd>
                  <AdminTd className="text-right">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {user.status === "DELETED" ? (
                        <span className="text-xs text-slate-400">Retained for history</span>
                      ) : (
                        <>
                          <AdminDialog
                            trigger={<Button type="button" variant="secondary" className="text-xs">Role</Button>}
                            title="Change user role"
                            description={`Update the platform role for ${user.name}. The Super Admin role can only be granted by an existing Super Admin.`}
                            endpoint={`/api/admin/users/${user.id}`}
                            payload={{ action: "CHANGE_ROLE" }}
                            confirmLabel="Update role"
                            successMessage="Role updated."
                            fields={[
                              {
                                name: "role",
                                label: "Role",
                                type: "select",
                                required: true,
                                defaultValue: user.role === "SUPER_ADMIN" ? "PLAYER" : user.role,
                                options: [
                                  { value: "PLAYER", label: "Player" },
                                  { value: "ADMIN", label: "Admin" },
                                  { value: "COACH", label: "Coach" },
                                  { value: "SCORER", label: "Scorer" },
                                  { value: "SUPER_ADMIN", label: "Super Admin" },
                                ],
                              },
                              { name: "reason", label: "Reason", type: "textarea", required: true, placeholder: "Why is this role changing?" },
                            ]}
                          />
                          <AdminDialog
                            trigger={<Button type="button" variant="secondary" className="text-xs">Suspend</Button>}
                            title="Suspend account"
                            description={`Suspended accounts cannot register for tournaments, create matches or edit restricted profile fields. Historical records are preserved.`}
                            endpoint={`/api/admin/users/${user.id}`}
                            payload={{ action: "SUSPEND" }}
                            confirmLabel="Suspend account"
                            destructive
                            successMessage="Account suspended."
                            fields={[
                              { name: "reason", label: "Reason", type: "textarea", required: true, placeholder: "Explain the suspension" },
                              {
                                name: "until",
                                label: "Suspend until",
                                type: "date",
                                help: "Leave empty for an indefinite suspension.",
                              },
                            ]}
                          />
                          <AdminDialog
                            trigger={<Button type="button" variant="secondary" className="text-xs">Restrict</Button>}
                            title="Restrict account"
                            description="Restriction blocks protected write actions without fully suspending the account."
                            endpoint={`/api/admin/users/${user.id}`}
                            payload={{ action: "RESTRICT" }}
                            confirmLabel="Restrict account"
                            successMessage="Account restricted."
                            fields={[{ name: "reason", label: "Reason", type: "textarea", required: true }]}
                          />
                          <AdminDialog
                            trigger={<Button type="button" variant="secondary" className="text-xs">Reactivate</Button>}
                            title="Reactivate account"
                            description="Restore a suspended or restricted account to full access."
                            endpoint={`/api/admin/users/${user.id}`}
                            payload={{ action: "REACTIVATE" }}
                            confirmLabel="Reactivate"
                            successMessage="Account reactivated."
                            fields={[{ name: "reason", label: "Reason", type: "textarea", required: true }]}
                          />
                          <AdminDialog
                            trigger={<Button type="button" variant="secondary" className="text-xs">Delete</Button>}
                            title="Delete account"
                            description={`This soft deletes ${user.name}. Their match and tournament history is preserved and their sessions are revoked. This action cannot be undone from the admin panel.`}
                            endpoint={`/api/admin/users/${user.id}`}
                            payload={{ action: "DELETE" }}
                            confirmLabel="Delete account"
                            destructive
                            successMessage="Account deleted."
                            fields={[{ name: "reason", label: "Reason", type: "textarea", required: true }]}
                          />
                        </>
                      )}
                      <Link
                        href={`/admin/players/${user.id}`}
                        className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                      >
                        Profile
                      </Link>
                    </div>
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
