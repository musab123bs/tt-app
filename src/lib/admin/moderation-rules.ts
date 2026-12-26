/**
 * Pure moderation rules. Kept free of I/O so suspension and restriction
 * decisions can be unit tested without a database.
 */

export type AccountStatus = "ACTIVE" | "SUSPENDED" | "RESTRICTED" | "DELETED";

export type AccountState = {
  status: AccountStatus | string;
  suspendedUntil?: Date | null;
  suspensionReason?: string | null;
  deletedAt?: Date | null;
};

export type AccountRestriction = {
  status: "ACTIVE" | "SUSPENDED" | "RESTRICTED" | "DELETED";
  suspendedUntil: Date | null;
  suspensionReason: string | null;
  deletedAt: Date | null;
  restricted: boolean;
};

export type RestrictionCheck = {
  allowed: boolean;
  reason?: string;
};

/**
 * Loads the moderation state for a user. Expired suspensions are treated as
 * active on read so a user is never left permanently blocked by a stale row.
 */
export function evaluateRestriction(state: AccountState, now: Date = new Date()): AccountRestriction {
  const expired = state.suspendedUntil ? state.suspendedUntil.getTime() <= now.getTime() : false;

  if (state.status === "SUSPENDED" && expired) {
    return {
      status: "ACTIVE",
      suspendedUntil: null,
      suspensionReason: null,
      deletedAt: state.deletedAt ?? null,
      restricted: false,
    };
  }

  return {
    status: state.status as AccountRestriction["status"],
    suspendedUntil: state.suspendedUntil ?? null,
    suspensionReason: state.suspensionReason ?? null,
    deletedAt: state.deletedAt ?? null,
    restricted: state.status === "RESTRICTED",
  };
}

/**
 * Server-side gate used by protected write flows. Suspended and deleted
 * accounts cannot create matches, register for tournaments or edit profiles.
 */
export function checkRestriction(
  restriction: AccountRestriction | null,
  action: string,
): RestrictionCheck {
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
