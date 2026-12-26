import { connection } from "next/server";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ChallengeActions } from "@/components/social/challenge-actions";
import { PageHeader } from "@/components/shared/page-header";
import { listChallenges } from "@/lib/services/challenges";
import { requireUser } from "@/lib/session";

export const instant = false;

export default async function ChallengesPage() {
  await connection();

  const session = await requireUser();
  const result = await listChallenges(session.user.id);

  return (
    <DashboardShell playerName={session.user.name ?? "Player"} playerImage={session.user.image ?? null}>
      <main className="p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Challenges"
          description="Accepting a challenge creates a scheduled match you can start scoring right away."
        />
        <div className="mt-6 max-w-3xl">
          <ChallengeActions incoming={result.incoming} outgoing={result.outgoing} />
        </div>
      </main>
    </DashboardShell>
  );
}
