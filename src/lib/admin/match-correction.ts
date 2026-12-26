import { getGamesToWin, getMatchWinner } from "../matches/scoring.ts";

/**
 * Pure validation for administrative match result corrections.
 *
 * A correction must respect the best-of format, must produce a clear winner
 * and must never allow negative point totals. The rules live here (rather
 * than inline in the service) so they can be unit tested directly.
 */

export type MatchCorrectionInput = {
  winnerId: string;
  player1GamesWon: number;
  player2GamesWon: number;
  player1TotalPoints: number;
  player2TotalPoints: number;
};

export type MatchCorrectionTarget = {
  player1Id: string;
  player2Id: string;
  player3Id?: string | null;
  player4Id?: string | null;
  bestOf: number;
};

export type MatchCorrectionCheck =
  | { ok: true; winnerSide: 1 | 2; winnerId: string; loserId: string }
  | { ok: false; message: string };

export function validateMatchCorrection(
  target: MatchCorrectionTarget,
  input: MatchCorrectionInput,
): MatchCorrectionCheck {
  if (!Number.isInteger(input.player1GamesWon) || !Number.isInteger(input.player2GamesWon)) {
    return { ok: false, message: "Games won must be whole numbers." };
  }
  if (input.player1GamesWon < 0 || input.player2GamesWon < 0) {
    return { ok: false, message: "Games won cannot be negative." };
  }
  if (input.player1TotalPoints < 0 || input.player2TotalPoints < 0) {
    return { ok: false, message: "Point totals cannot be negative." };
  }

  // Doubles matches have four participants, so any team member may be picked
  // as the winner while the stored winner stays the lead player of the team.
  const teamOne = [target.player1Id, target.player3Id].filter((id): id is string => Boolean(id));
  const teamTwo = [target.player2Id, target.player4Id].filter((id): id is string => Boolean(id));
  const participants = [...teamOne, ...teamTwo];

  if (!participants.includes(input.winnerId)) {
    return { ok: false, message: "The winner must be one of the players in this match." };
  }

  const gamesToWin = getGamesToWin(target.bestOf);
  if (input.player1GamesWon > gamesToWin || input.player2GamesWon > gamesToWin) {
    return { ok: false, message: `Each player can win at most ${gamesToWin} games in a best-of-${target.bestOf}.` };
  }

  const expectedWinner = getMatchWinner(input.player1GamesWon, input.player2GamesWon, target.bestOf);
  if (!expectedWinner) {
    return { ok: false, message: "The corrected score does not decide a winner." };
  }

  const winnerSide = expectedWinner === 1 ? 1 : 2;
  const winnerGames = winnerSide === 1 ? input.player1GamesWon : input.player2GamesWon;
  const loserGames = winnerSide === 1 ? input.player2GamesWon : input.player1GamesWon;
  if (winnerGames <= loserGames) {
    return { ok: false, message: "The winner must have won more games than the loser." };
  }

  const winnerTeam = winnerSide === 1 ? teamOne : teamTwo;
  const loserTeam = winnerSide === 1 ? teamTwo : teamOne;

  return {
    ok: true,
    winnerSide,
    winnerId: winnerTeam[0],
    loserId: loserTeam[0],
  };
}
