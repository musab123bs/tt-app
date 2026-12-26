import "server-only";

import { getPrismaClient } from "@/lib/prisma";
import {
  challengeStatusForAction,
  validateChallengeAction,
  validateNewChallenge,
  type ChallengeAction,
} from "@/lib/engagement/challenge-rules";
import { notifyUser } from "@/lib/services/notifications";

function requirePrisma() {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");
  return prisma;
}

const challengeInclude = {
  inviter: {
    select: {
      id: true,
      name: true,
      image: true,
      playerProfile: { select: { fullName: true, profileImage: true } },
    },
  },
  invitee: {
    select: {
      id: true,
      name: true,
      image: true,
      playerProfile: { select: { fullName: true, profileImage: true } },
    },
  },
} as const;

export type ChallengeActionResult =
  | { ok: true; status: string; matchId: string | null }
  | { ok: false; error: string };

export async function createChallenge(
  inviterId: string,
  inviteeId: string,
  message?: string | null,
) {
  const prisma = requirePrisma();

  const [inviter, invitee] = await Promise.all([
    prisma.user.findUnique({
      where: { id: inviterId },
      select: { id: true, name: true, status: true, deletedAt: true },
    }),
    prisma.user.findUnique({
      where: { id: inviteeId },
      select: { id: true, name: true, status: true, deletedAt: true },
    }),
  ]);

  if (!inviter || !invitee) {
    return { ok: false as const, error: "Player not found." };
  }

  const pending = await prisma.matchChallenge.findFirst({
    where: {
      status: "PENDING",
      OR: [
        { inviterId, inviteeId },
        { inviterId: inviteeId, inviteeId: inviterId },
      ],
    },
    select: { id: true },
  });

  const rule = validateNewChallenge({
    actorId: inviterId,
    targetId: inviteeId,
    isActive: inviter.status === "ACTIVE" && !inviter.deletedAt,
    targetIsActive: invitee.status === "ACTIVE" && !invitee.deletedAt,
    hasPendingChallenge: Boolean(pending),
  });

  if (!rule.ok) return { ok: false as const, error: rule.error };

  const challenge = await prisma.matchChallenge.create({
    data: {
      inviterId,
      inviteeId,
      message: message?.trim() ? message.trim() : null,
    },
    include: challengeInclude,
  });

  await notifyUser({
    userId: inviteeId,
    actorId: inviterId,
    type: "CHALLENGE_RECEIVED",
    category: "CHALLENGE",
    title: "New match challenge",
    body: `${inviter.name} challenged you to a match.`,
    link: "/challenges",
    metadata: { challengeId: challenge.id },
  });

  return { ok: true as const, challenge };
}

export async function respondToChallenge(
  actorId: string,
  challengeId: string,
  action: ChallengeAction,
): Promise<ChallengeActionResult> {
  const prisma = requirePrisma();

  const challenge = await prisma.matchChallenge.findUnique({
    where: { id: challengeId },
    include: challengeInclude,
  });

  if (!challenge) {
    return { ok: false, error: "Challenge not found." };
  }

  const actor = await prisma.user.findUnique({
    where: { id: actorId },
    select: { id: true, status: true, deletedAt: true },
  });

  const rule = validateChallengeAction({
    action,
    status: challenge.status,
    actorId,
    inviterId: challenge.inviterId,
    inviteeId: challenge.inviteeId,
    isActive: Boolean(actor && actor.status === "ACTIVE" && !actor.deletedAt),
  });

  if (!rule.ok) return { ok: false, error: rule.error };

  const nextStatus = challengeStatusForAction(action);

  if (action !== "ACCEPT") {
    const updated = await prisma.matchChallenge.update({
      where: { id: challengeId },
      data: { status: nextStatus, respondedAt: new Date() },
      select: { id: true, status: true, matchId: true },
    });

    await notifyUser({
      userId: challenge.inviterId,
      actorId,
      type: "CHALLENGE_UPDATED",
      category: "CHALLENGE",
      title: action === "DECLINE" ? "Challenge declined" : "Challenge cancelled",
      body:
        action === "DECLINE"
          ? `${challenge.invitee.playerProfile?.fullName?.trim() || challenge.invitee.name} declined your challenge.`
          : "Your challenge was cancelled.",
      link: "/challenges",
      metadata: { challengeId },
    });

    return { ok: true, status: updated.status, matchId: updated.matchId };
  }

  // Accepting turns the challenge into a real scheduled match.
  const requestId = `challenge:${challenge.id}`;
  const existing = await prisma.match.findUnique({
    where: { requestId },
    select: { id: true },
  });

  let matchId = existing?.id ?? null;

  if (!matchId) {
    const created = await prisma.match.create({
      data: {
        requestId,
        createdById: challenge.inviterId,
        player1Id: challenge.inviterId,
        player2Id: challenge.inviteeId,
        bestOf: 5,
        scheduledAt: new Date(),
        notes: challenge.message ?? null,
      },
      select: { id: true },
    });
    matchId = created.id;
  }

  await prisma.matchChallenge.update({
    where: { id: challengeId },
    data: { status: nextStatus, respondedAt: new Date(), matchId },
  });

  await notifyUser({
    userId: challenge.inviterId,
    actorId,
    type: "CHALLENGE_UPDATED",
    category: "CHALLENGE",
    title: "Challenge accepted",
    body: `${challenge.invitee.playerProfile?.fullName?.trim() || challenge.invitee.name} accepted your challenge. The match is scheduled.`,
    link: matchId ? `/matches/${matchId}` : "/matches",
    metadata: { challengeId, matchId },
  });

  await notifyUser({
    userId: challenge.inviteeId,
    actorId: challenge.inviterId,
    type: "MATCH_SCHEDULED",
    category: "MATCH",
    title: "Match scheduled",
    body: "Your challenge was converted into a scheduled match. Open it to start scoring.",
    link: matchId ? `/matches/${matchId}` : "/matches",
    metadata: { challengeId, matchId },
  });

  return { ok: true, status: nextStatus, matchId };
}

export async function listChallenges(userId: string) {
  const prisma = requirePrisma();

  const [incoming, outgoing] = await Promise.all([
    prisma.matchChallenge.findMany({
      where: { inviteeId: userId },
      orderBy: { createdAt: "desc" },
      include: challengeInclude,
    }),
    prisma.matchChallenge.findMany({
      where: { inviterId: userId },
      orderBy: { createdAt: "desc" },
      include: challengeInclude,
    }),
  ]);

  const serialize = (challenge: (typeof incoming)[number]) => ({
    id: challenge.id,
    status: challenge.status,
    message: challenge.message,
    matchId: challenge.matchId,
    createdAt: challenge.createdAt.toISOString(),
    respondedAt: challenge.respondedAt?.toISOString() ?? null,
    inviter: {
      id: challenge.inviter.id,
      name: challenge.inviter.playerProfile?.fullName?.trim() || challenge.inviter.name,
      image: challenge.inviter.playerProfile?.profileImage || challenge.inviter.image,
    },
    invitee: {
      id: challenge.invitee.id,
      name: challenge.invitee.playerProfile?.fullName?.trim() || challenge.invitee.name,
      image: challenge.invitee.playerProfile?.profileImage || challenge.invitee.image,
    },
  });

  return {
    incoming: incoming.map(serialize),
    outgoing: outgoing.map(serialize),
  };
}
