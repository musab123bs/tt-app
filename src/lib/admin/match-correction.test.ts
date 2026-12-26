import assert from "node:assert/strict";
import test from "node:test";

import { validateMatchCorrection } from "./match-correction.ts";

const target = { player1Id: "p1", player2Id: "p2", bestOf: 5 };

test("a valid best-of-five correction resolves the winner", () => {
  const check = validateMatchCorrection(target, {
    winnerId: "p1",
    player1GamesWon: 3,
    player2GamesWon: 1,
    player1TotalPoints: 60,
    player2TotalPoints: 45,
  });

  assert.equal(check.ok, true);
  if (check.ok) {
    assert.equal(check.winnerId, "p1");
    assert.equal(check.loserId, "p2");
    assert.equal(check.winnerSide, 1);
  }
});

test("a correction where player two wins resolves the other side", () => {
  const check = validateMatchCorrection(target, {
    winnerId: "p2",
    player1GamesWon: 1,
    player2GamesWon: 3,
    player1TotalPoints: 40,
    player2TotalPoints: 55,
  });

  assert.equal(check.ok, true);
  if (check.ok) {
    assert.equal(check.winnerId, "p2");
    assert.equal(check.loserId, "p1");
    assert.equal(check.winnerSide, 2);
  }
});

test("a correction cannot award a win to somebody who did not play", () => {
  const check = validateMatchCorrection(target, {
    winnerId: "someone-else",
    player1GamesWon: 3,
    player2GamesWon: 0,
    player1TotalPoints: 30,
    player2TotalPoints: 0,
  });

  assert.equal(check.ok, false);
  if (!check.ok) assert.match(check.message, /one of the players/);
});

test("a correction cannot exceed the games needed to win the format", () => {
  const check = validateMatchCorrection(target, {
    winnerId: "p1",
    player1GamesWon: 4,
    player2GamesWon: 0,
    player1TotalPoints: 40,
    player2TotalPoints: 0,
  });

  assert.equal(check.ok, false);
  if (!check.ok) assert.match(check.message, /at most 3 games/);
});

test("a correction must produce a decided match", () => {
  const check = validateMatchCorrection(target, {
    winnerId: "p1",
    player1GamesWon: 1,
    player2GamesWon: 1,
    player1TotalPoints: 20,
    player2TotalPoints: 20,
  });

  assert.equal(check.ok, false);
  if (!check.ok) assert.match(check.message, /does not decide a winner/);
});

test("a correction cannot record negative points", () => {
  const check = validateMatchCorrection(target, {
    winnerId: "p1",
    player1GamesWon: 3,
    player2GamesWon: 0,
    player1TotalPoints: -5,
    player2TotalPoints: 0,
  });

  assert.equal(check.ok, false);
  if (!check.ok) assert.match(check.message, /negative/);
});

test("best-of-three corrections are validated against their own format", () => {
  const bestOfThree = { player1Id: "p1", player2Id: "p2", bestOf: 3 };

  const valid = validateMatchCorrection(bestOfThree, {
    winnerId: "p1",
    player1GamesWon: 2,
    player2GamesWon: 0,
    player1TotalPoints: 25,
    player2TotalPoints: 10,
  });
  assert.equal(valid.ok, true);

  const invalid = validateMatchCorrection(bestOfThree, {
    winnerId: "p1",
    player1GamesWon: 3,
    player2GamesWon: 0,
    player1TotalPoints: 35,
    player2TotalPoints: 10,
  });
  assert.equal(invalid.ok, false);
  if (!invalid.ok) assert.match(invalid.message, /at most 2 games/);
});

const doublesTarget = {
  player1Id: "p1",
  player2Id: "p2",
  player3Id: "p3",
  player4Id: "p4",
  bestOf: 5,
};

test("a doubles correction accepts a partner as the winner and stores the team lead", () => {
  const check = validateMatchCorrection(doublesTarget, {
    winnerId: "p3",
    player1GamesWon: 3,
    player2GamesWon: 1,
    player1TotalPoints: 60,
    player2TotalPoints: 45,
  });

  assert.equal(check.ok, true);
  if (check.ok) {
    assert.equal(check.winnerSide, 1);
    assert.equal(check.winnerId, "p1");
    assert.equal(check.loserId, "p2");
  }
});

test("a doubles correction accepts the opposing partner as the winner", () => {
  const check = validateMatchCorrection(doublesTarget, {
    winnerId: "p4",
    player1GamesWon: 1,
    player2GamesWon: 3,
    player1TotalPoints: 40,
    player2TotalPoints: 55,
  });

  assert.equal(check.ok, true);
  if (check.ok) {
    assert.equal(check.winnerSide, 2);
    assert.equal(check.winnerId, "p2");
    assert.equal(check.loserId, "p1");
  }
});

test("a doubles correction cannot award a win to a player who was not on a team", () => {
  const check = validateMatchCorrection(doublesTarget, {
    winnerId: "stranger",
    player1GamesWon: 3,
    player2GamesWon: 0,
    player1TotalPoints: 30,
    player2TotalPoints: 0,
  });

  assert.equal(check.ok, false);
  if (!check.ok) assert.match(check.message, /one of the players/);
});
