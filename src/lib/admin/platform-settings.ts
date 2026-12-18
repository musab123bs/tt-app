import "server-only";

import { z } from "zod";

import { getPrismaClient } from "@/lib/prisma";

/**
 * Platform settings are stored as key/value rows in the existing
 * `SystemSetting` table. Each key maps to a validated schema so a malformed
 * value can never be persisted and existing records can never be invalidated
 * by a settings change (all settings are advisory defaults).
 */
const settingSchema = z.object({
  general: z.object({
    platformName: z.string().trim().min(2).max(120),
    platformDescription: z.string().trim().max(500),
    supportEmail: z.string().trim().email().max(200),
    defaultTimezone: z.string().trim().min(1).max(80),
    logoUrl: z.string().trim().max(500),
  }),
  player: z.object({
    allowedProfileFields: z.array(z.enum(["bio", "country", "city", "clubName", "playingHand", "playingStyle", "level", "dateOfBirth"])).min(1),
    levelOptions: z.array(z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "PROFESSIONAL"])).min(1),
    profileVisibilityDefault: z.boolean(),
  }),
  match: z.object({
    defaultBestOf: z.union([z.literal(3), z.literal(5), z.literal(7)]),
    availableBestOf: z.array(z.union([z.literal(3), z.literal(5), z.literal(7)])).min(1),
  }),
  tournament: z.object({
    availableFormats: z.array(z.enum(["SINGLE_ELIMINATION", "ROUND_ROBIN"])).min(1),
    defaultRegistrationRequiresApproval: z.boolean(),
    defaultMinParticipants: z.number().int().min(2).max(256),
    defaultMaxParticipants: z.number().int().min(2).max(256),
    defaultBestOf: z.union([z.literal(3), z.literal(5), z.literal(7)]),
  }),
  ranking: z.object({
    minimumCompletedMatches: z.number().int().min(0).max(1000),
    tieBreakOrder: z
      .array(z.enum(["MATCH_WIN_PERCENTAGE", "HEAD_TO_HEAD", "GAME_DIFFERENCE", "POINT_DIFFERENCE"]))
      .min(1),
  }),
});

export type PlatformSettings = z.infer<typeof settingSchema>;

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  general: {
    platformName: "Table Tennis Analytics",
    platformDescription: "Player records, match results and statistics for table tennis players.",
    supportEmail: "support@tabletennis.local",
    defaultTimezone: "Asia/Karachi",
    logoUrl: "",
  },
  player: {
    allowedProfileFields: ["bio", "country", "city", "clubName", "playingHand", "playingStyle", "level", "dateOfBirth"],
    levelOptions: ["BEGINNER", "INTERMEDIATE", "ADVANCED", "PROFESSIONAL"],
    profileVisibilityDefault: true,
  },
  match: {
    defaultBestOf: 5,
    availableBestOf: [3, 5, 7],
  },
  tournament: {
    availableFormats: ["SINGLE_ELIMINATION", "ROUND_ROBIN"],
    defaultRegistrationRequiresApproval: false,
    defaultMinParticipants: 2,
    defaultMaxParticipants: 64,
    defaultBestOf: 5,
  },
  ranking: {
    minimumCompletedMatches: 5,
    tieBreakOrder: ["MATCH_WIN_PERCENTAGE", "HEAD_TO_HEAD", "GAME_DIFFERENCE", "POINT_DIFFERENCE"],
  },
};

const SETTINGS_KEY = "platform.settings";

export const platformSettingsSchema = settingSchema;

export function validatePlatformSettings(input: unknown): PlatformSettings {
  return settingSchema.parse(input);
}

export async function getPlatformSettings(): Promise<PlatformSettings> {
  const prisma = getPrismaClient();
  if (!prisma) return DEFAULT_PLATFORM_SETTINGS;

  const row = await prisma.systemSetting.findUnique({ where: { key: SETTINGS_KEY } });
  if (!row?.value) return DEFAULT_PLATFORM_SETTINGS;

  try {
    const parsed = settingSchema.safeParse(JSON.parse(row.value));
    if (parsed.success) return parsed.data;
  } catch {
    // Fall through to defaults when the stored value is unreadable.
  }
  return DEFAULT_PLATFORM_SETTINGS;
}

export async function savePlatformSettings(settings: PlatformSettings): Promise<PlatformSettings> {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  const value = JSON.stringify(settings);
  await prisma.systemSetting.upsert({
    where: { key: SETTINGS_KEY },
    create: { key: SETTINGS_KEY, value },
    update: { value },
  });
  return settings;
}
