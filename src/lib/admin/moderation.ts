import "server-only";

import { getPrismaClient } from "@/lib/prisma";

export type AccountRestriction = {
  status: "ACTIVE" | "SUSPENDED" | "RESTRICTED" | "DELETED";
  suspendedUntil: Date | null;
  suspensionReason: string | null;
  deletedAt: Date | null;
  restricted: boolean;
};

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

  const expired = user.suspendedUntil ? user.suspendedUntil.getTime() <= Date.now() : false;
  if (user.status === "SUSPENDED" && expired) {
    return { status: "ACTIVE", suspendedUntil: null, suspensionReason: null, deletedAt: user.deletedAt, restricted: false };
  }

  return {
    status: user.status,
    suspendedUntil: user.suspendedUntil,
    suspensionReason: user.suspensionReason,
    deletedAt: user.deletedAt,
    restricted: user.status === "RESTRICTED",
  };
}

export type RestrictionCheck = {
  allowed: boolean;
  reason?: string;
};

/**
 * Server-side gate used by protected write flows. Suspended and deleted
 * accounts cannot create matches, register for tournaments or edit profiles.
 */
export async function assertNotRestricted(userId: string, action: string): Promise<RestrictionCheck> {
  const restriction = await getAccountRestriction(userId);
  if (!restriction) return { allowed: false, reason: "Account not found." };
  if (restriction.deletedAt) return { allowed: false, reason: "This account has been deleted." };
  if (restriction.status === "SUSPENDED") {
    const until = restriction.suspendedUntil ? ` until ${restriction.suspendedUntil.toISOString()}` : "";
    return { allowed: false, reason: `Your account is suspended${until}. ${action} is not allowed.` };
  }
  if (restriction.status === "RESTRICTED") {
    return { allowed: false, reason: `Your account is restricted. ${action} is not allowed.` };
  }
  return { allowed: true };
}
