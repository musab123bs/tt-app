import "server-only";

import { getPrismaClient } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/session";

const ACTIVITY_WINDOW_MS = 5 * 60 * 1000;

/**
 * Records when a user was last active. The write is throttled so read-heavy
 * pages do not issue an update on every request.
 */
export async function touchLastActive(userId: string) {
  const prisma = getPrismaClient();
  if (!prisma) return;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { lastActiveAt: true },
  });
  if (!user) return;

  const now = Date.now();
  if (user.lastActiveAt && now - user.lastActiveAt.getTime() < ACTIVITY_WINDOW_MS) return;

  await prisma.user.updateMany({
    where: { id: userId },
    data: { lastActiveAt: new Date(now) },
  });
}

export async function touchCurrentSessionActivity() {
  const session = await getCurrentSession();
  if (!session) return;
  await touchLastActive(session.user.id);
}
