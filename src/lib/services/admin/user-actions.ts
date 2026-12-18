import "server-only";

import { recordAudit } from "@/lib/admin/audit";
import { createNotification } from "@/lib/admin/notifications";
import { getPrismaClient } from "@/lib/prisma";

export class AdminActionError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "AdminActionError";
  }
}

const ASSIGNABLE_ROLES = ["PLAYER", "ADMIN", "COACH", "SCORER", "SUPER_ADMIN"] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export function isAssignableRole(value: unknown): value is AssignableRole {
  return typeof value === "string" && (ASSIGNABLE_ROLES as readonly string[]).includes(value);
}

/** Guards against an admin removing their own critical access. */
function assertNotSelf(adminId: string, targetUserId: string, action: string) {
  if (adminId === targetUserId) {
    throw new AdminActionError(`You cannot ${action} your own account.`, 400);
  }
}

export async function changeUserRole(adminId: string, targetUserId: string, role: AssignableRole, reason: string) {
  if (!isAssignableRole(role)) throw new AdminActionError("That role cannot be assigned.", 400);

  const prisma = getPrismaClient();
  if (!prisma) throw new AdminActionError("Database unavailable.", 503);

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, role: true, deletedAt: true },
  });
  if (!target) throw new AdminActionError("User not found.", 404);
  if (target.deletedAt) throw new AdminActionError("This account has been deleted.", 400);
  if (target.role === "SUPER_ADMIN") throw new AdminActionError("The Super Admin role cannot be changed.", 403);
  if (target.role === role) throw new AdminActionError("That user already has this role.", 400);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: targetUserId }, data: { role } });
    await recordAudit(
      {
        adminId,
        action: "USER_ROLE_CHANGED",
        targetType: "USER",
        targetId: targetUserId,
        targetUserId,
        previousValue: target.role,
        newValue: role,
        reason,
      },
      tx,
    );
  });

  return { ok: true };
}

export async function suspendUser(
  adminId: string,
  targetUserId: string,
  options: { reason: string; until?: Date | null; restrictOnly?: boolean },
) {
  assertNotSelf(adminId, targetUserId, "suspend");

  const prisma = getPrismaClient();
  if (!prisma) throw new AdminActionError("Database unavailable.", 503);

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, role: true, status: true, deletedAt: true },
  });
  if (!target) throw new AdminActionError("User not found.", 404);
  if (target.deletedAt) throw new AdminActionError("This account has been deleted.", 400);
  if (target.role === "SUPER_ADMIN") throw new AdminActionError("The Super Admin account cannot be suspended.", 403);
  if (target.status === "SUSPENDED" || target.status === "RESTRICTED") {
    throw new AdminActionError("This account is already moderated.", 400);
  }

  const nextStatus = options.restrictOnly ? "RESTRICTED" : "SUSPENDED";

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: targetUserId },
      data: {
        status: nextStatus,
        suspendedUntil: options.restrictOnly ? null : options.until ?? null,
        suspensionReason: options.reason,
      },
    });
    await tx.moderationAction.create({
      data: {
        adminId,
        userId: targetUserId,
        type: options.restrictOnly ? "RESTRICTION" : "SUSPENSION",
        reason: options.reason,
        startsAt: new Date(),
        endsAt: options.restrictOnly ? null : options.until ?? null,
      },
    });
    await recordAudit(
      {
        adminId,
        action: options.restrictOnly ? "USER_RESTRICTED" : "USER_SUSPENDED",
        targetType: "USER",
        targetId: targetUserId,
        targetUserId,
        previousValue: target.status,
        newValue: nextStatus,
        reason: options.reason,
        metadata: options.until ? { suspendedUntil: options.until.toISOString() } : undefined,
      },
      tx,
    );
  });

  await createNotification({
    type: "MODERATION_EVENT",
    title: options.restrictOnly ? "Account restricted" : "Account suspended",
    body: options.reason,
    link: "/profile",
    userId: targetUserId,
  });

  return { ok: true };
}

export async function reactivateUser(adminId: string, targetUserId: string, reason: string) {
  const prisma = getPrismaClient();
  if (!prisma) throw new AdminActionError("Database unavailable.", 503);

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, role: true, status: true, deletedAt: true },
  });
  if (!target) throw new AdminActionError("User not found.", 404);
  if (target.deletedAt) throw new AdminActionError("This account has been deleted.", 400);
  if (target.status === "ACTIVE") throw new AdminActionError("This account is already active.", 400);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: targetUserId },
      data: { status: "ACTIVE", suspendedUntil: null, suspensionReason: null },
    });
    await tx.moderationAction.updateMany({
      where: { userId: targetUserId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await tx.moderationAction.create({
      data: {
        adminId,
        userId: targetUserId,
        type: "REACTIVATION",
        reason,
        startsAt: new Date(),
      },
    });
    await recordAudit(
      {
        adminId,
        action: "USER_REACTIVATED",
        targetType: "USER",
        targetId: targetUserId,
        targetUserId,
        previousValue: target.status,
        newValue: "ACTIVE",
        reason,
      },
      tx,
    );
  });

  await createNotification({
    type: "MODERATION_EVENT",
    title: "Account reactivated",
    body: "Your account is active again. You can resume normal activity.",
    link: "/dashboard",
    userId: targetUserId,
  });

  return { ok: true };
}

/**
 * Soft deletes an account so historical match and tournament records keep
 * their referential integrity and statistics remain intact.
 */
export async function deleteUser(adminId: string, targetUserId: string, reason: string) {
  assertNotSelf(adminId, targetUserId, "delete");

  const prisma = getPrismaClient();
  if (!prisma) throw new AdminActionError("Database unavailable.", 503);

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, role: true, status: true, deletedAt: true },
  });
  if (!target) throw new AdminActionError("User not found.", 404);
  if (target.deletedAt) throw new AdminActionError("This account has already been deleted.", 400);
  if (target.role === "SUPER_ADMIN") throw new AdminActionError("The Super Admin account cannot be deleted.", 403);

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: targetUserId },
      data: { status: "DELETED", deletedAt: now },
    });
    await tx.session.deleteMany({ where: { userId: targetUserId } });
    await tx.moderationAction.create({
      data: { adminId, userId: targetUserId, type: "DELETION", reason, startsAt: now },
    });
    await recordAudit(
      {
        adminId,
        action: "USER_DELETED",
        targetType: "USER",
        targetId: targetUserId,
        targetUserId,
        previousValue: target.status,
        newValue: "DELETED",
        reason,
      },
      tx,
    );
  });

  return { ok: true };
}
