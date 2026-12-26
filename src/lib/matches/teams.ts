export type MatchSide = 1 | 2;

export type DoublesMatchPlayers = {
  matchType?: "SINGLES" | "DOUBLES";
  player1Id: string;
  player2Id: string;
  player3Id?: string | null;
  player4Id?: string | null;
};

export type MatchTeam = {
  side: MatchSide;
  members: string[];
};

/**
 * Returns the two teams of a match.
 *
 * In singles the teams hold one player each. In doubles team one is made of
 * the creator and their partner while team two holds the two opponents.
 */
export function getMatchTeams(match: DoublesMatchPlayers): [MatchTeam, MatchTeam] {
  const teamOne = [match.player1Id];
  const teamTwo = [match.player2Id];

  if (match.matchType === "DOUBLES") {
    if (match.player3Id) teamOne.push(match.player3Id);
    if (match.player4Id) teamTwo.push(match.player4Id);
  }

  return [
    { side: 1, members: teamOne },
    { side: 2, members: teamTwo },
  ];
}

/**
 * Resolves which side of the match a player belongs to. It returns null for
 * anybody who is not part of the match.
 */
export function getPlayerSide(match: DoublesMatchPlayers, playerId: string): MatchSide | null {
  const [teamOne, teamTwo] = getMatchTeams(match);
  if (teamOne.members.includes(playerId)) return 1;
  if (teamTwo.members.includes(playerId)) return 2;
  return null;
}

export function isMatchParticipant(match: DoublesMatchPlayers, playerId: string) {
  return getPlayerSide(match, playerId) !== null;
}

/**
 * Determines the winning side of a completed match from the recorded winner.
 * The stored winner is always the lead player of the winning team.
 */
export function getWinnerSide(match: DoublesMatchPlayers, winnerId: string | null): MatchSide | null {
  if (!winnerId) return null;
  return getPlayerSide(match, winnerId);
}

/**
 * Returns true when the given player belongs to the winning team.
 */
export function didPlayerWin(match: DoublesMatchPlayers, winnerId: string | null, playerId: string) {
  const side = getPlayerSide(match, playerId);
  if (!side) return false;
  return getWinnerSide(match, winnerId) === side;
}

/**
 * Returns every player taking part in the match.
 */
export function getParticipantIds(match: DoublesMatchPlayers): string[] {
  const [teamOne, teamTwo] = getMatchTeams(match);
  return [...teamOne.members, ...teamTwo.members];
}

/**
 * Returns the first server of the following game for a doubles match. The
 * other team serves next and its lead player opens the new game.
 */
export function getDoublesFirstServerForNextGame(
  match: DoublesMatchPlayers,
  previousFirstServerId: string,
): string {
  const [teamOne, teamTwo] = getMatchTeams(match);
  const previousSide = teamOne.members.includes(previousFirstServerId) ? 1 : 2;
  const nextTeam = previousSide === 1 ? teamTwo : teamOne;
  return nextTeam.members[0] ?? previousFirstServerId;
}

/**
 * Returns the members of a team ordered so that the lead player always comes
 * first. This keeps the doubles service rotation stable.
 */
export function getOrderedTeamMembers(match: DoublesMatchPlayers, side: MatchSide): string[] {
  const [teamOne, teamTwo] = getMatchTeams(match);
  return side === 1 ? teamOne.members : teamTwo.members;
}

export type DoublesPoint = {
  action: "POINT" | "UNDO";
  scorePlayer1: number;
  scorePlayer2: number;
  playerAwardedId?: string | null;
  undoneAt?: string | Date | null;
};

/**
 * Applies the ITTF doubles service rule.
 *
 * The service changes every two points and after every point won by the
 * serving team it passes to the other player of that team. When deuce is
 * reached the service changes after every single point.
 */
export function getDoublesServerId(
  match: DoublesMatchPlayers,
  firstServerId: string,
  points: DoublesPoint[],
): string {
  const [teamOne, teamTwo] = getMatchTeams(match);
  const played = points.filter((point) => point.action === "POINT" && !point.undoneAt);

  let server = firstServerId;
  let serverSide: MatchSide = teamOne.members.includes(server) ? 1 : 2;
  let pointsInBlock = 0;
  let pointsPlayed = 0;

  for (const point of played) {
    const awardedSide = point.playerAwardedId ? getPlayerSide(match, point.playerAwardedId) : null;

    // The service passes to the partner when the serving team wins the point.
    if (awardedSide === serverSide) {
      const team = serverSide === 1 ? teamOne.members : teamTwo.members;
      const index = team.indexOf(server);
      server = team[(index + 1) % team.length] ?? server;
    }

    pointsPlayed += 1;
    pointsInBlock += 1;

    // Service changes every two points, and after every point once deuce is
    // reached.
    const blockSize = pointsPlayed > 20 ? 1 : 2;
    if (pointsInBlock >= blockSize) {
      pointsInBlock = 0;
      serverSide = serverSide === 1 ? 2 : 1;
      const team = serverSide === 1 ? teamOne.members : teamTwo.members;
      server = team[0] ?? server;
    }
  }

  return server;
}
