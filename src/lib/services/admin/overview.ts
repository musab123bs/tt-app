import "server-only";

import { getPrismaClient } from "@/lib/prisma";

export type AdminOverview = {
  users: {
    total: number;
    active: number;
    suspended: number;
    restricted: number;
    deleted: number;
    newThisWeek: number;
    newThisMonth: number;
    withCompletedProfile: number;
  };
  matches: {
    total: number;
    completed: number;
    ongoing: number;
    scheduled: number;
    abandoned: number;
    underReview: number;
    thisWeek: number;
    thisMonth: number;
  };
  tournaments: {
    total: number;
    upcoming: number;
    ongoing: number;
    completed: number;
    cancelled: number;
    underReview: number;
  };
  reports: {
    total: number;
    pending: number;
    underReview: number;
    resolved: number;
    rejected: number;
  };
  activity: {
    recentUsers: {
      id: string;
      name: string;
      email: string;
      role: string;
      createdAt: Date;
    }[];
    recentMatches: {
      id: string;
      player1Name: string;
      player2Name: string;
      status: string;
      scheduledAt: Date;
      completedAt: Date | null;
    }[];
    recentTournaments: {
      id: string;
      name: string;
      status: string;
      startDate: Date;
      createdAt: Date;
    }[];
    recentAudit: {
      id: string;
      action: string;
      targetType: string;
      reason: string | null;
      createdAt: Date;
      adminName: string;
    }[];
  };
};

const day = 24 * 60 * 60 * 1000;

export async function getAdminOverview(): Promise<AdminOverview> {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  const now = new Date();
  const weekStart = new Date(now.getTime() - 7 * day);
  const monthStart = new Date(now.getTime() - 30 * day);

  const [
    totalUsers,
    activeUsers,
    suspendedUsers,
    restrictedUsers,
    deletedUsers,
    newThisWeek,
    newThisMonth,
    profiles,
    totalMatches,
    completedMatches,
    ongoingMatches,
    scheduledMatches,
    abandonedMatches,
    matchesThisWeek,
    matchesThisMonth,
    matchesUnderReview,
    totalTournaments,
    upcomingTournaments,
    ongoingTournaments,
    completedTournaments,
    cancelledTournaments,
    tournamentsUnderReview,
    totalReports,
    pendingReports,
    reviewReports,
    resolvedReports,
    rejectedReports,
    recentUsers,
    recentMatches,
    recentTournaments,
    recentAudit,
  ] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.user.count({ where: { status: "ACTIVE", deletedAt: null } }),
    prisma.user.count({ where: { status: "SUSPENDED", deletedAt: null } }),
    prisma.user.count({ where: { status: "RESTRICTED", deletedAt: null } }),
    prisma.user.count({ where: { deletedAt: { not: null } } }),
    prisma.user.count({ where: { createdAt: { gte: weekStart } } }),
    prisma.user.count({ where: { createdAt: { gte: monthStart } } }),
    prisma.playerProfile.count({
      where: {
        AND: [
          { fullName: { not: "" } },
          { OR: [{ country: { not: null } }, { clubName: { not: null } }, { level: { not: "BEGINNER" } }] },
        ],
      },
    }),
    prisma.match.count(),
    prisma.match.count({ where: { status: "COMPLETED" } }),
    prisma.match.count({ where: { status: "IN_PROGRESS" } }),
    prisma.match.count({ where: { status: "SCHEDULED" } }),
    prisma.match.count({ where: { status: "ABANDONED" } }),
    prisma.match.count({ where: { scheduledAt: { gte: weekStart } } }),
    prisma.match.count({ where: { scheduledAt: { gte: monthStart } } }),
    prisma.match.count({ where: { reviewState: "UNDER_REVIEW" } }),
    prisma.tournament.count(),
    prisma.tournament.count({ where: { status: { in: ["DRAFT", "OPEN_REGISTRATION", "REGISTRATION_CLOSED"] } } }),
    prisma.tournament.count({ where: { status: "IN_PROGRESS" } }),
    prisma.tournament.count({ where: { status: "COMPLETED" } }),
    prisma.tournament.count({ where: { status: "CANCELLED" } }),
    prisma.tournament.count({ where: { reviewState: "UNDER_REVIEW" } }),
    prisma.userReport.count(),
    prisma.userReport.count({ where: { status: "PENDING" } }),
    prisma.userReport.count({ where: { status: "UNDER_REVIEW" } }),
    prisma.userReport.count({ where: { status: "RESOLVED" } }),
    prisma.userReport.count({ where: { status: "REJECTED" } }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    }),
    prisma.match.findMany({
      orderBy: { scheduledAt: "desc" },
      take: 8,
      select: {
        id: true,
        status: true,
        scheduledAt: true,
        completedAt: true,
        player1: { select: { name: true } },
        player2: { select: { name: true } },
      },
    }),
    prisma.tournament.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, name: true, status: true, startDate: true, createdAt: true },
    }),
    prisma.adminAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        action: true,
        targetType: true,
        reason: true,
        createdAt: true,
        admin: { select: { name: true } },
      },
    }),
  ]);

  return {
    users: {
      total: totalUsers,
      active: activeUsers,
      suspended: suspendedUsers,
      restricted: restrictedUsers,
      deleted: deletedUsers,
      newThisWeek,
      newThisMonth,
      withCompletedProfile: profiles,
    },
    matches: {
      total: totalMatches,
      completed: completedMatches,
      ongoing: ongoingMatches,
      scheduled: scheduledMatches,
      abandoned: abandonedMatches,
      underReview: matchesUnderReview,
      thisWeek: matchesThisWeek,
      thisMonth: matchesThisMonth,
    },
    tournaments: {
      total: totalTournaments,
      upcoming: upcomingTournaments,
      ongoing: ongoingTournaments,
      completed: completedTournaments,
      cancelled: cancelledTournaments,
      underReview: tournamentsUnderReview,
    },
    reports: {
      total: totalReports,
      pending: pendingReports,
      underReview: reviewReports,
      resolved: resolvedReports,
      rejected: rejectedReports,
    },
    activity: {
      recentUsers,
      recentMatches: recentMatches.map((match) => ({
        id: match.id,
        player1Name: match.player1.name,
        player2Name: match.player2.name,
        status: match.status,
        scheduledAt: match.scheduledAt,
        completedAt: match.completedAt,
      })),
      recentTournaments,
      recentAudit: recentAudit.map((entry) => ({
        id: entry.id,
        action: entry.action,
        targetType: entry.targetType,
        reason: entry.reason,
        createdAt: entry.createdAt,
        adminName: entry.admin.name,
      })),
    },
  };
}
