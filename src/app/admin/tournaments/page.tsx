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
import { listTournaments } from "@/lib/services/admin/tournaments";

export const instant = false;

const STATUSES = ["ALL", "DRAFT", "OPEN_REGISTRATION", "REGISTRATION_CLOSED", "IN_PROGRESS", "COMPLETED", "CANCELLED"] as const;
const FORMATS = ["ALL", "SINGLE_ELIMINATION", "ROUND_ROBIN"] as const;

export default async function AdminTournamentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; format?: string; page?: string }>;
}) {
  await connection();

  const params = await searchParams;
  const page = Math.max(Number.parseInt(params.page ?? "1", 10) || 1, 1);

  let result: Awaited<ReturnType<typeof listTournaments>>;
  try {
    result = await listTournaments({ search: params.q, status: params.status, format: params.format, page });
  } catch (error) {
    return <AdminErrorState message={error instanceof Error ? error.message : "Unable to load tournaments."} />;
  }

  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q);
  if (params.status) query.set("status", params.status);
  if (params.format) query.set("format", params.format);
  const baseQuery = query.toString();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Tournament management"
        description="Platform-wide tournament oversight, including participants, fixtures and reported disputes."
      />

      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="min-w-[14rem] flex-1">
          <label htmlFor="admin-tournament-search" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Search
          </label>
          <input
            id="admin-tournament-search"
            type="search"
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Tournament name"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="admin-tournament-status" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Status
          </label>
          <select
            id="admin-tournament-status"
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
          <label htmlFor="admin-tournament-format" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Format
          </label>
          <select
            id="admin-tournament-format"
            name="format"
            defaultValue={params.format ?? "ALL"}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          >
            {FORMATS.map((format) => (
              <option key={format} value={format}>
                {format === "ALL" ? "All formats" : format.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" className="text-sm">
          Apply
        </Button>
      </form>

      <AdminPanel title="All tournaments" description={`${result.total} matching tournaments`}>
        {result.items.length === 0 ? (
          <AdminEmptyState
            title="No tournaments match these filters"
            description="Adjust the search term, status or format filter."
          />
        ) : (
          <AdminTable>
            <thead>
              <tr>
                <AdminTh>Tournament</AdminTh>
                <AdminTh>Status</AdminTh>
                <AdminTh>Organizer</AdminTh>
                <AdminTh>Entries</AdminTh>
                <AdminTh>Starts</AdminTh>
                <AdminTh className="text-right">Actions</AdminTh>
              </tr>
            </thead>
            <tbody>
              {result.items.map((tournament) => (
                <tr key={tournament.id} className="border-t border-slate-100 align-top">
                  <AdminTd>
                    <p className="font-medium text-slate-900">{tournament.name}</p>
                    <p className="text-xs text-slate-500">
                      {tournament.format.replaceAll("_", " ")} · best of {tournament.bestOf}
                    </p>
                    {tournament.reviewState !== "NONE" ? (
                      <p className="mt-1">
                        <StatusBadge value={tournament.reviewState} />
                      </p>
                    ) : null}
                  </AdminTd>
                  <AdminTd>
                    <StatusBadge value={tournament.status} />
                  </AdminTd>
                  <AdminTd className="text-xs text-slate-600">
                    <p>{tournament.createdBy.name}</p>
                    <p className="text-slate-400">{tournament.createdBy.email}</p>
                  </AdminTd>
                  <AdminTd className="text-xs text-slate-500">
                    <p>
                      {tournament._count.participants} participants / {tournament.maxParticipants}
                    </p>
                    <p>{tournament._count.fixtures} fixtures</p>
                  </AdminTd>
                  <AdminTd className="text-xs text-slate-500">
                    {tournament.startDate.toLocaleDateString("en", { dateStyle: "medium" })}
                  </AdminTd>
                  <AdminTd className="text-right">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <AdminDialog
                        trigger={<Button type="button" variant="secondary" className="text-xs">Flag</Button>}
                        title="Flag tournament for review"
                        description="Marks the tournament as under review without changing its progression."
                        endpoint={`/api/admin/tournaments/${tournament.id}`}
                        method="POST"
                        payload={{ action: "FLAG" }}
                        confirmLabel="Flag tournament"
                        successMessage="Tournament flagged."
                        fields={[{ name: "reason", label: "Reason", type: "textarea", required: true }]}
                      />
                      {tournament.status !== "COMPLETED" && tournament.status !== "CANCELLED" ? (
                        <AdminDialog
                          trigger={<Button type="button" variant="secondary" className="text-xs">Cancel</Button>}
                          title="Cancel tournament"
                          description="Cancels the tournament across the platform. Participants and fixtures keep their records and the reason is stored in the audit log."
                          endpoint={`/api/admin/tournaments/${tournament.id}`}
                          method="POST"
                          payload={{ action: "CANCEL" }}
                          confirmLabel="Cancel tournament"
                          destructive
                          successMessage="Tournament cancelled."
                          fields={[{ name: "reason", label: "Reason", type: "textarea", required: true }]}
                        />
                      ) : null}
                      <AdminDialog
                        trigger={<Button type="button" variant="secondary" className="text-xs">Correct</Button>}
                        title="Correct tournament details"
                        description="Corrects descriptive and scheduling fields only. Bracket progression rules are never bypassed and every correction is audited."
                        endpoint={`/api/admin/tournaments/${tournament.id}`}
                        method="POST"
                        payload={{ action: "CORRECT" }}
                        confirmLabel="Save correction"
                        successMessage="Tournament corrected."
                        fields={[
                          { name: "name", label: "Name", defaultValue: tournament.name },
                          { name: "location", label: "Location", defaultValue: tournament.location ?? "" },
                          {
                            name: "maxParticipants",
                            label: "Maximum participants",
                            type: "number",
                            defaultValue: String(tournament.maxParticipants),
                          },
                          {
                            name: "minParticipants",
                            label: "Minimum participants",
                            type: "number",
                            defaultValue: String(tournament.minParticipants),
                          },
                          {
                            name: "bestOf",
                            label: "Best of",
                            type: "select",
                            defaultValue: String(tournament.bestOf),
                            options: [
                              { value: "3", label: "Best of 3" },
                              { value: "5", label: "Best of 5" },
                              { value: "7", label: "Best of 7" },
                            ],
                          },
                          { name: "reason", label: "Administrative reason", type: "textarea", required: true },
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
