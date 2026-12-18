import "server-only";

import { recordAudit } from "@/lib/admin/audit";
import { getPrismaClient } from "@/lib/prisma";
import { AdminActionError } from "@/lib/services/admin/user-actions";

export type AdminTournamentQuery = {
  search?: string;
  status?: string;
  format?: string;
  page?: number;
  pageSize?: number;
};

export async function listTournaments(query: AdminTournamentQuery) {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  const pageSize = Math.min(Math.max(query.pageSize ?? 25, 1), 100);
  const page = Math.max(query.page ?? 1, 1);
  const search = query.search?.trim();

  const where = {
    ...(search ? { name: { contains: search, mode: "insensitive" as const } } : {}),
    ...(query.status && query.status !== "ALL" ? { status: query.status as never } : {}),
    ...(query.format && query.format !== "ALL" ? { format: query.format as never } : {}),
  };

  const [tournaments, total] = await Promise.all([
    prisma.tournament.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        name: true,
        format: true,
        status: true,
        reviewState: true,
        location: true,
        startDate: true,
        endDate: true,
        maxParticipants: true,
        minParticipants: true,
        bestOf: true,
        createdAt: true,
        createdBy: { select: { id: true, name: true, email: true } },
        _count: { select: { participants: true, fixtures: true } },
      },
    }),
    prisma.tournament.count({ where }),
  ]);

  return { items: tournaments, total, page, pageSize, pageCount: Math.max(Math.ceil(total / pageSize), 1) };
}

