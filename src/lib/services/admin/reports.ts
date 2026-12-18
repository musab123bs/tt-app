import "server-only";

import { z } from "zod";

import { recordAudit } from "@/lib/admin/audit";
import { createNotification } from "@/lib/admin/notifications";
import { getPrismaClient } from "@/lib/prisma";
import { AdminActionError } from "@/lib/services/admin/user-actions";

export const reportCreateSchema = z.object({
  category: z.enum([
    "INCORRECT_MATCH_RESULT",
    "SUSPICIOUS_MATCH_ACTIVITY",
    "INAPPROPRIATE_PROFILE",
    "TOURNAMENT_DISPUTE",
    "OTHER",
  ]),
  targetType: z.enum(["MATCH", "PLAYER", "TOURNAMENT", "PLATFORM"]),
  targetId: z.string().trim().max(64).optional().default(""),
  description: z.string().trim().min(10, "Describe the issue in at least 10 characters.").max(2000),
});

export const reportStatusSchema = z.object({
  status: z.enum(["PENDING", "UNDER_REVIEW", "RESOLVED", "REJECTED"]),
  reason: z.string().trim().max(1000).optional().default(""),
});

export const reportNoteSchema = z.object({
  body: z.string().trim().min(1, "A note cannot be empty.").max(2000),
});

export async function createReport(reporterId: string, input: z.infer<typeof reportCreateSchema>) {
  const prisma = getPrismaClient();
  if (!prisma) throw new AdminActionError("Database unavailable.", 503);

  const targetId = input.targetId || null;
  if (input.targetType !== "PLATFORM") {
    if (!targetId) throw new AdminActionError("Select the item you want to report.", 400);
    const exists = await reportTargetExists(input.targetType, targetId);
    if (!exists) throw new AdminActionError("The reported item no longer exists.", 404);
  }

  const report = await prisma.userReport.create({
    data: {
      reporterId,
      category: input.category,
      targetType: input.targetType,
      targetId,
      description: input.description,
      status: "PENDING",
    },
    select: { id: true, status: true, createdAt: true },
  });

  await createNotification({
    type: input.category === "TOURNAMENT_DISPUTE" ? "TOURNAMENT_REPORT" : "NEW_REPORT",
    title: "New player report",
    body: input.description.slice(0, 200),
    link: "/admin/reports",
  });

  return report;
}

async function reportTargetExists(targetType: "MATCH" | "PLAYER" | "TOURNAMENT", targetId: string) {
  const prisma = getPrismaClient();
  if (!prisma) return false;

  if (targetType === "MATCH") {
    const match = await prisma.match.findUnique({ where: { id: targetId }, select: { id: true } });
    return Boolean(match);
  }
  if (targetType === "TOURNAMENT") {
    const tournament = await prisma.tournament.findUnique({ where: { id: targetId }, select: { id: true } });
    return Boolean(tournament);
  }
  const profile = await prisma.playerProfile.findUnique({ where: { id: targetId }, select: { id: true } });
  return Boolean(profile);
}

export type AdminReportQuery = {
  status?: string;
  category?: string;
  page?: number;
  pageSize?: number;
};

export async function listReports(query: AdminReportQuery) {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  const pageSize = Math.min(Math.max(query.pageSize ?? 25, 1), 100);
  const page = Math.max(query.page ?? 1, 1);
  const where = {
    ...(query.status && query.status !== "ALL" ? { status: query.status as never } : {}),
    ...(query.category && query.category !== "ALL" ? { category: query.category as never } : {}),
  };

  const [reports, total] = await Promise.all([
    prisma.userReport.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        category: true,
        targetType: true,
        targetId: true,
        description: true,
        status: true,
        resolution: true,
        resolvedAt: true,
        createdAt: true,
        updatedAt: true,
        reporter: { select: { id: true, name: true, email: true } },
        resolvedBy: { select: { id: true, name: true } },
        _count: { select: { notes: true } },
      },
    }),
    prisma.userReport.count({ where }),
  ]);

  return { items: reports, total, page, pageSize, pageCount: Math.max(Math.ceil(total / pageSize), 1) };
}

