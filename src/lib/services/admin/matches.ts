import "server-only";

import { recordAudit } from "@/lib/admin/audit";
import { getPrismaClient } from "@/lib/prisma";
import { getGamesToWin, getMatchWinner } from "@/lib/matches/scoring";
import { AdminActionError } from "@/lib/services/admin/user-actions";

export type AdminMatchRow = {
  id: string;
  status: string;
  reviewState: string;
  bestOf: number;
  scheduledAt: Date;
  completedAt: Date | null;
  winnerId: string | null;
  loserId: string | null;
  player1GamesWon: number;
  player2GamesWon: number;
  player1TotalPoints: number;
  player2TotalPoints: number;
  player1Name: string;
  player2Name: string;
  player1Id: string;
  player2Id: string;
  location: string | null;
  tournamentName: string | null;
};

export type AdminMatchQuery = {
  search?: string;
  status?: string;
  reviewState?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
};

export async function listMatches(query: AdminMatchQuery) {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  const pageSize = Math.min(Math.max(query.pageSize ?? 25, 1), 100);
  const page = Math.max(query.page ?? 1, 1);
  const search = query.search?.trim();
  const from = query.from ? new Date(query.from) : null;
  const to = query.to ? new Date(query.to) : null;

  const where = {
    ...(search
      ? {
          OR: [
            { player1: { name: { contains: search, mode: "insensitive" as const } } },
            { player2: { name: { contains: search, mode: "insensitive" as const } } },
            { player1: { playerProfile: { fullName: { contains: search, mode: "insensitive" as const } } } },
            { player2: { playerProfile: { fullName: { contains: search, mode: "insensitive" as const } } } },
          ],
        }
      : {}),
    ...(query.status && query.status !== "ALL" ? { status: query.status as never } : {}),
    ...(query.reviewState && query.reviewState !== "ALL" ? { reviewState: query.reviewState as never } : {}),
    ...(from || to
      ? { scheduledAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } }
      : {}),
  };

  const [matches, total] = await Promise.all([
    prisma.match.findMany({
      where,
      orderBy: { scheduledAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        status: true,
        reviewState: true,
        bestOf: true,
        scheduledAt: true,
        completedAt: true,
        winnerId: true,
        loserId: true,
        player1GamesWon: true,
        player2GamesWon: true,
        player1TotalPoints: true,
        player2TotalPoints: true,
        location: true,
        player1: { select: { id: true, name: true } },
        player2: { select: { id: true, name: true } },
        tournamentFixture: { select: { tournament: { select: { name: true } } } },
      },
    }),
    prisma.match.count({ where }),
  ]);

  const items: AdminMatchRow[] = matches.map((match) => ({
    id: match.id,
    status: match.status,
    reviewState: match.reviewState,
    bestOf: match.bestOf,
    scheduledAt: match.scheduledAt,
    completedAt: match.completedAt,
    winnerId: match.winnerId,
    loserId: match.loserId,
    player1GamesWon: match.player1GamesWon,
    player2GamesWon: match.player2GamesWon,
    player1TotalPoints: match.player1TotalPoints,
    player2TotalPoints: match.player2TotalPoints,
    player1Id: match.player1.id,
    player2Id: match.player2.id,
    player1Name: match.player1.name,
    player2Name: match.player2.name,
    location: match.location,
    tournamentName: match.tournamentFixture?.tournament.name ?? null,
  }));

  return { items, total, page, pageSize, pageCount: Math.max(Math.ceil(total / pageSize), 1) };
}

