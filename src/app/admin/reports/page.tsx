import { connection } from "next/server";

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
import { listReports } from "@/lib/services/admin/reports";

export const instant = false;

const STATUSES = ["ALL", "PENDING", "UNDER_REVIEW", "RESOLVED", "REJECTED"] as const;
const CATEGORIES = [
  "ALL",
  "INCORRECT_MATCH_RESULT",
  "SUSPICIOUS_MATCH_ACTIVITY",
  "INAPPROPRIATE_PROFILE",
  "TOURNAMENT_DISPUTE",
  "OTHER",
] as const;

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; category?: string; page?: string }>;
}) {
  await connection();

  const params = await searchParams;
  const page = Math.max(Number.parseInt(params.page ?? "1", 10) || 1, 1);

  let result: Awaited<ReturnType<typeof listReports>>;
  try {
    result = await listReports({ status: params.status, category: params.category, page });
  } catch (error) {
    return <AdminErrorState message={error instanceof Error ? error.message : "Unable to load reports."} />;
  }

  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.category) query.set("category", params.category);
  const baseQuery = query.toString();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Reports & disputes"
        description="Review player submissions, record internal notes and close reports with a resolution reason."
      />

      <form method="get" className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="admin-report-status" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Status
          </label>
          <select
            id="admin-report-status"
            name="status"
            defaultValue={params.status ?? "ALL"}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="admin-report-category" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Category
          </label>
          <select
            id="admin-report-category"
            name="category"
            defaultValue={params.category ?? "ALL"}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category === "ALL" ? "All categories" : category.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" className="text-sm">
          Apply
        </Button>
      </form>

      <AdminPanel title="Submitted reports" description={`${result.total} matching reports`}>
        {result.items.length === 0 ? (
          <AdminEmptyState
            title="No reports match these filters"
            description="Reports submitted by players will appear here."
          />
        ) : (
          <AdminTable>
            <thead>
              <tr>
                <AdminTh>Report</AdminTh>
                <AdminTh>Category</AdminTh>
                <AdminTh>Status</AdminTh>
                <AdminTh>Reporter</AdminTh>
                <AdminTh>Submitted</AdminTh>
                <AdminTh className="text-right">Actions</AdminTh>
              </tr>
            </thead>
            <tbody>
              {result.items.map((report) => (
                <tr key={report.id} className="border-t border-slate-100 align-top">
                  <AdminTd className="max-w-md">
                    <p className="font-medium text-slate-900">
                      {report.targetType.replaceAll("_", " ")}
                      {report.targetId ? <span className="ml-1 text-xs text-slate-400">#{report.targetId.slice(0, 8)}</span> : null}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-600">{report.description}</p>
                  </AdminTd>
                  <AdminTd className="text-xs text-slate-600">{report.category.replaceAll("_", " ")}</AdminTd>
                  <AdminTd>
                    <StatusBadge value={report.status} />
                    {report._count.notes ? (
                      <p className="mt-1 text-xs text-slate-500">{report._count.notes} note(s)</p>
                    ) : null}
                  </AdminTd>
                  <AdminTd className="text-xs text-slate-600">
                    <p>{report.reporter.name}</p>
                    <p className="text-slate-400">{report.reporter.email}</p>
                  </AdminTd>
                  <AdminTd className="text-xs text-slate-500">
                    {report.createdAt.toLocaleDateString("en", { dateStyle: "medium" })}
                  </AdminTd>
                  <AdminTd className="text-right">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <AdminDialog
                        trigger={<Button type="button" variant="secondary" className="text-xs">Note</Button>}
                        title="Add internal note"
                        description="Internal notes are visible to administrators only and are recorded in the audit log."
                        endpoint={`/api/admin/reports/${report.id}`}
                        method="POST"
                        payload={{ action: "NOTE" }}
                        confirmLabel="Add note"
                        successMessage="Note added."
                        fields={[{ name: "body", label: "Note", type: "textarea", required: true }]}
                      />
                      <AdminDialog
                        trigger={<Button type="button" variant="secondary" className="text-xs">Change status</Button>}
                        title="Change report status"
                        description="Every status change is recorded with the previous status, the new status and a reason."
                        endpoint={`/api/admin/reports/${report.id}`}
                        method="POST"
                        payload={{ action: "STATUS" }}
                        confirmLabel="Update status"
                        successMessage="Report status updated."
                        fields={[
                          {
                            name: "status",
                            label: "New status",
                            type: "select",
                            required: true,
                            defaultValue: report.status,
                            options: [
                              { value: "PENDING", label: "Pending" },
                              { value: "UNDER_REVIEW", label: "Under review" },
                              { value: "RESOLVED", label: "Resolved" },
                              { value: "REJECTED", label: "Rejected" },
                            ],
                          },
                          {
                            name: "reason",
                            label: "Reason",
                            type: "textarea",
                            required: true,
                            help: "A reason is required when resolving or rejecting a report.",
                          },
                        ]}
                      />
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
