import "server-only";

import { getPrismaClient } from "@/lib/prisma";
import { didPlayerWin, getOrderedTeamMembers, getPlayerSide } from "@/lib/matches/teams";
import { listAnnouncements } from "@/lib/services/announcements";
import { getActivityFeed } from "@/lib/services/social";

export type HomeUpdateOutcome = "ONGOING" | "WON" | "LOST" | "COMPLETED" | "SCHEDULED";

export type HomeUpdatePlayer = {
  id: string;
  name: string;
  image: string | null;
};

export type HomeUpdateMatch = {
  id: string;
  status: string;
  matchType: "SINGLES" | "DOUBLES";
  outcome: HomeUpdateOutcome;
  bestOf: number;
  scheduledAt: string;
  completedAt: string | null;
  gamesWon: [number, number];
  teamOne: HomeUpdatePlayer[];
  teamTwo: HomeUpdatePlayer[];
  viewerSide: 1 | 2 | null;
  scoreLabel: string;
};

export type HomeUpdatePost = {
  id: string;
  title: string;
  body: string;
  publishedAt: string;
  author: string;
};

export type HomeActivityItem = {
  id: string;
  status: string;
  matchType: "SINGLES" | "DOUBLES";
  scheduledAt: string;
  gamesWon: [number, number];
  teamOne: string[];
  teamTwo: string[];
  outcome: HomeUpdateOutcome;
};

export type HomeUpdates = {
  ongoing: HomeUpdateMatch[];
  won: HomeUpdateMatch[];
  lost: HomeUpdateMatch[];
  recent: HomeUpdateMatch[];
  posts: HomeUpdatePost[];
  activity: HomeActivityItem[];
  isSignedIn: boolean;
};

const playerSelect = {
  id: true,
  name: true,
  image: true,
  playerProfile: { select: { fullName: true, profileImage: true, isPublic: true } },
} as const;

type RawPlayer = {
  id: string;
  name: string;
  image: string | null;
  playerProfile: { fullName: string | null; profileImage: string | null; isPublic: boolean } | null;
};

type RawHomeMatch = {
  id: string;
  status: string;
  matchType: "SINGLES" | "DOUBLES";
  bestOf: number;
  scheduledAt: Date;
  completedAt: Date | null;
  player1GamesWon: number;
  player2GamesWon: number;
  winnerId: string | null;
  player1Id: string;
  player2Id: string;
  player3Id: string | null;
  player4Id: string | null;
  player1: RawPlayer;
  player2: RawPlayer;
  player3: RawPlayer | null;
  player4: RawPlayer | null;
};

function serializeHomePlayer(player: RawPlayer | null, viewerId?: string | null): HomeUpdatePlayer | null {
  if (!player) return null;
  const image =
    player.id === viewerId || !player.playerProfile || player.playerProfile.isPublic
      ? player.playerProfile?.profileImage || player.image
      : null;

  return {
    id: player.id,
    name: player.playerProfile?.fullName?.trim() || player.name,
    image,
  };
}

function serializeHomeMatch(match: RawHomeMatch, viewerId?: string | null): HomeUpdateMatch {
  const teams = getOrderedTeamMembers(match, 1).map((id) => id);
  const teamTwoIds = getOrderedTeamMembers(match, 2);
  const players: Record<string, RawPlayer | null> = {
    [match.player1Id]: match.player1,
    [match.player2Id]: match.player2,
    ...(match.player3Id ? { [match.player3Id]: match.player3 } : {}),
    ...(match.player4Id ? { [match.player4Id]: match.player4 } : {}),
  };

  const teamOne = teams
    .map((id) => serializeHomePlayer(players[id] ?? null, viewerId))
    .filter((player): player is HomeUpdatePlayer => Boolean(player));
  const teamTwo = teamTwoIds
    .map((id) => serializeHomePlayer(players[id] ?? null, viewerId))
    .filter((player): player is HomeUpdatePlayer => Boolean(player));

  const viewerSide = viewerId ? getPlayerSide(match, viewerId) : null;
  const won = viewerId ? didPlayerWin(match, match.winnerId, viewerId) : false;

  let outcome: HomeUpdateOutcome = "COMPLETED";
  if (match.status === "IN_PROGRESS") outcome = "ONGOING";
  else if (match.status === "SCHEDULED") outcome = "SCHEDULED";
  else if (viewerId && match.status === "COMPLETED") outcome = won ? "WON" : "LOST";

  return {
    id: match.id,
    status: match.status,
    matchType: match.matchType,
    outcome,
    bestOf: match.bestOf,
    scheduledAt: match.scheduledAt.toISOString(),
    completedAt: match.completedAt?.toISOString() ?? null,
    gamesWon: [match.player1GamesWon, match.player2GamesWon],
    teamOne,
    teamTwo,
    viewerSide,
    scoreLabel: `${match.player1GamesWon}–${match.player2GamesWon}`,
  };
}

