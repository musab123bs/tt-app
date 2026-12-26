import "server-only";

import type { Prisma } from "@/generated/prisma";
import { getPrismaClient } from "@/lib/prisma";
import { validateFollowRequest, validateUnfollowRequest } from "@/lib/engagement/follow-rules";
import { notifyUser } from "@/lib/services/notifications";

function requirePrisma() {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");
  return prisma;
}

const playerSelect = {
  id: true,
  name: true,
  image: true,
  status: true,
  deletedAt: true,
  playerProfile: { select: { fullName: true, profileImage: true, isPublic: true } },
} as const;

export async function followPlayer(followerId: string, targetId: string) {
  const prisma = requirePrisma();

  const [follower, target] = await Promise.all([
    prisma.user.findUnique({ where: { id: followerId }, select: playerSelect }),
    prisma.user.findUnique({ where: { id: targetId }, select: playerSelect }),
  ]);

  if (!follower || !target) {
    return { ok: false as const, error: "Player not found." };
  }

  const existingFollow = await prisma.follow.findUnique({
    where: { followerId_followingId: { followerId, followingId: targetId } },
    select: { id: true },
  });

  const rule = validateFollowRequest(follower, target, Boolean(existingFollow));
  if (!rule.ok) return { ok: false as const, error: rule.error };

  const follow = await prisma.follow.create({
    data: { followerId, followingId: targetId },
    select: { id: true, createdAt: true },
  });

  await notifyUser({
    userId: targetId,
    actorId: followerId,
    type: "NEW_FOLLOWER",
    category: "FOLLOW",
    title: "New follower",
    body: `${follower.playerProfile?.fullName?.trim() || follower.name} started following you.`,
    link: `/players/${followerId}`,
  });

  return { ok: true as const, follow };
}

export async function unfollowPlayer(followerId: string, targetId: string) {
  const prisma = requirePrisma();

  const [follower, target] = await Promise.all([
    prisma.user.findUnique({ where: { id: followerId }, select: { id: true, status: true, deletedAt: true } }),
    prisma.user.findUnique({ where: { id: targetId }, select: { id: true, status: true, deletedAt: true } }),
  ]);

  if (!follower || !target) {
    return { ok: false as const, error: "Player not found." };
  }

  const existingFollow = await prisma.follow.findUnique({
    where: { followerId_followingId: { followerId, followingId: targetId } },
    select: { id: true },
  });

  const rule = validateUnfollowRequest(follower, target, Boolean(existingFollow));
  if (!rule.ok) return { ok: false as const, error: rule.error };

  await prisma.follow.delete({
    where: { followerId_followingId: { followerId, followingId: targetId } },
  });

  return { ok: true as const };
}

export async function getFollowState(userId: string, targetId?: string) {
  const prisma = requirePrisma();

  const following = await prisma.follow.findMany({
    where: { followerId: userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      createdAt: true,
      following: {
        select: {
          id: true,
          name: true,
          image: true,
          status: true,
          playerProfile: { select: { fullName: true, profileImage: true } },
        },
      },
    },
  });

  const followers = await prisma.follow.findMany({
    where: { followingId: userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      createdAt: true,
      follower: {
        select: {
          id: true,
          name: true,
          image: true,
          status: true,
          playerProfile: { select: { fullName: true, profileImage: true } },
        },
      },
    },
  });

  const isFollowing = targetId
    ? following.some((entry) => entry.following.id === targetId)
    : false;

  return {
    isFollowing,
    followingCount: following.length,
    followerCount: followers.length,
    following: following.map((entry) => ({
      id: entry.following.id,
      name: entry.following.playerProfile?.fullName?.trim() || entry.following.name,
      image: entry.following.playerProfile?.profileImage || entry.following.image,
      followedAt: entry.createdAt.toISOString(),
    })),
    followers: followers.map((entry) => ({
      id: entry.follower.id,
      name: entry.follower.playerProfile?.fullName?.trim() || entry.follower.name,
      image: entry.follower.playerProfile?.profileImage || entry.follower.image,
      followedAt: entry.createdAt.toISOString(),
    })),
  };
}

