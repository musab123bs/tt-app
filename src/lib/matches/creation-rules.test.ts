import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isMatchFormat,
  requiredGamesForBestOf,
  validateMatchCreation,
} from "./creation-rules.ts";

const now = new Date("2026-03-10T10:00:00.000Z");

describe("match creation rules", () => {
  it("rejects a self match", () => {
    const result = validateMatchCreation(
      {
        actorId: "player-1",
        opponentId: "player-1",
        bestOf: 5,
        scheduledAt: "2026-03-11T10:00:00.000Z",
      },
      now,
    );

    assert.equal(result.ok, false);
  });

  it("rejects an unsupported format", () => {
    const result = validateMatchCreation(
      {
        actorId: "player-1",
        opponentId: "player-2",
        bestOf: 4,
        scheduledAt: "2026-03-11T10:00:00.000Z",
      },
      now,
    );

    assert.equal(result.ok, false);
  });

  it("rejects an invalid date", () => {
    const result = validateMatchCreation(
      {
        actorId: "player-1",
        opponentId: "player-2",
        bestOf: 5,
        scheduledAt: "not-a-date",
      },
      now,
    );

    assert.equal(result.ok, false);
  });

  it("rejects a date far in the past", () => {
    const result = validateMatchCreation(
      {
        actorId: "player-1",
        opponentId: "player-2",
        bestOf: 5,
        scheduledAt: "2026-03-01T10:00:00.000Z",
      },
      now,
    );

    assert.equal(result.ok, false);
  });

  it("rejects a date more than a year ahead", () => {
    const result = validateMatchCreation(
      {
        actorId: "player-1",
        opponentId: "player-2",
        bestOf: 5,
        scheduledAt: "2027-04-01T10:00:00.000Z",
      },
      now,
    );

    assert.equal(result.ok, false);
  });

  it("accepts a valid scheduled match", () => {
    const result = validateMatchCreation(
      {
        actorId: "player-1",
        opponentId: "player-2",
        bestOf: 5,
        scheduledAt: "2026-03-11T10:00:00.000Z",
      },
      now,
    );

    assert.equal(result.ok, true);
  });

  it("knows the supported formats", () => {
    assert.equal(isMatchFormat(3), true);
    assert.equal(isMatchFormat(5), true);
    assert.equal(isMatchFormat(7), true);
    assert.equal(isMatchFormat(4), false);
  });

  it("computes the games needed to win", () => {
    assert.equal(requiredGamesForBestOf(3), 2);
    assert.equal(requiredGamesForBestOf(5), 3);
    assert.equal(requiredGamesForBestOf(7), 4);
  });

  it("rejects a doubles match without both partners", () => {
    const result = validateMatchCreation(
      {
        actorId: "player-1",
        opponentId: "player-2",
        matchType: "DOUBLES",
        partnerId: "player-3",
        bestOf: 5,
        scheduledAt: "2026-03-11T10:00:00.000Z",
      },
      now,
    );

    assert.equal(result.ok, false);
    if (!result.ok) assert.match(result.error, /partner/);
  });

  it("rejects a doubles match where the same player is picked twice", () => {
    const result = validateMatchCreation(
      {
        actorId: "player-1",
        opponentId: "player-2",
        matchType: "DOUBLES",
        partnerId: "player-3",
        opponentPartnerId: "player-3",
        bestOf: 5,
        scheduledAt: "2026-03-11T10:00:00.000Z",
      },
      now,
    );

    assert.equal(result.ok, false);
    if (!result.ok) assert.match(result.error, /different/);
  });

  it("rejects a doubles match where the creator plays against themselves", () => {
    const result = validateMatchCreation(
      {
        actorId: "player-1",
        opponentId: "player-2",
        matchType: "DOUBLES",
        partnerId: "player-3",
        opponentPartnerId: "player-1",
        bestOf: 5,
        scheduledAt: "2026-03-11T10:00:00.000Z",
      },
      now,
    );

    assert.equal(result.ok, false);
  });

  it("accepts a valid doubles match", () => {
    const result = validateMatchCreation(
      {
        actorId: "player-1",
        opponentId: "player-2",
        matchType: "DOUBLES",
        partnerId: "player-3",
        opponentPartnerId: "player-4",
        bestOf: 5,
        scheduledAt: "2026-03-11T10:00:00.000Z",
      },
      now,
    );

    assert.equal(result.ok, true);
  });
});