export async function getMatchDetail(matchId: string) {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  return prisma.match.findUnique({
    where: { id: matchId },
    select: {
      id: true,
      status: true,
      reviewState: true,
      adminNote: true,
      bestOf: true,
      matchType: true,
      scheduledAt: true,
      completedAt: true,
      abandonedAt: true,
      startedAt: true,
      location: true,
      notes: true,
      winnerId: true,
      loserId: true,
      player1GamesWon: true,
      player2GamesWon: true,
      player1TotalPoints: true,
      player2TotalPoints: true,
      player1: { select: { id: true, name: true, email: true, playerProfile: { select: { fullName: true } } } },
      player2: { select: { id: true, name: true, email: true, playerProfile: { select: { fullName: true } } } },
      games: {
        orderBy: { number: "asc" },
        select: {
          id: true,
          number: true,
          player1Score: true,
          player2Score: true,
          status: true,
          winnerId: true,
          completedAt: true,
        },
      },
      corrections: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          reason: true,
          previousResult: true,
          newResult: true,
          createdAt: true,
          admin: { select: { id: true, name: true } },
        },
      },
      tournamentFixture: {
        select: {
          id: true,
          status: true,
          winnerId: true,
          loserId: true,
          round: { select: { label: true, number: true } },
          tournament: { select: { id: true, name: true, format: true, status: true } },
        },
      },
    },
  });
}

export async function flagMatch(adminId: string, matchId: string, reason: string) {
  const prisma = getPrismaClient();
  if (!prisma) throw new AdminActionError("Database unavailable.", 503);

  const match = await prisma.match.findUnique({ where: { id: matchId }, select: { id: true, reviewState: true, status: true } });
  if (!match) throw new AdminActionError("Match not found.", 404);
  if (match.reviewState === "UNDER_REVIEW") throw new AdminActionError("This match is already under review.", 400);

  await prisma.$transaction(async (tx) => {
    await tx.match.update({
      where: { id: matchId },
      data: { reviewState: "UNDER_REVIEW", adminNote: reason },
    });
    await recordAudit(
      {
        adminId,
        action: "MATCH_FLAGGED",
        targetType: "MATCH",
        targetId: matchId,
        previousValue: match.reviewState,
        newValue: "UNDER_REVIEW",
        reason,
      },
      tx,
    );
  });

  return { ok: true };
}

export async function cancelMatch(adminId: string, matchId: string, reason: string) {
  const prisma = getPrismaClient();
  if (!prisma) throw new AdminActionError("Database unavailable.", 503);

  const match = await prisma.match.findUnique({
    where: { id: matchId },
    select: { id: true, status: true, reviewState: true, player1Id: true, player2Id: true },
  });
  if (!match) throw new AdminActionError("Match not found.", 404);
  if (match.status === "COMPLETED") throw new AdminActionError("A completed match cannot be cancelled.", 400);
  if (match.status === "ABANDONED") throw new AdminActionError("This match is already abandoned.", 400);

  await prisma.$transaction(async (tx) => {
    await tx.match.update({
      where: { id: matchId },
      data: { status: "ABANDONED", abandonedAt: new Date(), reviewState: "RESOLVED", adminNote: reason, version: { increment: 1 } },
    });
    const fixture = await tx.tournamentFixture.findUnique({ where: { matchId }, select: { id: true } });
    if (fixture) {
      await tx.tournamentFixture.update({
        where: { id: fixture.id },
        data: { status: "CANCELLED", resultProcessedAt: null, version: { increment: 1 } },
      });
    }
    await recordAudit(
      {
        adminId,
        action: "MATCH_CANCELLED",
        targetType: "MATCH",
        targetId: matchId,
        previousValue: match.status,
        newValue: "ABANDONED",
        reason,
      },
      tx,
    );
  });

  return { ok: true };
}

export type CorrectionInput = {
  winnerId: string;
  player1GamesWon: number;
  player2GamesWon: number;
  player1TotalPoints: number;
  player2TotalPoints: number;
  reason: string;
};

/**
 * Corrects a match result. The original result is preserved on the match and
 * in a `MatchCorrection` record, the correction is audited, and any linked
 * tournament fixture is updated so standings stay consistent.
 */
