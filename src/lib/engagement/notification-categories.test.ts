import assert from "node:assert/strict";
import test from "node:test";

import {
  MANDATORY_CATEGORIES,
  NOTIFICATION_CATEGORIES,
  defaultNotificationCategories,
  isCategoryEnabled,
  isNotificationCategory,
  normalizeNotificationCategories,
} from "./notification-categories.ts";

test("default categories enable every category", () => {
  const defaults = defaultNotificationCategories();
  assert.equal(Object.keys(defaults).length, NOTIFICATION_CATEGORIES.length);
  for (const category of NOTIFICATION_CATEGORIES) {
    assert.equal(defaults[category], true);
  }
});

test("unknown categories are rejected", () => {
  assert.equal(isNotificationCategory("MATCH"), true);
  assert.equal(isNotificationCategory("NOT_A_CATEGORY"), false);
  assert.equal(isNotificationCategory(42), false);
});

test("normalizing drops unknown keys and keeps known values", () => {
  const normalized = normalizeNotificationCategories({ MATCH: false, BOGUS: true });
  assert.equal(normalized.MATCH, false);
  assert.equal(normalized.TOURNAMENT, true);
  assert.equal("BOGUS" in normalized, false);
});

test("normalizing a non object falls back to the defaults", () => {
  assert.deepEqual(normalizeNotificationCategories(null), defaultNotificationCategories());
  assert.deepEqual(normalizeNotificationCategories("MATCH"), defaultNotificationCategories());
});

test("moderation and report categories can never be muted", () => {
  const normalized = normalizeNotificationCategories({ MODERATION: false, REPORT: false });
  for (const mandatory of MANDATORY_CATEGORIES) {
    assert.equal(normalized[mandatory], true);
  }
  assert.equal(isCategoryEnabled(normalized, "MODERATION"), true);
  assert.equal(isCategoryEnabled(normalized, "REPORT"), true);
});

test("optional categories respect the stored preference", () => {
  const normalized = normalizeNotificationCategories({ FOLLOW: false });
  assert.equal(isCategoryEnabled(normalized, "FOLLOW"), false);
  assert.equal(isCategoryEnabled(normalized, "MATCH"), true);
});
