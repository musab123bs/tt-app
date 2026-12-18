import "server-only";

import { getPrismaClient } from "@/lib/prisma";

export type AdminNotificationType =
  | "NEW_REGISTRATION"
  | "NEW_REPORT"
  | "MATCH_DISPUTE"
  | "TOURNAMENT_REPORT"
  | "SUSPICIOUS_ACTIVITY"
  | "MODERATION_EVENT"
  | "SYSTEM_EVENT"
  | "ADMIN_NOTE";

export type CreateNotificationInput = {
  type: AdminNotificationType;
  title: string;
  body: string;
  link?: string | null;
  userId?: string | null;
};

/**
 * Creates an admin-facing notification. Notifications are broadcast to the
 * super admin audience by leaving `userId` null; targeted notifications are
 * used when a specific player must be informed (for example a suspension).
 */
export async function createNotification(input: CreateNotificationInput) {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  return prisma.notification.create({
    data: {
      type: input.type,
      title: input.title,
      body: input.body,
      link: input.link ?? null,
      userId: input.userId ?? null,
    },
  });
}

export async function listNotifications(options: { onlyUnread?: boolean; limit?: number } = {}) {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  return prisma.notification.findMany({
    where: options.onlyUnread ? { readAt: null } : undefined,
    orderBy: { createdAt: "desc" },
    take: Math.min(options.limit ?? 50, 200),
    select: { id: true, type: true, title: true, body: true, link: true, readAt: true, createdAt: true },
  });
}

export async function markNotificationRead(id: string) {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  return prisma.notification.updateMany({
    where: { id, readAt: null },
    data: { readAt: new Date() },
  });
}
