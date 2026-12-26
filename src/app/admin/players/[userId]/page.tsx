import { connection } from "next/server";

import { notFound } from "next/navigation";

import { AdminDialog } from "@/components/admin/admin-dialog";
import {
  AdminErrorState,
  AdminPageHeader,
  AdminPanel,
  AdminStatCard,
  AdminTable,
  AdminTd,
  AdminTh,
  StatusBadge,
} from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { getPlayerAdminDetail } from "@/lib/services/admin/players";

export const instant = false;

export default async function AdminPlayerDetailPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  await connection();

  const { userId } = await params;

  let detail: Awaited<ReturnType<typeof getPlayerAdminDetail>>;
  try {
    detail = await getPlayerAdminDetail(userId);
  } catch (error) {
    return <AdminErrorState message={error instanceof Error ? error.message : "Unable to load this player."} />;
  }
  if (!detail) notFound();

  const { profile, matchesWon, matchesLost, matchesPlayed, recentMatches } = detail;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={profile.fullName}
        description={`${profile.user.name} · ${profile.user.email}`}
        action={
          <AdminDialog
            trigger={<Button type="button" className="text-sm">Correct profile</Button>}
            title="Correct player profile"
            description="Corrections apply to the profile only. Historical match results and tournament standings are never modified, and every correction is written to the audit log."
            endpoint={`/api/admin/players/${userId}`}
            confirmLabel="Save correction"
            successMessage="Profile corrected."
            fields={[
              { name: "fullName", label: "Full name", defaultValue: profile.fullName },
              { name: "bio", label: "Bio", type: "textarea", defaultValue: profile.bio ?? "" },
              { name: "country", label: "Country", defaultValue: profile.country ?? "" },
              { name: "city", label: "City", defaultValue: profile.city ?? "" },
              { name: "clubName", label: "Club", defaultValue: profile.clubName ?? "" },
              {
                name: "level",
                label: "Level",
                type: "select",
                defaultValue: profile.level,
                options: [
                  { value: "BEGINNER", label: "Beginner" },
                  { value: "INTERMEDIATE", label: "Intermediate" },
                  { value: "ADVANCED", label: "Advanced" },
                  { value: "PROFESSIONAL", label: "Professional" },
                ],
              },
              {
                name: "playingHand",
                label: "Playing hand",
                type: "select",
                defaultValue: profile.playingHand ?? "",
                options: [
                  { value: "", label: "Unspecified" },
                  { value: "RIGHT_HANDED", label: "Right handed" },
                  { value: "LEFT_HANDED", label: "Left handed" },
                ],
              },
              {
                name: "playingStyle",
                label: "Playing style",
                type: "select",
                defaultValue: profile.playingStyle ?? "",
                options: [
                  { value: "", label: "Unspecified" },
                  { value: "OFFENSIVE", label: "Offensive" },
                  { value: "DEFENSIVE", label: "Defensive" },
                  { value: "ALL_ROUND", label: "All round" },
                ],
              },
              { name: "reason", label: "Reason for correction", type: "textarea", required: true },
            ]}
          />
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCard label="Completed matches" value={matchesPlayed} />
        <AdminStatCard label="Wins" value={matchesWon} accent="emerald" />
        <AdminStatCard label="Losses" value={matchesLost} accent="rose" />
        <AdminStatCard
          label="Win rate"
          value={matchesPlayed ? `${Math.round((matchesWon / matchesPlayed) * 100)}%` : "0%"}
          accent="blue"
        />
      </div>

      <AdminPanel title="Profile" description="Current profile values.">
        <AdminTable>
          <tbody>
            <tr>
              <AdminTh>Field</AdminTh>
              <AdminTh>Value</AdminTh>
            </tr>
            <tr className="border-t border-slate-100">
              <AdminTd className="text-xs text-slate-500">Full name</AdminTd>
              <AdminTd>{profile.fullName}</AdminTd>
            </tr>
            <tr className="border-t border-slate-100">
              <AdminTd className="text-xs text-slate-500">Level</AdminTd>
              <AdminTd>
                <StatusBadge value={profile.level} />
              </AdminTd>
            </tr>
            <tr className="border-t border-slate-100">
              <AdminTd className="text-xs text-slate-500">Bio</AdminTd>
              <AdminTd className="text-slate-600">{profile.bio ?? "—"}</AdminTd>
            </tr>
            <tr className="border-t border-slate-100">
              <AdminTd className="text-xs text-slate-500">Location</AdminTd>
              <AdminTd className="text-slate-600">
                {[profile.city, profile.country].filter(Boolean).join(", ") || "—"}
              </AdminTd>
            </tr>
            <tr className="border-t border-slate-100">
              <AdminTd className="text-xs text-slate-500">Club</AdminTd>
              <AdminTd className="text-slate-600">{profile.clubName ?? "—"}</AdminTd>
            </tr>
            <tr className="border-t border-slate-100">
              <AdminTd className="text-xs text-slate-500">Profile visibility</AdminTd>
              <AdminTd className="text-slate-600">{profile.isPublic ? "Public" : "Private"}</AdminTd>
            </tr>
          </tbody>
        </AdminTable>
      </AdminPanel>

      <AdminPanel title="Match history" description="Completed matches for this player.">
        {recentMatches.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">No completed matches recorded.</p>
        ) : (
          <AdminTable>
            <thead>
              <tr>
                <AdminTh>Date</AdminTh>
                <AdminTh>Opponent</AdminTh>
                <AdminTh>Result</AdminTh>
                <AdminTh>Games</AdminTh>
              </tr>
            </thead>
            <tbody>
              {recentMatches.map((match) => (
                <tr key={match.id} className="border-t border-slate-100">
                  <AdminTd className="text-xs text-slate-500">
                    {match.completedAt?.toLocaleDateString("en", { dateStyle: "medium" }) ?? "—"}
                  </AdminTd>
                  <AdminTd className="font-medium text-slate-900">{match.opponentName}</AdminTd>
                  <AdminTd>
                    <StatusBadge value={match.outcome === "WON" ? "WON" : "LOST"} />
                  </AdminTd>
                  <AdminTd className="text-xs text-slate-600">
                    {match.playerGamesWon}–{match.opponentGamesWon}
                  </AdminTd>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </AdminPanel>

      <AdminPanel title="Tournament participation" description="Tournaments this player has entered.">
        {profile.user.tournamentRegistrations.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">No tournament registrations.</p>
        ) : (
          <AdminTable>
            <thead>
              <tr>
                <AdminTh>Tournament</AdminTh>
                <AdminTh>Status</AdminTh>
                <AdminTh>Registered</AdminTh>
              </tr>
            </thead>
            <tbody>
              {profile.user.tournamentRegistrations.map((registration) => (
                <tr key={registration.id} className="border-t border-slate-100">
                  <AdminTd className="font-medium text-slate-900">{registration.tournament.name}</AdminTd>
                  <AdminTd>
                    <StatusBadge value={registration.status} />
                  </AdminTd>
                  <AdminTd className="text-xs text-slate-500">
                    {registration.registeredAt.toLocaleDateString("en", { dateStyle: "medium" })}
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
