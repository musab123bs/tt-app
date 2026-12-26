import "server-only";

import type { Prisma } from "@/generated/prisma";
import { getPrismaClient } from "@/lib/prisma";
import {
  defaultNotificationCategories,
  isCategoryEnabled,
  normalizeNotificationCategories,
  type NotificationCategory,
  type NotificationCategorySettings,
} from "@/lib/engagement/notification-categories";
import type { NotificationType } from "@/generated/prisma";

export type UserNotificationInput = {
  userId: string;
  type: NotificationType;
  category: NotificationCategory;
  title: string;
  body: string;
  link?: string | null;
  actorId?: string | null;
  metadata?: Record<string, unknown> | null;
};

export const NOTIFICATION_PAGE_SIZE = 20;

function requirePrisma() {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");
  return prisma;
}

export async function getNotificationPreferences(userId: string): Promise<NotificationCategorySettings> {
  const prisma = requirePrisma();
  const row = await prisma.notificationPreference.findUnique({ where: { userId } });
  return normalizeNotificationCategories(row?.categories);
}

export async function updateNotificationPreferences(
  userId: string,
  categories: unknown,
): Promise<NotificationCategorySettings> {
  const prisma = requirePrisma();
  const normalized = normalizeNotificationCategories(categories);

  await prisma.notificationPreference.upsert({
    where: { userId },
    create: { userId, categories: normalized },
    update: { categories: normalized },
  });

  return normalized;
}

/**
 * Creates a notification for a player. The notification is skipped when the
 * player muted the category, when the account is not active, or when the
 * player no longer exists.
 */
export async function notifyUser(input: UserNotificationInput) {
  const prisma = requirePrisma();

  const recipient = await prisma.user.findUnique({
    where: { id: input.userId },
    select: { id: true, status: true, deletedAt: true },
  });

  if (!recipient || recipient.deletedAt || recipient.status !== "ACTIVE") return null;

  const preferences = await getNotificationPreferences(input.userId);
  if (!isCategoryEnabled(preferences, input.category)) return null;

  return prisma.notification.create({
    data: {
      userId: input.userId,
      actorId: input.actorId ?? null,
      type: input.type,
      category: input.category,
      title: input.title,
      body: input.body,
      link: input.link ?? null,
      metadata: input.metadata ? (input.metadata as Prisma.InputJsonValue) : undefined,
    },
  });
}

/**
 * Notifies many players at once. Used for platform wide announcements. Each
 * recipient is evaluated against their own preferences.
 */
export async function notifyUsers(userIds: string[], payload: Omit<UserNotificationInput, "userId">) {
  const results = [];
  for (const userId of userIds) {
    results.push(await notifyUser({ ...payload, userId }));
  }
  return results.filter(Boolean);
}

export async function listUserNotifications(
  userId: string,
  options: { page?: number; onlyUnread?: boolean; pageSize?: number } = {},
) {
  const prisma = requirePrisma();
  const pageSize = Math.min(options.pageSize ?? NOTIFICATION_PAGE_SIZE, 50);
  const page = Math.max(options.page ?? 1, 1);

  const where = { userId, ...(options.onlyUnread ? { readAt: null } : {}) };

  const [items, total, unread] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        type: true,
        category: true,
        title: true,
        body: true,
        link: true,
        readAt: true,
        createdAt: true,
        actor: { select: { id: true, name: true, image: true } },
      },
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);

  return {
    items,
    total,
    unread,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function markNotificationRead(userId: string, notificationId: string) {
  const prisma = requirePrisma();
  const result = await prisma.notification.updateMany({
    where: { id: notificationId, userId, readAt: null },
    data: { readAt: new Date() },
  });
  return result.count > 0;
}

export async function markAllNotificationsRead(userId: string) {
  const prisma = requirePrisma();
  const result = await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
  return result.count;
}

export async function unreadNotificationCount(userId: string) {
  const prisma = requirePrisma();
  return prisma.notification.count({ where: { userId, readAt: null } });
}

export { defaultNotificationCategories };
