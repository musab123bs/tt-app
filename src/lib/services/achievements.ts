import "server-only";

import { getPrismaClient } from "@/lib/prisma";
import {
  ACHIEVEMENT_DEFINITIONS,
  achievementProgress,
  type AchievementDefinition,
  type AchievementStats,
} from "@/lib/engagement/achievement-definitions";
import { notifyUser } from "@/lib/services/notifications";
import { didPlayerWin, getPlayerSide } from "@/lib/matches/teams";
import { matchParticipantWhere } from "@/lib/services/matches";

function requirePrisma() {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");
  return prisma;
}

/**
 * Collects the real statistics every achievement is derived from. Nothing is
 * stored as a manual claim; the numbers always come from match, tournament
 * and social records.
 */
export async function collectAchievementStats(userId: string): Promise<AchievementStats> {
  const prisma = requirePrisma();

  const [matches, completed, games, tournaments, following, followers] = await Promise.all([
    prisma.match.count({
      where: { status: "COMPLETED", ...matchParticipantWhere(userId) },
    }),
    prisma.match.findMany({
      where: { status: "COMPLETED", ...matchParticipantWhere(userId) },
      orderBy: { completedAt: "asc" },
      select: { winnerId: true, player1Id: true, player2Id: true, player3Id: true, player4Id: true },
    }),
    prisma.matchGame.findMany({
      where: { match: matchParticipantWhere(userId) },
      select: {
        player1Score: true,
        player2Score: true,
        match: { select: { player1Id: true, player2Id: true, player3Id: true, player4Id: true } },
      },
    }),
    prisma.tournament.count({ where: { winnerId: userId } }),
    prisma.follow.count({ where: { followerId: userId } }),
    prisma.follow.count({ where: { followingId: userId } }),
  ]);

  // Both partners of a doubles team share the win, so the tally is derived
  // from the team result rather than the stored lead winner.
  const wins = completed.filter((match) => didPlayerWin(match, match.winnerId, userId)).length;

  let streak = 0;
  let bestStreak = 0;
  for (const match of completed) {
    if (didPlayerWin(match, match.winnerId, userId)) {
      streak += 1;
      bestStreak = Math.max(bestStreak, streak);
    } else {
      streak = 0;
    }
  }

  let points = 0;
  for (const game of games) {
    const side = getPlayerSide(game.match, userId) ?? 1;
    const score = side === 1 ? game.player1Score : game.player2Score;
    points = Math.max(points, score);
  }

  return { wins, matches, streak: bestStreak, points, tournaments, following, followers };
}

/**
 * Evaluates every achievement for a player and records newly unlocked ones.
 * Unlocking is idempotent: an achievement is only ever unlocked once.
 */
export async function evaluateAchievements(userId: string) {
  const prisma = requirePrisma();

  const stats = await collectAchievementStats(userId);
  const newlyUnlocked: AchievementDefinition[] = [];

  for (const definition of ACHIEVEMENT_DEFINITIONS) {
    const { progress, unlocked } = achievementProgress(definition, stats);

    const achievement = await prisma.achievement.upsert({
      where: { code: definition.code },
      create: {
        code: definition.code,
        name: definition.name,
        description: definition.description,
        category: definition.category,
        targetValue: definition.targetValue,
        sortOrder: definition.sortOrder,
      },
      update: {
        name: definition.name,
        description: definition.description,
        category: definition.category,
        targetValue: definition.targetValue,
        sortOrder: definition.sortOrder,
      },
    });

    const existing = await prisma.userAchievement.findUnique({
      where: { userId_achievementId: { userId, achievementId: achievement.id } },
      select: { id: true, unlockedAt: true },
    });

    if (!existing) {
      await prisma.userAchievement.create({
        data: {
          userId,
          achievementId: achievement.id,
          progress,
          unlockedAt: unlocked ? new Date() : null,
        },
      });
      if (unlocked) newlyUnlocked.push(definition);
      continue;
    }

    if (unlocked && !existing.unlockedAt) {
      await prisma.userAchievement.update({
        where: { id: existing.id },
        data: { progress, unlockedAt: new Date() },
      });
      newlyUnlocked.push(definition);
      continue;
    }

    await prisma.userAchievement.update({
      where: { id: existing.id },
      data: { progress },
    });
  }

  for (const definition of newlyUnlocked) {
    await notifyUser({
      userId,
      type: "ACHIEVEMENT_UNLOCKED",
      category: "ACHIEVEMENT",
      title: "Achievement unlocked",
      body: `${definition.name} — ${definition.description}`,
      link: "/achievements",
      metadata: { code: definition.code },
    });
  }

  return { stats, newlyUnlocked: newlyUnlocked.map((definition) => definition.code) };
}

export async function listAchievements(userId: string) {
  const prisma = requirePrisma();

  const stats = await collectAchievementStats(userId);
  const existing = await prisma.userAchievement.findMany({
    where: { userId },
    select: {
      progress: true,
      unlockedAt: true,
      achievement: { select: { code: true } },
    },
  });
  const unlockedMap = new Map(existing.map((row) => [row.achievement.code, row]));

  return {
    stats,
    items: ACHIEVEMENT_DEFINITIONS.map((definition) => {
      const { progress, unlocked } = achievementProgress(definition, stats);
      const row = unlockedMap.get(definition.code);
      return {
        code: definition.code,
        name: definition.name,
        description: definition.description,
        category: definition.category,
        targetValue: definition.targetValue,
        progress: row?.progress ?? progress,
        unlocked: Boolean(row?.unlockedAt) || unlocked,
        unlockedAt: row?.unlockedAt?.toISOString() ?? null,
      };
    }),
  };
}
