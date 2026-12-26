import "server-only";

import { getPrismaClient } from "@/lib/prisma";
import { notifyUsers } from "@/lib/services/notifications";

function requirePrisma() {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");
  return prisma;
}

export async function publishAnnouncement(input: {
  adminId: string;
  title: string;
  body: string;
  expiresAt?: Date | null;
}) {
  const prisma = requirePrisma();

  const announcement = await prisma.announcement.create({
    data: {
      title: input.title,
      body: input.body,
      createdById: input.adminId,
      expiresAt: input.expiresAt ?? null,
    },
    select: { id: true, title: true, body: true, publishedAt: true, expiresAt: true },
  });

  const recipients = await prisma.user.findMany({
    where: { status: "ACTIVE", deletedAt: null },
    select: { id: true },
  });

  await notifyUsers(
    recipients.map((recipient) => recipient.id),
    {
      type: "ANNOUNCEMENT",
      category: "ANNOUNCEMENT",
      title: input.title,
      body: input.body,
      link: "/announcements",
      actorId: input.adminId,
      metadata: { announcementId: announcement.id },
    },
  );

  return announcement;
}

export async function listAnnouncements(options: { includeExpired?: boolean } = {}) {
  const prisma = requirePrisma();
  const now = new Date();

  const announcements = await prisma.announcement.findMany({
    where: options.includeExpired ? undefined : { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
    orderBy: { publishedAt: "desc" },
    select: {
      id: true,
      title: true,
      body: true,
      publishedAt: true,
      expiresAt: true,
      createdBy: { select: { name: true } },
    },
  });

  return announcements.map((announcement) => ({
    ...announcement,
    expired: announcement.expiresAt ? announcement.expiresAt.getTime() <= now.getTime() : false,
  }));
}
