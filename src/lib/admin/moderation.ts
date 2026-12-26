import "server-only";

import {
  checkRestriction,
  evaluateRestriction,
  type AccountRestriction,
  type RestrictionCheck,
} from "@/lib/admin/moderation-rules";
import { getPrismaClient } from "@/lib/prisma";

export type { AccountRestriction, RestrictionCheck };

/**
 * Loads the moderation state for a user. Expired suspensions are treated as
 * active on read so a user is never left permanently blocked by a stale row.
 */
export async function getAccountRestriction(userId: string): Promise<AccountRestriction | null> {
  const prisma = getPrismaClient();
  if (!prisma) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { status: true, suspendedUntil: true, suspensionReason: true, deletedAt: true },
  });
  if (!user) return null;

  return evaluateRestriction(user);
}

/**
 * Server-side gate used by protected write flows. Suspended and deleted
 * accounts cannot create matches, register for tournaments or edit profiles.
 */
export async function assertNotRestricted(userId: string, action: string): Promise<RestrictionCheck> {
  const restriction = await getAccountRestriction(userId);
  return checkRestriction(restriction, action);
}
