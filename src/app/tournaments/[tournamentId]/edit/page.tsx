import Link from "next/link";
import { notFound } from "next/navigation";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { PageHeader } from "@/components/shared/page-header";
import { TournamentEditForm } from "@/components/tournaments/tournament-edit-form";
import { getTournamentDetail } from "@/lib/services/tournaments";
import { requireUser } from "@/lib/session";

export const instant = false;

export default async function EditTournamentPage({
  params,
}: {
  params: Promise<{ tournamentId: string }>;
}) {
  const session = await requireUser();
  const { tournamentId } = await params;
  const tournament = await getTournamentDetail(tournamentId, session.user.id);

  if (!tournament) notFound();

  const canEdit = tournament.isOrganizer || session.user.role === "ADMIN";
  if (!canEdit) {
    return (
      <DashboardShell playerName={session.user.name ?? "Player"} playerImage={session.user.image ?? null}>
        <main className="p-4 sm:p-6 lg:p-8">
          <PageHeader title="Edit tournament" description="Only the organizer can change this event." />
          <p className="mt-4 text-sm text-slate-600">
            <Link href={`/tournaments/${tournamentId}`} className="font-medium text-[#0B82FF] hover:underline">
              Back to the tournament
            </Link>
          </p>
        </main>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell playerName={session.user.name ?? "Player"} playerImage={session.user.image ?? null}>
      <main className="p-4 sm:p-6 lg:p-8">
        <Link href={`/tournaments/${tournamentId}`} className="text-sm text-slate-500 hover:text-slate-900">
          ← Back to tournament
        </Link>
        <div className="mt-4">
          <PageHeader
            title={`Edit ${tournament.name}`}
            description="Update the schedule, banner and event details."
          />
        </div>
        <div className="mt-6 max-w-3xl">
          <TournamentEditForm
            tournament={{
              id: tournament.id,
              name: tournament.name,
              description: tournament.description,
              location: tournament.location,
              rules: tournament.rules,
              bannerImage: tournament.bannerImage,
              startDate: tournament.startDate,
              endDate: tournament.endDate,
              registrationDeadline: tournament.registrationDeadline,
              format: tournament.format,
              maxParticipants: tournament.maxParticipants,
              minParticipants: tournament.minParticipants,
              bestOf: tournament.bestOf,
              status: tournament.status,
            }}
          />
        </div>
      </main>
    </DashboardShell>
  );
}
