import "server-only";

import { getPrismaClient } from "@/lib/prisma";
import { didPlayerWin, getOrderedTeamMembers, getPlayerSide } from "@/lib/matches/teams";
import { listAnnouncements } from "@/lib/services/announcements";
import { listUserNotifications } from "@/lib/services/notifications";

export type HighlightPlayer = {
  id: string;
  name: string;
  image: string | null;
};

export type ManOfTheMatch = {
  player: HighlightPlayer;
  points: number;
  matchId: string;
  matchLabel: string;
  teamLabel: string;
};

export type PlayerOfTheMonth = {
  player: HighlightPlayer;
  wins: number;
  played: number;
  winRate: number;
  rank: number;
};

export type LiveMatchHighlight = {
  id: string;
  teams: [string, string];
  score: string;
  matchType: "SINGLES" | "DOUBLES";
  startedAt: string;
};

export type UpcomingTournament = {
  id: string;
  name: string;
  startDate: string;
  location: string | null;
  status: string;
  participantCount: number;
  maxParticipants: number;
  bannerImage: string | null;
};

export type NewsHighlight = {
  id: string;
  title: string;
  body: string;
  publishedAt: string;
};

export type AlertHighlight = {
  id: string;
  title: string;
  body: string;
  link: string | null;
  createdAt: string;
  isUnread: boolean;
};

export type DashboardHighlights = {
  manOfTheMatch: ManOfTheMatch | null;
  playerOfTheMonth: PlayerOfTheMonth | null;
  liveMatches: LiveMatchHighlight[];
  upcomingTournament: UpcomingTournament | null;
  news: NewsHighlight[];
  alerts: AlertHighlight[];
  unreadAlerts: number;
};

function playerName(player: { name: string; playerProfile: { fullName: string | null } | null }) {
  return player.playerProfile?.fullName?.trim() || player.name;
}

function playerImage(player: {
  id: string;
  image: string | null;
  playerProfile: { profileImage: string | null; isPublic: boolean } | null;
}) {
  return player.playerProfile?.isPublic ? player.playerProfile.profileImage || player.image : null;
}

/**
 * Builds the default dashboard highlights from real records: the strongest
 * performer of the viewer's latest match, the best player of the month, live
 * matches, the next tournament, platform news and unread alerts.
 */
