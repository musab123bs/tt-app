import "server-only";

import { getPrismaClient } from "@/lib/prisma";
import {
  DEFAULT_PLATFORM_SETTINGS,
  parseStoredPlatformSettings,
  platformSettingsSchema,
  validatePlatformSettings,
  type PlatformSettings,
} from "@/lib/admin/platform-settings-schema";

export { DEFAULT_PLATFORM_SETTINGS, platformSettingsSchema, validatePlatformSettings };
export type { PlatformSettings };

const SETTINGS_KEY = "platform.settings";

export async function getPlatformSettings(): Promise<PlatformSettings> {
  const prisma = getPrismaClient();
  if (!prisma) return DEFAULT_PLATFORM_SETTINGS;

  const row = await prisma.systemSetting.findUnique({ where: { key: SETTINGS_KEY } });
  return parseStoredPlatformSettings(row?.value);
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
