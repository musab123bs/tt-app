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
import { listMatches } from "@/lib/services/admin/matches";

export const instant = false;

const STATUSES = ["ALL", "SCHEDULED", "IN_PROGRESS", "COMPLETED", "ABANDONED"] as const;
const REVIEW_STATES = ["ALL", "NONE", "UNDER_REVIEW", "RESOLVED"] as const;

export default async function AdminMatchesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; reviewState?: string; from?: string; to?: string; page?: string }>;
}) {
  await connection();

  const params = await searchParams;
  const page = Math.max(Number.parseInt(params.page ?? "1", 10) || 1, 1);

  let result: Awaited<ReturnType<typeof listMatches>>;
  try {
    result = await listMatches({
      search: params.q,
      status: params.status,
      reviewState: params.reviewState,
      from: params.from,
      to: params.to,
      page,
    });
  } catch (error) {
    return <AdminErrorState message={error instanceof Error ? error.message : "Unable to load matches."} />;
  }

  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q);
  if (params.status) query.set("status", params.status);
  if (params.reviewState) query.set("reviewState", params.reviewState);
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  const baseQuery = query.toString();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Match management"
        description="Review disputed matches, cancel invalid results and correct scores with a recorded reason."
      />

      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="min-w-[12rem] flex-1">
          <label htmlFor="admin-match-search" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Search player
          </label>
          <input
            id="admin-match-search"
            type="search"
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Player name"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="admin-match-status" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Status
          </label>
          <select
            id="admin-match-status"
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
          <label htmlFor="admin-match-review" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            Review state
          </label>
          <select
            id="admin-match-review"
            name="reviewState"
            defaultValue={params.reviewState ?? "ALL"}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          >
            {REVIEW_STATES.map((state) => (
              <option key={state} value={state}>
                {state.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="admin-match-from" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            From
          </label>
          <input
            id="admin-match-from"
            type="date"
            name="from"
            defaultValue={params.from ?? ""}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="admin-match-to" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
            To
          </label>
          <input
            id="admin-match-to"
            type="date"
            name="to"
            defaultValue={params.to ?? ""}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0B82FF] focus:outline-none"
          />
        </div>
        <Button type="submit" className="text-sm">
          Apply
        </Button>
      </form>

      <AdminPanel title="All matches" description={`${result.total} matching matches`}>
        {result.items.length === 0 ? (
          <AdminEmptyState
            title="No matches match these filters"
            description="Adjust the search term, status, review state or date range."
          />
        ) : (
          <AdminTable>
            <thead>
              <tr>
                <AdminTh>Players</AdminTh>
                <AdminTh>Status</AdminTh>
                <AdminTh>Review</AdminTh>
                <AdminTh>Score</AdminTh>
                <AdminTh>Scheduled</AdminTh>
                <AdminTh className="text-right">Actions</AdminTh>
              </tr>
            </thead>
            <tbody>
              {result.items.map((match) => (
                <tr key={match.id} className="border-t border-slate-100 align-top">
                  <AdminTd>
                    <p className="font-medium text-slate-900">
                      {match.player1Name}
                      {match.player3Name ? ` & ${match.player3Name}` : ""} vs {match.player2Name}
                      {match.player4Name ? ` & ${match.player4Name}` : ""}
                    </p>
                    <p className="text-xs text-slate-500">
                      {match.matchType === "DOUBLES" ? "Doubles" : "Singles"} · Best of {match.bestOf}
                      {match.tournamentName ? ` · ${match.tournamentName}` : ""}
                    </p>
                  </AdminTd>
                  <AdminTd>
                    <StatusBadge value={match.status} />
                  </AdminTd>
                  <AdminTd>
                    <StatusBadge value={match.reviewState} />
                  </AdminTd>
                  <AdminTd className="text-xs text-slate-600">
                    <p>
                      {match.player1GamesWon}–{match.player2GamesWon} games
                    </p>
                    <p>
                      {match.player1TotalPoints}–{match.player2TotalPoints} points
                    </p>
                  </AdminTd>
                  <AdminTd className="text-xs text-slate-500">
                    {match.scheduledAt.toLocaleDateString("en", { dateStyle: "medium" })}
                  </AdminTd>
                  <AdminTd className="text-right">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <AdminDialog
                        trigger={<Button type="button" variant="secondary" className="text-xs">Flag</Button>}
                        title="Mark match under review"
                        description="Flags the match for review without changing its result."
                        endpoint={`/api/admin/matches/${match.id}`}
                        method="POST"
                        payload={{ action: "FLAG" }}
                        confirmLabel="Flag match"
                        successMessage="Match flagged for review."
                        fields={[{ name: "reason", label: "Reason", type: "textarea", required: true }]}
                      />
                      {match.status !== "COMPLETED" ? (
                        <AdminDialog
                          trigger={<Button type="button" variant="secondary" className="text-xs">Cancel</Button>}
                          title="Cancel match"
                          description="The match is abandoned and any linked tournament fixture is cancelled. The original record is preserved in the audit log."
                          endpoint={`/api/admin/matches/${match.id}`}
                          method="POST"
                          payload={{ action: "CANCEL" }}
                          confirmLabel="Cancel match"
                          destructive
                          successMessage="Match cancelled."
                          fields={[{ name: "reason", label: "Reason", type: "textarea", required: true }]}
                        />
                      ) : (
                        <AdminDialog
                          trigger={<Button type="button" variant="secondary" className="text-xs">Correct result</Button>}
                          title="Correct match result"
                          description="The original result is preserved on the match and in the correction history. The corrected score must decide a winner, and player statistics are recalculated from the corrected record."
                          endpoint={`/api/admin/matches/${match.id}`}
                          method="POST"
                          payload={{ action: "CORRECT" }}
                          confirmLabel="Save correction"
                          successMessage="Result corrected."
                          fields={[
                            {
                              name: "winnerId",
                              label: "Winner",
                              type: "select",
                              required: true,
                              options: [
                                { value: match.player1Id, label: match.player1Name },
                                { value: match.player2Id, label: match.player2Name },
                                ...(match.player3Id && match.player3Name
                                  ? [{ value: match.player3Id, label: match.player3Name }]
                                  : []),
                                ...(match.player4Id && match.player4Name
                                  ? [{ value: match.player4Id, label: match.player4Name }]
                                  : []),
                              ],
                            },
                            {
                              name: "player1GamesWon",
                              label: `Team 1 (${match.player1Name}${match.player3Name ? ` & ${match.player3Name}` : ""}) games won`,
                              type: "number",
                              required: true,
                              defaultValue: String(match.player1GamesWon),
                            },
                            {
                              name: "player2GamesWon",
                              label: `Team 2 (${match.player2Name}${match.player4Name ? ` & ${match.player4Name}` : ""}) games won`,
                              type: "number",
                              required: true,
                              defaultValue: String(match.player2GamesWon),
                            },
                            {
                              name: "player1TotalPoints",
                              label: "Team 1 total points",
                              type: "number",
                              required: true,
                              defaultValue: String(match.player1TotalPoints),
                            },
                            {
                              name: "player2TotalPoints",
                              label: "Team 2 total points",
                              type: "number",
                              required: true,
                              defaultValue: String(match.player2TotalPoints),
                            },
                            { name: "reason", label: "Administrative reason", type: "textarea", required: true },
                          ]}
                        />
                      )}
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