export async function getTournamentAdminDetail(tournamentId: string) {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  return prisma.tournament.findUnique({
    where: { id: tournamentId },
    select: {
      id: true,
      name: true,
      description: true,
      location: true,
      format: true,
      status: true,
      reviewState: true,
      adminNote: true,
      startDate: true,
      endDate: true,
      registrationDeadline: true,
      maxParticipants: true,
      minParticipants: true,
      bestOf: true,
      tieBreakOrder: true,
      rules: true,
      createdAt: true,
      createdBy: { select: { id: true, name: true, email: true } },
      winner: { select: { id: true, name: true } },
      runnerUp: { select: { id: true, name: true } },
      participants: {
        orderBy: { registeredAt: "asc" },
        select: {
          id: true,
          status: true,
          seed: true,
          registeredAt: true,
          removedReason: true,
          user: { select: { id: true, name: true, email: true, playerProfile: { select: { fullName: true, level: true } } } },
        },
      },
      rounds: {
        orderBy: { number: "asc" },
        select: {
          id: true,
          number: true,
          label: true,
          status: true,
          fixtures: {
            orderBy: { position: "asc" },
            select: {
              id: true,
              position: true,
              status: true,
              winnerId: true,
              loserId: true,
              matchId: true,
              scheduledAt: true,
              player1: { select: { id: true, name: true } },
              player2: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });
}

export async function flagTournament(adminId: string, tournamentId: string, reason: string) {
  const prisma = getPrismaClient();
  if (!prisma) throw new AdminActionError("Database unavailable.", 503);

  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    select: { id: true, status: true, reviewState: true },
  });
  if (!tournament) throw new AdminActionError("Tournament not found.", 404);
  if (tournament.status === "COMPLETED") throw new AdminActionError("A completed tournament cannot be flagged.", 400);
  if (tournament.reviewState === "UNDER_REVIEW") throw new AdminActionError("This tournament is already under review.", 400);

  await prisma.$transaction(async (tx) => {
    await tx.tournament.update({
      where: { id: tournamentId },
      data: { reviewState: "UNDER_REVIEW", adminNote: reason },
    });
    await recordAudit(
      {
        adminId,
        action: "TOURNAMENT_FLAGGED",
        targetType: "TOURNAMENT",
        targetId: tournamentId,
        previousValue: tournament.reviewState,
        newValue: "UNDER_REVIEW",
        reason,
      },
      tx,
    );
  });

  return { ok: true };
}

export async function cancelTournament(adminId: string, tournamentId: string, reason: string) {
  const prisma = getPrismaClient();
  if (!prisma) throw new AdminActionError("Database unavailable.", 503);

  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    select: { id: true, status: true, reviewState: true },
  });
  if (!tournament) throw new AdminActionError("Tournament not found.", 404);
  if (tournament.status === "CANCELLED") throw new AdminActionError("This tournament is already cancelled.", 400);
  if (tournament.status === "COMPLETED") throw new AdminActionError("A completed tournament cannot be cancelled.", 400);

  await prisma.$transaction(async (tx) => {
    await tx.tournament.update({
      where: { id: tournamentId },
      data: { status: "CANCELLED", reviewState: "RESOLVED", adminNote: reason },
    });
    await recordAudit(
      {
        adminId,
        action: "TOURNAMENT_CANCELLED",
        targetType: "TOURNAMENT",
        targetId: tournamentId,
        previousValue: tournament.status,
        newValue: "CANCELLED",
        reason,
      },
      tx,
    );
  });

  return { ok: true };
}

export type TournamentCorrectionInput = {
  name?: string;
  location?: string | null;
  startDate?: Date;
  endDate?: Date;
  registrationDeadline?: Date;
  maxParticipants?: number;
  minParticipants?: number;
  bestOf?: number;
  reason: string;
};

/**
 * Applies an administrative correction to tournament metadata. Progression
 * rules are untouched: only descriptive and scheduling fields can change.
 */
export async function correctTournament(adminId: string, tournamentId: string, input: TournamentCorrectionInput) {
  const prisma = getPrismaClient();
  if (!prisma) throw new AdminActionError("Database unavailable.", 503);

  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    select: { id: true, status: true, name: true, location: true, startDate: true, endDate: true, registrationDeadline: true, maxParticipants: true, minParticipants: true, bestOf: true },
  });
  if (!tournament) throw new AdminActionError("Tournament not found.", 404);
  if (tournament.status === "COMPLETED") throw new AdminActionError("A completed tournament cannot be corrected.", 400);

  const data: Record<string, unknown> = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.location !== undefined) data.location = input.location;
  if (input.startDate !== undefined) data.startDate = input.startDate;
  if (input.endDate !== undefined) data.endDate = input.endDate;
  if (input.registrationDeadline !== undefined) data.registrationDeadline = input.registrationDeadline;
  if (input.maxParticipants !== undefined) data.maxParticipants = input.maxParticipants;
  if (input.minParticipants !== undefined) data.minParticipants = input.minParticipants;
  if (input.bestOf !== undefined) data.bestOf = input.bestOf;

  const startDate = (input.startDate ?? tournament.startDate).getTime();
  const endDate = (input.endDate ?? tournament.endDate).getTime();
  if (endDate <= startDate) throw new AdminActionError("The tournament end date must be after the start date.", 400);
  const deadline = (input.registrationDeadline ?? tournament.registrationDeadline).getTime();
  if (deadline > startDate) throw new AdminActionError("The registration deadline must not be after the start date.", 400);

  const minParticipants = input.minParticipants ?? tournament.minParticipants;
  const maxParticipants = input.maxParticipants ?? tournament.maxParticipants;
  if (minParticipants > maxParticipants) throw new AdminActionError("The minimum participants cannot exceed the maximum.", 400);

  const previousValue = JSON.stringify({
    name: tournament.name,
    location: tournament.location,
    startDate: tournament.startDate.toISOString(),
    endDate: tournament.endDate.toISOString(),
    registrationDeadline: tournament.registrationDeadline.toISOString(),
    maxParticipants: tournament.maxParticipants,
    minParticipants: tournament.minParticipants,
    bestOf: tournament.bestOf,
  });

  await prisma.$transaction(async (tx) => {
    await tx.tournament.update({
      where: { id: tournamentId },
      data: { ...data, reviewState: "RESOLVED", adminNote: input.reason },
    });
    await recordAudit(
      {
        adminId,
        action: "TOURNAMENT_CORRECTED",
        targetType: "TOURNAMENT",
        targetId: tournamentId,
        previousValue,
        newValue: JSON.stringify(data),
        reason: input.reason,
      },
      tx,
    );
  });

  return { ok: true };
}
