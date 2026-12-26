import assert from "node:assert/strict";
import test from "node:test";

import {
  DEFAULT_PLATFORM_SETTINGS,
  parseStoredPlatformSettings,
  platformSettingsSchema,
  validatePlatformSettings,
} from "./platform-settings-schema.ts";

test("the default settings satisfy the schema", () => {
  const parsed = validatePlatformSettings(DEFAULT_PLATFORM_SETTINGS);
  assert.equal(parsed.general.platformName, DEFAULT_PLATFORM_SETTINGS.general.platformName);
});

test("an invalid support email is rejected", () => {
  const result = platformSettingsSchema.safeParse({
    ...DEFAULT_PLATFORM_SETTINGS,
    general: { ...DEFAULT_PLATFORM_SETTINGS.general, supportEmail: "not-an-email" },
  });
  assert.equal(result.success, false);
});

test("an out of range ranking minimum is rejected", () => {
  const result = platformSettingsSchema.safeParse({
    ...DEFAULT_PLATFORM_SETTINGS,
    ranking: { ...DEFAULT_PLATFORM_SETTINGS.ranking, minimumCompletedMatches: 5000 },
  });
  assert.equal(result.success, false);
});

test("an unsupported best-of value is rejected", () => {
  const result = platformSettingsSchema.safeParse({
    ...DEFAULT_PLATFORM_SETTINGS,
    match: { defaultBestOf: 11, availableBestOf: [3, 5, 7] },
  });
  assert.equal(result.success, false);
});

test("a missing section is rejected", () => {
  const result = platformSettingsSchema.safeParse({
    general: DEFAULT_PLATFORM_SETTINGS.general,
  });
  assert.equal(result.success, false);
});

test("stored settings are parsed back from JSON", () => {
  const stored = JSON.stringify(DEFAULT_PLATFORM_SETTINGS);
  const parsed = parseStoredPlatformSettings(stored);
  assert.deepEqual(parsed, DEFAULT_PLATFORM_SETTINGS);
});

test("unreadable stored settings fall back to the defaults", () => {
  assert.deepEqual(parseStoredPlatformSettings("not json"), DEFAULT_PLATFORM_SETTINGS);
  assert.deepEqual(parseStoredPlatformSettings(null), DEFAULT_PLATFORM_SETTINGS);
  assert.deepEqual(parseStoredPlatformSettings(undefined), DEFAULT_PLATFORM_SETTINGS);
});

test("stored settings with an invalid shape fall back to the defaults", () => {
  assert.deepEqual(parseStoredPlatformSettings(JSON.stringify({ general: {} })), DEFAULT_PLATFORM_SETTINGS);
});