export async function getDashboardHighlights(userId: string): Promise<DashboardHighlights> {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  const latestMatch = await prisma.match.findFirst({
    where: {
      status: "COMPLETED",
      OR: [
        { player1Id: userId },
        { player2Id: userId },
        { player3Id: userId },
        { player4Id: userId },
      ],
    },
    orderBy: { completedAt: "desc" },
    select: {
      id: true,
      matchType: true,
      bestOf: true,
      player1GamesWon: true,
      player2GamesWon: true,
      completedAt: true,
      player1Id: true,
      player2Id: true,
      player3Id: true,
      player4Id: true,
      winnerId: true,
      player1: { select: { id: true, name: true, image: true, playerProfile: { select: { fullName: true, profileImage: true, isPublic: true } } } },
      player2: { select: { id: true, name: true, image: true, playerProfile: { select: { fullName: true, profileImage: true, isPublic: true } } } },
      player3: { select: { id: true, name: true, image: true, playerProfile: { select: { fullName: true, profileImage: true, isPublic: true } } } },
      player4: { select: { id: true, name: true, image: true, playerProfile: { select: { fullName: true, profileImage: true, isPublic: true } } } },
      games: {
        select: {
          points: {
            where: { action: "POINT", undoneAt: null },
            select: { playerAwardedId: true },
          },
        },
      },
    },
  });

  let manOfTheMatch: ManOfTheMatch | null = null;

  if (latestMatch) {
    const pointsByPlayer = new Map<string, number>();
    for (const game of latestMatch.games) {
      for (const point of game.points) {
        if (!point.playerAwardedId) continue;
        pointsByPlayer.set(
          point.playerAwardedId,
          (pointsByPlayer.get(point.playerAwardedId) ?? 0) + 1,
        );
      }
    }

    const participants = [
      { id: latestMatch.player1Id, player: latestMatch.player1 },
      { id: latestMatch.player2Id, player: latestMatch.player2 },
      ...(latestMatch.player3Id && latestMatch.player3
        ? [{ id: latestMatch.player3Id, player: latestMatch.player3 }]
        : []),
      ...(latestMatch.player4Id && latestMatch.player4
        ? [{ id: latestMatch.player4Id, player: latestMatch.player4 }]
        : []),
    ];

    const ranked = participants
      .map((entry) => ({ ...entry, points: pointsByPlayer.get(entry.id) ?? 0 }))
      .sort((a, b) => b.points - a.points);

    const best = ranked[0];

    if (best && best.points > 0) {
      const side = getPlayerSide(latestMatch, best.id);
      const teamMembers = side
        ? getOrderedTeamMembers(latestMatch, side).map((id) => {
            const entry = participants.find((candidate) => candidate.id === id);
            return entry ? playerName(entry.player) : "Player";
          })
        : [];

      manOfTheMatch = {
        player: {
          id: best.id,
          name: playerName(best.player),
          image: playerImage(best.player),
        },
        points: best.points,
        matchId: latestMatch.id,
        matchLabel: `${latestMatch.player1GamesWon}–${latestMatch.player2GamesWon} (best of ${latestMatch.bestOf})`,
        teamLabel: teamMembers.join(" & ") || "Player",
      };
    }
  }

  const [monthlyMatches, players, liveRows, tournamentRow, announcements, notifications] =
    await Promise.all([
      prisma.match.findMany({
        where: { status: "COMPLETED", completedAt: { not: null, gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
        select: {
          winnerId: true,
          player1Id: true,
          player2Id: true,
          player3Id: true,
          player4Id: true,
        },
      }),
      prisma.user.findMany({
        where: { role: "PLAYER", status: "ACTIVE", deletedAt: null },
        select: {
          id: true,
          name: true,
          image: true,
          playerProfile: { select: { fullName: true, profileImage: true, isPublic: true } },
        },
      }),
      prisma.match.findMany({
        where: {
          status: "IN_PROGRESS",
          OR: [
            { player1Id: userId },
            { player2Id: userId },
            { player3Id: userId },
            { player4Id: userId },
          ],
        },
        orderBy: { startedAt: "desc" },
        take: 5,
        select: {
          id: true,
          matchType: true,
          player1GamesWon: true,
          player2GamesWon: true,
          startedAt: true,
          player1Id: true,
          player2Id: true,
          player3Id: true,
          player4Id: true,
          player1: { select: { name: true, playerProfile: { select: { fullName: true } } } },
          player2: { select: { name: true, playerProfile: { select: { fullName: true } } } },
          player3: { select: { name: true, playerProfile: { select: { fullName: true } } } },
          player4: { select: { name: true, playerProfile: { select: { fullName: true } } } },
        },
      }),
      prisma.tournament.findFirst({
        where: { status: { in: ["OPEN_REGISTRATION", "IN_PROGRESS", "REGISTRATION_CLOSED"] } },
        orderBy: { startDate: "asc" },
        select: {
          id: true,
          name: true,
          startDate: true,
          location: true,
          status: true,
          bannerImage: true,
          maxParticipants: true,
          _count: { select: { participants: { where: { status: { in: ["PENDING", "APPROVED"] } } } } },
        },
      }),
      listAnnouncements().catch(() => []),
      listUserNotifications(userId, { pageSize: 4 }).catch(() => null),
    ]);

  const monthlyTotals = new Map<string, { played: number; wins: number }>();

  for (const match of monthlyMatches) {
    const participants = [
      match.player1Id,
      match.player2Id,
      match.player3Id,
      match.player4Id,
    ].filter((id): id is string => Boolean(id));

    for (const id of participants) {
      const current = monthlyTotals.get(id) ?? { played: 0, wins: 0 };
      current.played += 1;
      if (didPlayerWin(match, match.winnerId, id)) current.wins += 1;
      monthlyTotals.set(id, current);
    }
  }

  const rankedPlayers = players
    .map((player) => {
      const totals = monthlyTotals.get(player.id) ?? { played: 0, wins: 0 };
      return {
        player,
        wins: totals.wins,
        played: totals.played,
        winRate: totals.played > 0 ? (totals.wins / totals.played) * 100 : 0,
      };
    })
    .filter((entry) => entry.played > 0)
    .sort((a, b) => b.wins - a.wins || b.winRate - a.winRate || a.player.name.localeCompare(b.player.name));

  const topPlayer = rankedPlayers[0];

  const liveMatches: LiveMatchHighlight[] = liveRows.map((match) => {
    const nameOf = (player: { name: string; playerProfile: { fullName: string | null } | null } | null) =>
      player ? playerName(player) : "Player";

    const teamOneIds = getOrderedTeamMembers(match, 1);
    const teamTwoIds = getOrderedTeamMembers(match, 2);
    const nameById = new Map<string, string>([
      [match.player1Id, nameOf(match.player1)],
      [match.player2Id, nameOf(match.player2)],
      ...(match.player3Id ? [[match.player3Id, nameOf(match.player3)] as [string, string]] : []),
      ...(match.player4Id ? [[match.player4Id, nameOf(match.player4)] as [string, string]] : []),
    ]);

    return {
      id: match.id,
      teams: [
        teamOneIds.map((id) => nameById.get(id) ?? "Player").join(" & "),
        teamTwoIds.map((id) => nameById.get(id) ?? "Player").join(" & "),
      ],
      score: `${match.player1GamesWon}–${match.player2GamesWon}`,
      matchType: match.matchType,
      startedAt: match.startedAt?.toISOString() ?? "",
    };
  });

  return {
    manOfTheMatch,
    playerOfTheMonth: topPlayer
      ? {
          player: {
            id: topPlayer.player.id,
            name: playerName(topPlayer.player),
            image: playerImage(topPlayer.player),
          },
          wins: topPlayer.wins,
          played: topPlayer.played,
          winRate: Number(topPlayer.winRate.toFixed(1)),
          rank: 1,
        }
      : null,
    liveMatches,
    upcomingTournament: tournamentRow
      ? {
          id: tournamentRow.id,
          name: tournamentRow.name,
          startDate: tournamentRow.startDate.toISOString(),
          location: tournamentRow.location,
          status: tournamentRow.status,
          participantCount: tournamentRow._count.participants,
          maxParticipants: tournamentRow.maxParticipants,
          bannerImage: tournamentRow.bannerImage,
        }
      : null,
    news: announcements.slice(0, 3).map((announcement) => ({
      id: announcement.id,
      title: announcement.title,
      body: announcement.body,
      publishedAt: announcement.publishedAt.toISOString(),
    })),
    alerts: notifications
      ? notifications.items.map((item) => ({
          id: item.id,
          title: item.title,
          body: item.body,
          link: item.link,
          createdAt: item.createdAt.toISOString(),
          isUnread: item.readAt === null,
        }))
      : [],
    unreadAlerts: notifications?.unread ?? 0,
  };
}
