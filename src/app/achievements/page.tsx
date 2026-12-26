import { connection } from "next/server";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { PageHeader } from "@/components/shared/page-header";
import { listAchievements } from "@/lib/services/achievements";
import { requireUser } from "@/lib/session";

export const instant = false;

export default async function AchievementsPage() {
  await connection();

  const session = await requireUser();
  const result = await listAchievements(session.user.id);
  const unlockedCount = result.items.filter((item) => item.unlocked).length;

  return (
    <DashboardShell playerName={session.user.name ?? "Player"} playerImage={session.user.image ?? null}>
      <main className="p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Achievements"
          description="Every milestone is measured from your real match, tournament and social records."
        />

        <p className="mt-2 text-sm text-slate-500">
          {unlockedCount} of {result.items.length} unlocked
        </p>

        <ul className="mt-6 grid max-w-4xl gap-3 sm:grid-cols-2">
          {result.items.map((item) => {
            const percentage = Math.min(100, Math.round((item.progress / item.targetValue) * 100));

            return (
              <li
                key={item.code}
                className={`rounded-2xl border p-4 ${
                  item.unlocked ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{item.description}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${
                      item.unlocked ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {item.unlocked ? "Unlocked" : "Locked"}
                  </span>
                </div>

                <div className="mt-3">
                  <div className="h-1.5 w-full rounded-full bg-slate-200">
                    <div
                      className={`h-1.5 rounded-full ${item.unlocked ? "bg-emerald-500" : "bg-[#0B82FF]"}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {item.progress} / {item.targetValue}
                    {item.unlockedAt
                      ? ` · unlocked ${new Date(item.unlockedAt).toLocaleDateString()}`
                      : ""}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </main>
    </DashboardShell>
  );
}
