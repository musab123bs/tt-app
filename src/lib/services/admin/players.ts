import "server-only";

import { recordAudit } from "@/lib/admin/audit";
import { getPrismaClient } from "@/lib/prisma";
import { didPlayerWin, getPlayerSide } from "@/lib/matches/teams";
import { matchParticipantWhere } from "@/lib/services/matches";
import { AdminActionError } from "@/lib/services/admin/user-actions";

export type AdminPlayerQuery = {
  search?: string;
  level?: string;
  page?: number;
  pageSize?: number;
};

export async function listPlayers(query: AdminPlayerQuery) {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  const pageSize = Math.min(Math.max(query.pageSize ?? 25, 1), 100);
  const page = Math.max(query.page ?? 1, 1);
  const search = query.search?.trim();

  const where = {
    ...(search
      ? {
          OR: [
            { fullName: { contains: search, mode: "insensitive" as const } },
            { user: { name: { contains: search, mode: "insensitive" as const } } },
            { clubName: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(query.level && query.level !== "ALL" ? { level: query.level as never } : {}),
  };

  const [players, total] = await Promise.all([
    prisma.playerProfile.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        userId: true,
        fullName: true,
        profileImage: true,
        bio: true,
        country: true,
        city: true,
        clubName: true,
        level: true,
        playingHand: true,
        playingStyle: true,
        isPublic: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            name: true,
            email: true,
            status: true,
            role: true,
            deletedAt: true,
            _count: {
              select: {
                matchesAsPlayer1: true,
                matchesAsPlayer2: true,
                matchesAsPlayer3: true,
                matchesAsPlayer4: true,
                matchesWon: true,
                tournamentRegistrations: true,
              },
            },
          },
        },
      },
    }),
    prisma.playerProfile.count({ where }),
  ]);

  return { items: players, total, page, pageSize, pageCount: Math.max(Math.ceil(total / pageSize), 1) };
}

export async function getPlayerAdminDetail(userId: string) {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  const profile = await prisma.playerProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      fullName: true,
      profileImage: true,
      bio: true,
      country: true,
      city: true,
      clubName: true,
      level: true,
      playingHand: true,
      playingStyle: true,
      isPublic: true,
      dateOfBirth: true,
      createdAt: true,
      updatedAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          deletedAt: true,
          createdAt: true,
          tournamentRegistrations: {
            orderBy: { registeredAt: "desc" },
            take: 20,
            select: {
              id: true,
              status: true,
              registeredAt: true,
              tournament: { select: { id: true, name: true, status: true } },
            },
          },
        },
      },
    },
  });

  if (!profile) return null;

  const [matchesWon, matchesLost, matchesPlayed, recentMatches] = await Promise.all([
    prisma.match.count({ where: { status: "COMPLETED", winnerId: userId } }),
    prisma.match.count({ where: { status: "COMPLETED", loserId: userId } }),
    prisma.match.count({ where: { status: "COMPLETED", ...matchParticipantWhere(userId) } }),
    prisma.match.findMany({
      where: { status: "COMPLETED", ...matchParticipantWhere(userId) },
      orderBy: { completedAt: "desc" },
      take: 20,
      select: {
        id: true,
        completedAt: true,
        winnerId: true,
        player1Id: true,
        player2Id: true,
        player3Id: true,
        player4Id: true,
        player1GamesWon: true,
        player2GamesWon: true,
        player1: { select: { name: true } },
        player2: { select: { name: true } },
        player3: { select: { name: true } },
        player4: { select: { name: true } },
      },
    }),
  ]);

  return {
    profile,
    matchesWon,
    matchesLost,
    matchesPlayed,
    recentMatches: recentMatches.map((match) => {
      const side = getPlayerSide(match, userId) ?? 1;
      const opponents = (
        side === 1
          ? [match.player2, match.player4]
          : [match.player1, match.player3]
      ).filter((player): player is NonNullable<typeof player> => Boolean(player));
      return {
        id: match.id,
        completedAt: match.completedAt,
        opponentName: opponents.map((opponent) => opponent.name).join(" & "),
        playerGamesWon: side === 1 ? match.player1GamesWon : match.player2GamesWon,
        opponentGamesWon: side === 1 ? match.player2GamesWon : match.player1GamesWon,
        outcome: didPlayerWin(match, match.winnerId, userId) ? ("WON" as const) : ("LOST" as const),
      };
    }),
  };
}

export type PlayerProfileCorrection = {
  fullName?: string;
  bio?: string | null;
  country?: string | null;
  city?: string | null;
  clubName?: string | null;
  level?: string;
  playingHand?: string | null;
  playingStyle?: string | null;
  isPublic?: boolean;
  reason: string;
};

const EDITABLE_FIELDS = [
  "fullName",
  "bio",
  "country",
  "city",
  "clubName",
  "level",
  "playingHand",
  "playingStyle",
  "isPublic",
] as const;

/**
 * Corrects player profile fields. Historical match and tournament records are
 * never touched, and every correction is written to the audit log.
 */
export async function correctPlayerProfile(adminId: string, userId: string, input: PlayerProfileCorrection) {
  const prisma = getPrismaClient();
  if (!prisma) throw new AdminActionError("Database unavailable.", 503);

  const profile = await prisma.playerProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      fullName: true,
      bio: true,
      country: true,
      city: true,
      clubName: true,
      level: true,
      playingHand: true,
      playingStyle: true,
      isPublic: true,
      user: { select: { id: true, name: true, status: true, deletedAt: true } },
    },
  });
  if (!profile) throw new AdminActionError("Player profile not found.", 404);
  if (profile.user.deletedAt) throw new AdminActionError("This account has been deleted.", 400);

  const data: Record<string, unknown> = {};
  for (const field of EDITABLE_FIELDS) {
    const value = input[field];
    if (value !== undefined) data[field] = value;
  }
  if (Object.keys(data).length === 0) throw new AdminActionError("No profile changes were supplied.", 400);

  const previousValue = JSON.stringify({
    fullName: profile.fullName,
    bio: profile.bio,
    country: profile.country,
    city: profile.city,
    clubName: profile.clubName,
    level: profile.level,
    playingHand: profile.playingHand,
    playingStyle: profile.playingStyle,
    isPublic: profile.isPublic,
  });

  await prisma.$transaction(async (tx) => {
    await tx.playerProfile.update({ where: { id: profile.id }, data });
    await recordAudit(
      {
        adminId,
        action: "PLAYER_PROFILE_CORRECTED",
        targetType: "PLAYER_PROFILE",
        targetId: profile.id,
        targetUserId: userId,
        previousValue,
        newValue: JSON.stringify(data),
        reason: input.reason,
      },
      tx,
    );
  });

  return { ok: true };
}
