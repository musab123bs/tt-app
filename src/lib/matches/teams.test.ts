import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  didPlayerWin,
  getDoublesFirstServerForNextGame,
  getDoublesServerId,
  getMatchTeams,
  getParticipantIds,
  getPlayerSide,
  getWinnerSide,
  isMatchParticipant,
} from "./teams.ts";

const singles = {
  matchType: "SINGLES" as const,
  player1Id: "p1",
  player2Id: "p2",
};

const doubles = {
  matchType: "DOUBLES" as const,
  player1Id: "p1",
  player2Id: "p2",
  player3Id: "p3",
  player4Id: "p4",
};

describe("match teams", () => {
  it("creates one member teams for singles", () => {
    const [teamOne, teamTwo] = getMatchTeams(singles);
    assert.deepEqual(teamOne.members, ["p1"]);
    assert.deepEqual(teamTwo.members, ["p2"]);
  });

  it("creates two member teams for doubles", () => {
    const [teamOne, teamTwo] = getMatchTeams(doubles);
    assert.deepEqual(teamOne.members, ["p1", "p3"]);
    assert.deepEqual(teamTwo.members, ["p2", "p4"]);
  });

  it("resolves the side of every player", () => {
    assert.equal(getPlayerSide(doubles, "p1"), 1);
    assert.equal(getPlayerSide(doubles, "p3"), 1);
    assert.equal(getPlayerSide(doubles, "p2"), 2);
    assert.equal(getPlayerSide(doubles, "p4"), 2);
    assert.equal(getPlayerSide(doubles, "unknown"), null);
  });

  it("knows which players take part in the match", () => {
    assert.deepEqual(getParticipantIds(doubles), ["p1", "p3", "p2", "p4"]);
    assert.equal(isMatchParticipant(doubles, "p4"), true);
    assert.equal(isMatchParticipant(doubles, "unknown"), false);
  });

  it("resolves the winning side from the stored winner", () => {
    assert.equal(getWinnerSide(doubles, "p3"), 1);
    assert.equal(getWinnerSide(doubles, "p4"), 2);
    assert.equal(getWinnerSide(doubles, null), null);
  });

  it("credits both partners of the winning team", () => {
    assert.equal(didPlayerWin(doubles, "p1", "p1"), true);
    assert.equal(didPlayerWin(doubles, "p1", "p3"), true);
    assert.equal(didPlayerWin(doubles, "p1", "p2"), false);
    assert.equal(didPlayerWin(doubles, "p1", "p4"), false);
  });
});

describe("doubles service rotation", () => {
  const point = (playerAwardedId: string, scorePlayer1: number, scorePlayer2: number) => ({
    action: "POINT" as const,
    playerAwardedId,
    scorePlayer1,
    scorePlayer2,
  });

  it("keeps the lead player serving first", () => {
    assert.equal(getDoublesServerId(doubles, "p1", []), "p1");
  });

  it("passes the service to the partner after the team wins a point", () => {
    const server = getDoublesServerId(doubles, "p1", [point("p1", 1, 0)]);
    assert.equal(server, "p3");
  });

  it("changes the serving team after two points", () => {
    const server = getDoublesServerId(doubles, "p1", [
      point("p1", 1, 0),
      point("p2", 1, 1),
    ]);
    assert.equal(server, "p2");
  });

  it("ignores undone points", () => {
    const server = getDoublesServerId(doubles, "p1", [
      { ...point("p1", 1, 0), undoneAt: new Date() },
    ]);
    assert.equal(server, "p1");
  });

  it("changes the service after every point once deuce is reached", () => {
    const points = Array.from({ length: 20 }, (_, index) =>
      point(index % 2 === 0 ? "p1" : "p2", 10 + Math.ceil(index / 2), 10 + Math.floor(index / 2)),
    );
    const serverAtDeuce = getDoublesServerId(doubles, "p1", points);
    const serverAfterDeuce = getDoublesServerId(doubles, "p1", [
      ...points,
      point("p1", 21, 20),
    ]);
    assert.notEqual(serverAtDeuce, serverAfterDeuce);
  });

  it("opens the next game with the other team", () => {
    assert.equal(getDoublesFirstServerForNextGame(doubles, "p1"), "p2");
    assert.equal(getDoublesFirstServerForNextGame(doubles, "p2"), "p1");
  });
});