export async function getReportDetail(reportId: string) {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  const report = await prisma.userReport.findUnique({
    where: { id: reportId },
    select: {
      id: true,
      category: true,
      targetType: true,
      targetId: true,
      description: true,
      status: true,
      resolution: true,
      resolvedAt: true,
      createdAt: true,
      updatedAt: true,
      reporter: { select: { id: true, name: true, email: true, playerProfile: { select: { fullName: true } } } },
      resolvedBy: { select: { id: true, name: true } },
      notes: {
        orderBy: { createdAt: "asc" },
        select: { id: true, body: true, createdAt: true, admin: { select: { id: true, name: true } } },
      },
      statusHistory: {
        orderBy: { createdAt: "asc" },
        select: { id: true, fromStatus: true, toStatus: true, reason: true, createdAt: true, adminId: true },
      },
    },
  });

  if (!report) return null;

  const context = await loadReportContext(report.targetType, report.targetId);

  return { report, context };
}

async function loadReportContext(targetType: string, targetId: string | null) {
  if (!targetId) return null;
  const prisma = getPrismaClient();
  if (!prisma) return null;

  if (targetType === "MATCH") {
    const match = await prisma.match.findUnique({
      where: { id: targetId },
      select: {
        id: true,
        status: true,
        reviewState: true,
        scheduledAt: true,
        completedAt: true,
        player1GamesWon: true,
        player2GamesWon: true,
        player1TotalPoints: true,
        player2TotalPoints: true,
        winnerId: true,
        player1: { select: { id: true, name: true } },
        player2: { select: { id: true, name: true } },
      },
    });
    return match ? { type: "MATCH" as const, match } : null;
  }

  if (targetType === "TOURNAMENT") {
    const tournament = await prisma.tournament.findUnique({
      where: { id: targetId },
      select: {
        id: true,
        name: true,
        status: true,
        reviewState: true,
        format: true,
        startDate: true,
        createdBy: { select: { id: true, name: true } },
        _count: { select: { participants: true, fixtures: true } },
      },
    });
    return tournament ? { type: "TOURNAMENT" as const, tournament } : null;
  }

  if (targetType === "PLAYER") {
    const profile = await prisma.playerProfile.findUnique({
      where: { id: targetId },
      select: {
        id: true,
        fullName: true,
        level: true,
        bio: true,
        isPublic: true,
        user: { select: { id: true, name: true, email: true, status: true } },
      },
    });
    return profile ? { type: "PLAYER" as const, profile } : null;
  }

  return null;
}

export async function changeReportStatus(adminId: string, reportId: string, status: "PENDING" | "UNDER_REVIEW" | "RESOLVED" | "REJECTED", reason: string) {
  const prisma = getPrismaClient();
  if (!prisma) throw new AdminActionError("Database unavailable.", 503);

  const report = await prisma.userReport.findUnique({ where: { id: reportId }, select: { id: true, status: true, reporterId: true } });
  if (!report) throw new AdminActionError("Report not found.", 404);
  if (report.status === status) throw new AdminActionError("The report already has this status.", 400);
  if ((status === "RESOLVED" || status === "REJECTED") && !reason) {
    throw new AdminActionError("Record a resolution reason before closing this report.", 400);
  }

  const isClosing = status === "RESOLVED" || status === "REJECTED";

  await prisma.$transaction(async (tx) => {
    await tx.userReport.update({
      where: { id: reportId },
      data: {
        status,
        resolution: isClosing ? reason : null,
        resolvedById: isClosing ? adminId : null,
        resolvedAt: isClosing ? new Date() : null,
      },
    });
    await tx.reportStatusChange.create({
      data: { reportId, fromStatus: report.status, toStatus: status, adminId, reason: reason || null },
    });
    await recordAudit(
      {
        adminId,
        action: "REPORT_STATUS_CHANGED",
        targetType: "USER_REPORT",
        targetId: reportId,
        targetUserId: report.reporterId,
        previousValue: report.status,
        newValue: status,
        reason: reason || null,
      },
      tx,
    );
  });

  if (isClosing) {
    await createNotification({
      type: "NEW_REPORT",
      title: status === "RESOLVED" ? "Report resolved" : "Report rejected",
      body: reason,
      link: "/profile",
      userId: report.reporterId,
    });
  }

  return { ok: true };
}

export async function addReportNote(adminId: string, reportId: string, body: string) {
  const prisma = getPrismaClient();
  if (!prisma) throw new AdminActionError("Database unavailable.", 503);

  const report = await prisma.userReport.findUnique({ where: { id: reportId }, select: { id: true, reporterId: true } });
  if (!report) throw new AdminActionError("Report not found.", 404);

  await prisma.$transaction(async (tx) => {
    await tx.reportNote.create({ data: { reportId, adminId, body } });
    await recordAudit(
      {
        adminId,
        action: "REPORT_NOTED",
        targetType: "USER_REPORT",
        targetId: reportId,
        targetUserId: report.reporterId,
        reason: body,
      },
      tx,
    );
  });

  return { ok: true };
}
