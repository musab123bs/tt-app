import "server-only";

import type { Prisma } from "@/generated/prisma";

import { getPrismaClient } from "@/lib/prisma";

export type AuditAction =
  | "USER_ROLE_CHANGED"
  | "USER_SUSPENDED"
  | "USER_REACTIVATED"
  | "USER_RESTRICTED"
  | "USER_DELETED"
  | "PLAYER_PROFILE_CORRECTED"
  | "MATCH_FLAGGED"
  | "MATCH_CANCELLED"
  | "MATCH_RESULT_CORRECTED"
  | "TOURNAMENT_FLAGGED"
  | "TOURNAMENT_CANCELLED"
  | "TOURNAMENT_CORRECTED"
  | "REPORT_STATUS_CHANGED"
  | "REPORT_NOTED"
  | "PLATFORM_SETTINGS_UPDATED"
  | "ADMIN_NOTIFICATION_SENT"
  | "ANNOUNCEMENT_PUBLISHED";

export type AuditInput = {
  adminId: string;
  action: AuditAction;
  targetType: string;
  targetId?: string | null;
  targetUserId?: string | null;
  previousValue?: string | null;
  newValue?: string | null;
  reason?: string | null;
  metadata?: Prisma.InputJsonValue;
};

type AuditClient = Prisma.TransactionClient | ReturnType<typeof getPrismaClient>;

/**
 * Writes an immutable audit record. Audit rows are never exposed through
 * update or delete endpoints, and never contain credentials or tokens.
 */
export async function recordAudit(input: AuditInput, client?: AuditClient) {
  const prisma = client ?? getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  return prisma.adminAuditLog.create({
    data: {
      adminId: input.adminId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId ?? null,
      targetUserId: input.targetUserId ?? null,
      previousValue: input.previousValue ?? null,
      newValue: input.newValue ?? null,
      reason: input.reason ?? null,
      metadata: input.metadata,
    },
  });
}

export type AuditLogQuery = {
  action?: AuditAction | "ALL";
  targetType?: string;
  page?: number;
  pageSize?: number;
};

export async function listAuditLogs(query: AuditLogQuery) {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  const pageSize = Math.min(Math.max(query.pageSize ?? 50, 1), 200);
  const page = Math.max(query.page ?? 1, 1);
  const where = {
    ...(query.action && query.action !== "ALL" ? { action: query.action } : {}),
    ...(query.targetType && query.targetType !== "ALL" ? { targetType: query.targetType } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.adminAuditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        action: true,
        targetType: true,
        targetId: true,
        previousValue: true,
        newValue: true,
        reason: true,
        createdAt: true,
        admin: { select: { id: true, name: true, email: true } },
        targetUser: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.adminAuditLog.count({ where }),
  ]);

  return { items, total, page, pageSize, pageCount: Math.max(Math.ceil(total / pageSize), 1) };
}