/**
 * Follow summary for a single player as seen by an optional viewer. Used by
 * the public profile page to render the follow control and follower count.
 */
export async function getTargetFollowSummary(targetId: string, viewerId?: string | null) {
  const prisma = requirePrisma();

  const [followerCount, follow, followingCount] = await Promise.all([
    prisma.follow.count({ where: { followingId: targetId } }),
    viewerId
      ? prisma.follow.findUnique({
          where: { followerId_followingId: { followerId: viewerId, followingId: targetId } },
          select: { id: true },
        })
      : null,
    prisma.follow.count({ where: { followerId: targetId } }),
  ]);

  return {
    followerCount,
    followingCount,
    isFollowing: Boolean(follow),
    isSelf: Boolean(viewerId && viewerId === targetId),
  };
}

/**
 * Activity feed built from the players the viewer follows. The viewer's own
 * matches are included so the feed is never empty for a new player.
 */
export async function getActivityFeed(
  userId: string,
  options: { page?: number; pageSize?: number; playerId?: string } = {},
) {
  const prisma = requirePrisma();
  const pageSize = Math.min(options.pageSize ?? 20, 50);
  const page = Math.max(options.page ?? 1, 1);

  const followed = await prisma.follow.findMany({
    where: { followerId: userId },
    select: { followingId: true },
  });

  const followedIds = followed.map((entry) => entry.followingId);
  const playerIds = options.playerId ? [options.playerId] : [...followedIds, userId];

  if (playerIds.length === 0) {
    return { items: [], page, pageSize, pageCount: 1, total: 0 };
  }

  const where: Prisma.MatchWhereInput = {
    OR: [
      { player1Id: { in: playerIds } },
      { player2Id: { in: playerIds } },
      { player3Id: { in: playerIds } },
      { player4Id: { in: playerIds } },
    ],
    ...(options.playerId ? {} : { status: { in: ["SCHEDULED", "IN_PROGRESS", "COMPLETED"] } }),
  };

  const [items, total] = await Promise.all([
    prisma.match.findMany({
      where,
      orderBy: [{ scheduledAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        status: true,
        scheduledAt: true,
        completedAt: true,
        bestOf: true,
        matchType: true,
        player1GamesWon: true,
        player2GamesWon: true,
        winnerId: true,
        player1: { select: { id: true, name: true, playerProfile: { select: { fullName: true } } } },
        player2: { select: { id: true, name: true, playerProfile: { select: { fullName: true } } } },
        player3: { select: { id: true, name: true, playerProfile: { select: { fullName: true } } } },
        player4: { select: { id: true, name: true, playerProfile: { select: { fullName: true } } } },
      },
    }),
    prisma.match.count({ where }),
  ]);

  return {
    items: items.map((match) => ({
      id: match.id,
      status: match.status,
      scheduledAt: match.scheduledAt.toISOString(),
      completedAt: match.completedAt?.toISOString() ?? null,
      bestOf: match.bestOf,
      matchType: match.matchType,
      player1: {
        id: match.player1.id,
        name: match.player1.playerProfile?.fullName?.trim() || match.player1.name,
      },
      player2: {
        id: match.player2.id,
        name: match.player2.playerProfile?.fullName?.trim() || match.player2.name,
      },
      player3: match.player3
        ? {
            id: match.player3.id,
            name: match.player3.playerProfile?.fullName?.trim() || match.player3.name,
          }
        : null,
      player4: match.player4
        ? {
            id: match.player4.id,
            name: match.player4.playerProfile?.fullName?.trim() || match.player4.name,
          }
        : null,
      player1GamesWon: match.player1GamesWon,
      player2GamesWon: match.player2GamesWon,
      winnerId: match.winnerId,
    })),
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
    total,
    followedCount: followedIds.length,
  };
}
