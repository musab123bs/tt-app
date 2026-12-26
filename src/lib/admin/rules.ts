/**
 * Pure authorization rules for the Super Admin console.
 *
 * These functions contain no I/O so they can be unit tested directly and
 * reused by both the page guards and the API guards.
 */

export const ADMIN_ROLES = ["PLAYER", "ADMIN", "COACH", "SCORER", "SUPER_ADMIN"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const ASSIGNABLE_ROLES = ADMIN_ROLES;

export type AdminUserState = {
  role: string;
  status: string;
  deletedAt?: Date | null;
};

export function isAssignableRole(value: unknown): value is AdminRole {
  return typeof value === "string" && (ADMIN_ROLES as readonly string[]).includes(value);
}

/**
 * An account may enter the admin console only when it is an undeleted, active
 * Super Admin. The role is always read from the database, never from the
 * client session payload.
 */
export function isAdminAccount(user: AdminUserState | null | undefined): boolean {
  if (!user) return false;
  if (user.deletedAt) return false;
  if (user.role !== "SUPER_ADMIN") return false;
  if (user.status !== "ACTIVE") return false;
  return true;
}

export type AdminActionGuard =
  | { allowed: true }
  | { allowed: false; status: number; message: string };

/**
 * Guards a destructive or privileged action against a target account.
 * Self-actions are always rejected and a Super Admin target is protected.
 */
export function guardAdminTargetAction(
  adminId: string,
  target: { id: string; role?: string | null; deletedAt?: Date | null; status?: string | null },
  options: {
    action: string;
    allowSuperAdminTarget?: boolean;
    allowSelf?: boolean;
    superAdminMessage?: string;
  },
): AdminActionGuard {
  if (!options.allowSelf && adminId === target.id) {
    return { allowed: false, status: 400, message: `You cannot ${options.action} your own account.` };
  }
  if (!options.allowSuperAdminTarget && target.role === "SUPER_ADMIN") {
    return {
      allowed: false,
      status: 403,
      message: options.superAdminMessage ?? "The Super Admin account cannot be modified.",
    };
  }
  if (target.deletedAt) {
    return { allowed: false, status: 400, message: "This account has been deleted." };
  }
  return { allowed: true };
}