function serializeActivity(
  item: {
    id: string;
    status: string;
    matchType: "SINGLES" | "DOUBLES";
    scheduledAt: string;
    player1GamesWon: number;
    player2GamesWon: number;
    winnerId: string | null;
    player1: { id: string; name: string };
    player2: { id: string; name: string };
    player3: { id: string; name: string } | null;
    player4: { id: string; name: string } | null;
  },
  viewerId: string,
): HomeActivityItem {
  const participants = {
    matchType: item.matchType,
    player1Id: item.player1.id,
    player2Id: item.player2.id,
    player3Id: item.player3?.id ?? null,
    player4Id: item.player4?.id ?? null,
  } as const;

  const teams = getOrderedTeamMembers(participants, 1);

  const nameById = new Map<string, string>([
    [item.player1.id, item.player1.name],
    [item.player2.id, item.player2.name],
    ...(item.player3 ? [[item.player3.id, item.player3.name] as [string, string]] : []),
    ...(item.player4 ? [[item.player4.id, item.player4.name] as [string, string]] : []),
  ]);

  const teamOne = teams.map((id) => nameById.get(id) ?? "Player");
  const teamTwo = getOrderedTeamMembers(participants, 2).map((id) => nameById.get(id) ?? "Player");

  const won = didPlayerWin(participants, item.winnerId, viewerId);

  let outcome: HomeUpdateOutcome = "COMPLETED";
  if (item.status === "IN_PROGRESS") outcome = "ONGOING";
  else if (item.status === "SCHEDULED") outcome = "SCHEDULED";
  else outcome = won ? "WON" : "LOST";

  return {
    id: item.id,
    status: item.status,
    matchType: item.matchType,
    scheduledAt: item.scheduledAt,
    gamesWon: [item.player1GamesWon, item.player2GamesWon],
    teamOne,
    teamTwo,
    outcome,
  };
}

export async function getHomeUpdates(viewerId?: string | null): Promise<HomeUpdates> {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  const baseSelect = {
    id: true,
    status: true,
    matchType: true,
    bestOf: true,
    scheduledAt: true,
    completedAt: true,
    player1GamesWon: true,
    player2GamesWon: true,
    winnerId: true,
    player1Id: true,
    player2Id: true,
    player3Id: true,
    player4Id: true,
    player1: { select: playerSelect },
    player2: { select: playerSelect },
    player3: { select: playerSelect },
    player4: { select: playerSelect },
  } as const;

  const [ongoingRows, recentRows, announcements, feed] = await Promise.all([
    prisma.match.findMany({
      where: { status: "IN_PROGRESS" },
      orderBy: { startedAt: "desc" },
      take: 6,
      select: baseSelect,
    }),
    prisma.match.findMany({
      where: { status: "COMPLETED" },
      orderBy: { completedAt: "desc" },
      take: 8,
      select: baseSelect,
    }),
    listAnnouncements().catch(() => []),
    viewerId ? getActivityFeed(viewerId, { pageSize: 6 }).catch(() => null) : Promise.resolve(null),
  ]);

  const viewerMatches = viewerId
    ? await prisma.match.findMany({
        where: {
          status: "COMPLETED",
          OR: [
            { player1Id: viewerId },
            { player2Id: viewerId },
            { player3Id: viewerId },
            { player4Id: viewerId },
          ],
        },
        orderBy: { completedAt: "desc" },
        take: 20,
        select: baseSelect,
      })
    : [];

  const serializedViewer = viewerMatches.map((match) => serializeHomeMatch(match, viewerId));
  const won = serializedViewer.filter((match) => match.outcome === "WON").slice(0, 5);
  const lost = serializedViewer.filter((match) => match.outcome === "LOST").slice(0, 5);

  return {
    ongoing: ongoingRows.map((match) => serializeHomeMatch(match, viewerId)),
    won,
    lost,
    recent: recentRows.map((match) => serializeHomeMatch(match, viewerId)),
    posts: announcements.slice(0, 5).map((announcement) => ({
      id: announcement.id,
      title: announcement.title,
      body: announcement.body,
      publishedAt: announcement.publishedAt.toISOString(),
      author: announcement.createdBy?.name ?? "Admin",
    })),
    activity: feed
      ? feed.items.map((item) => serializeActivity(item, viewerId as string))
      : [],
    isSignedIn: Boolean(viewerId),
  };
}