export async function correctMatchResult(adminId: string, matchId: string, input: CorrectionInput) {
  const prisma = getPrismaClient();
  if (!prisma) throw new AdminActionError("Database unavailable.", 503);

  const match = await prisma.match.findUnique({
    where: { id: matchId },
    select: {
      id: true,
      status: true,
      bestOf: true,
      player1Id: true,
      player2Id: true,
      player1GamesWon: true,
      player2GamesWon: true,
      player1TotalPoints: true,
      player2TotalPoints: true,
      winnerId: true,
      loserId: true,
      completedAt: true,
    },
  });
  if (!match) throw new AdminActionError("Match not found.", 404);
  if (match.status !== "COMPLETED") {
    throw new AdminActionError("Only completed matches can have their result corrected.", 400);
  }
  if (input.winnerId !== match.player1Id && input.winnerId !== match.player2Id) {
    throw new AdminActionError("The winner must be one of the players in this match.", 400);
  }

  const gamesToWin = getGamesToWin(match.bestOf);
  if (input.player1GamesWon > gamesToWin || input.player2GamesWon > gamesToWin) {
    throw new AdminActionError(`Each player can win at most ${gamesToWin} games in a best-of-${match.bestOf}.`, 400);
  }
  const expectedWinner = getMatchWinner(input.player1GamesWon, input.player2GamesWon, match.bestOf);
  if (!expectedWinner) {
    throw new AdminActionError("The corrected score does not decide a winner.", 400);
  }
  const winnerSide = expectedWinner === 1 ? input.player1GamesWon : input.player2GamesWon;
  const loserSide = expectedWinner === 1 ? input.player2GamesWon : input.player1GamesWon;
  if (winnerSide <= loserSide) {
    throw new AdminActionError("The winner must have won more games than the loser.", 400);
  }
  if (input.player1TotalPoints < 0 || input.player2TotalPoints < 0) {
    throw new AdminActionError("Point totals cannot be negative.", 400);
  }

  const winnerId = expectedWinner === 1 ? match.player1Id : match.player2Id;
  const loserId = expectedWinner === 1 ? match.player2Id : match.player1Id;

  const previousResult = JSON.stringify({
    winnerId: match.winnerId,
    loserId: match.loserId,
    player1GamesWon: match.player1GamesWon,
    player2GamesWon: match.player2GamesWon,
    player1TotalPoints: match.player1TotalPoints,
    player2TotalPoints: match.player2TotalPoints,
  });
  const newResult = JSON.stringify({
    winnerId,
    loserId,
    player1GamesWon: input.player1GamesWon,
    player2GamesWon: input.player2GamesWon,
    player1TotalPoints: input.player1TotalPoints,
    player2TotalPoints: input.player2TotalPoints,
  });

  await prisma.$transaction(async (tx) => {
    await tx.match.update({
      where: { id: matchId },
      data: {
        winnerId,
        loserId,
        player1GamesWon: input.player1GamesWon,
        player2GamesWon: input.player2GamesWon,
        player1TotalPoints: input.player1TotalPoints,
        player2TotalPoints: input.player2TotalPoints,
        reviewState: "RESOLVED",
        adminNote: input.reason,
        version: { increment: 1 },
      },
    });
    await tx.matchCorrection.create({
      data: { matchId, adminId, reason: input.reason, previousResult, newResult },
    });
    const fixture = await tx.tournamentFixture.findUnique({
      where: { matchId },
      select: { id: true, status: true, resultProcessedAt: true },
    });
    if (fixture && fixture.status === "COMPLETED") {
      await tx.tournamentFixture.update({
        where: { id: fixture.id },
        data: { winnerId, loserId, resultProcessedAt: null, version: { increment: 1 } },
      });
    }
    await recordAudit(
      {
        adminId,
        action: "MATCH_RESULT_CORRECTED",
        targetType: "MATCH",
        targetId: matchId,
        previousValue: previousResult,
        newValue: newResult,
        reason: input.reason,
      },
      tx,
    );
  });

  return { ok: true };
}
