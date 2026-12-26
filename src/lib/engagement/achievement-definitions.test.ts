import assert from "node:assert/strict";
import test from "node:test";

import {
  ACHIEVEMENT_DEFINITIONS,
  achievementProgress,
  getAchievementDefinition,
  metricValue,
  type AchievementStats,
} from "./achievement-definitions.ts";

const stats = (overrides: Partial<AchievementStats> = {}): AchievementStats => ({
  wins: 0,
  matches: 0,
  streak: 0,
  points: 0,
  tournaments: 0,
  following: 0,
  followers: 0,
  ...overrides,
});

test("every achievement has a unique code and a positive target", () => {
  const codes = new Set<string>();
  for (const definition of ACHIEVEMENT_DEFINITIONS) {
    assert.equal(codes.has(definition.code), false, `duplicate code ${definition.code}`);
    codes.add(definition.code);
    assert.ok(definition.targetValue > 0);
    assert.ok(definition.name.length > 0);
    assert.ok(definition.description.length > 0);
  }
});

test("definitions can be looked up by code", () => {
  assert.equal(getAchievementDefinition("FIRST_WIN")?.targetValue, 1);
  assert.equal(getAchievementDefinition("MISSING"), undefined);
});

test("progress is capped at the target value", () => {
  const definition = getAchievementDefinition("TEN_WINS")!;
  const result = achievementProgress(definition, stats({ wins: 25 }));
  assert.equal(result.progress, 10);
  assert.equal(result.unlocked, true);
});

test("an achievement is not unlocked below the target", () => {
  const definition = getAchievementDefinition("TEN_WINS")!;
  const result = achievementProgress(definition, stats({ wins: 9 }));
  assert.equal(result.progress, 9);
  assert.equal(result.unlocked, false);
});

test("progress never goes below zero", () => {
  const definition = getAchievementDefinition("TEN_WINS")!;
  const result = achievementProgress(definition, stats({ wins: -5 }));
  assert.equal(result.progress, 0);
  assert.equal(result.unlocked, false);
});

test("metric values are read from the real stats", () => {
  const values = stats({ wins: 3, followers: 4, following: 5 });
  assert.equal(metricValue(values, "wins"), 3);
  assert.equal(metricValue(values, "followers"), 4);
  assert.equal(metricValue(values, "following"), 5);
});

test("unlocking is a pure function of the stats, so repeated evaluation is stable", () => {
  const definition = getAchievementDefinition("FIVE_WIN_STREAK")!;
  const current = stats({ streak: 5 });
  const first = achievementProgress(definition, current);
  const second = achievementProgress(definition, current);
  assert.deepEqual(first, second);
  assert.equal(first.unlocked, true);
});
