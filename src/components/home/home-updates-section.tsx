import { connection } from "next/server";

import { HomeRecentUpdates } from "@/components/home/home-recent-updates";
import { getHomeUpdates } from "@/lib/services/home-updates";
import { getCurrentSession } from "@/lib/session";

export async function HomeUpdatesSection() {
  await connection();

  const session = await getCurrentSession();
  const updates = await getHomeUpdates(session?.user?.id ?? null);

  return <HomeRecentUpdates updates={updates} />;
}
