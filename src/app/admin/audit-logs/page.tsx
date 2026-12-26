import { connection } from "next/server";

import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  AdminPagination,
  AdminPanel,
  AdminTable,
  AdminTd,
  AdminTh,
} from "@/components/admin/admin-ui";
import { listAuditLogs, type AuditAction } from "@/lib/admin/audit";

export const instant = false;

const ACTIONS: (AuditAction | "ALL")[] = [
  "ALL",
  "USER_ROLE_CHANGED",
  "USER_SUSPENDED",
  "USER_REACTIVATED",
  "USER_RESTRICTED",
  "USER_DELETED",
  "PLAYER_PROFILE_CORRECTED",
  "MATCH_FLAGGED",
  "MATCH_CANCELLED",
  "MATCH_RESULT_CORRECTED",
  "TOURNAMENT_FLAGGED",
  "TOURNAMENT_CANCELLED",
  "TOURNAMENT_CORRECTED",
  "REPORT_STATUS_CHANGED",
  "REPORT_NOTED",
  "PLATFORM_SETTINGS_UPDATED",
  "ADMIN_NOTIFICATION_SENT",
];

export default async function AdminAuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string; targetType?: string; page?: string }>;
}) {
  await connection();

  const params = await searchParams;
  const page = Math.max(Number.parseInt(params.page ?? "1", 10) || 1, 1);
  const action = (ACTIONS.includes(params.action as AuditAction) ? params.action : "ALL") as AuditAction | "ALL";

  let result: Awaited<ReturnType<typeof listAuditLogs>>;
  try {
    result = await listAuditLogs({ action, targetType: params.targetType, page });
  } catch (error) {
    return <AdminErrorState message={error instanceof Error ? error.message : "Unable to load audit logs."} />;
  }

  const query = new URLSearchParams();
  if (action !== "ALL") query.set("action", action);
  if (params.targetType) query.set("targetType", params.targetType);
  const baseQuery = query.toString();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Audit logs"
        description="An immutable record of every administrative action, with the acting administrator, the previous and new values and the stated reason."
      />

      <form method="get" className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="admin-audit-action" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Action
          </label>
          <select
            id="admin-audit-action"
            name="action"
            defaultValue={action}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          >
            {ACTIONS.map((option) => (
              <option key={option} value={option}>
                {option === "ALL" ? "All actions" : option.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="admin-audit-target" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Target type
          </label>
          <input
            id="admin-audit-target"
            type="text"
            name="targetType"
            defaultValue={params.targetType ?? ""}
            placeholder="USER, MATCH, …"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-full bg-[#0B82FF] px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B82FF]"
        >
          Apply
        </button>
      </form>

      <AdminPanel title="Administrative activity" description={`${result.total} recorded entries`}>
        {result.items.length === 0 ? (
          <AdminEmptyState
            title="No audit entries match these filters"
            description="Administrative actions appear here as they are performed."
          />
        ) : (
          <AdminTable>
            <thead>
              <tr>
                <AdminTh>Action</AdminTh>
                <AdminTh>Target</AdminTh>
                <AdminTh>Change</AdminTh>
                <AdminTh>Reason</AdminTh>
                <AdminTh>Administrator</AdminTh>
                <AdminTh>When</AdminTh>
              </tr>
            </thead>
            <tbody>
              {result.items.map((entry) => (
                <tr key={entry.id} className="border-t border-slate-100 align-top">
                  <AdminTd className="whitespace-nowrap text-xs font-medium text-slate-900">
                    {entry.action.replaceAll("_", " ")}
                  </AdminTd>
                  <AdminTd className="text-xs text-slate-600">
                    <p>{entry.targetType}</p>
                    {entry.targetUser ? <p className="text-slate-400">{entry.targetUser.name}</p> : null}
                  </AdminTd>
                  <AdminTd className="max-w-xs text-xs text-slate-600">
                    {entry.previousValue ? <p className="truncate text-slate-400">was: {entry.previousValue}</p> : null}
                    {entry.newValue ? <p className="truncate">now: {entry.newValue}</p> : null}
                  </AdminTd>
                  <AdminTd className="max-w-xs text-xs text-slate-600">{entry.reason ?? "—"}</AdminTd>
                  <AdminTd className="text-xs text-slate-600">
                    <p>{entry.admin.name}</p>
                    <p className="text-slate-400">{entry.admin.email}</p>
                  </AdminTd>
                  <AdminTd className="whitespace-nowrap text-xs text-slate-500">
                    {entry.createdAt.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}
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
