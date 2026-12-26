export const NOTIFICATION_CATEGORIES = [
  "MATCH",
  "TOURNAMENT",
  "CHALLENGE",
  "FOLLOW",
  "ACHIEVEMENT",
  "ANNOUNCEMENT",
  "MODERATION",
  "REPORT",
] as const;

export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

export type NotificationCategorySettings = Record<NotificationCategory, boolean>;

/**
 * Categories a player can never mute. Moderation and report updates always
 * reach the affected player, otherwise a player could be suspended or a
 * report could be closed without them ever being told.
 */
export const MANDATORY_CATEGORIES: readonly NotificationCategory[] = ["MODERATION", "REPORT"];

export function defaultNotificationCategories(): NotificationCategorySettings {
  const settings = {} as NotificationCategorySettings;
  for (const category of NOTIFICATION_CATEGORIES) {
    settings[category] = true;
  }
  return settings;
}

export function isNotificationCategory(value: unknown): value is NotificationCategory {
  return typeof value === "string" && (NOTIFICATION_CATEGORIES as readonly string[]).includes(value);
}

/**
 * Normalises an arbitrary stored or submitted category map. Unknown keys are
 * dropped and missing keys fall back to the default (enabled), so a partial
 * payload never silently disables notifications.
 */
export function normalizeNotificationCategories(
  input: unknown,
): NotificationCategorySettings {
  const settings = defaultNotificationCategories();
  if (!input || typeof input !== "object") return settings;

  const record = input as Record<string, unknown>;
  for (const category of NOTIFICATION_CATEGORIES) {
    if (typeof record[category] === "boolean") {
      settings[category] = record[category];
    }
  }

  for (const mandatory of MANDATORY_CATEGORIES) {
    settings[mandatory] = true;
  }

  return settings;
}

export function isCategoryEnabled(
  settings: NotificationCategorySettings,
  category: NotificationCategory,
): boolean {
  if (MANDATORY_CATEGORIES.includes(category)) return true;
  return settings[category] !== false;
}
