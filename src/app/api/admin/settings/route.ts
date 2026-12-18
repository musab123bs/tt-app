import { NextResponse } from "next/server";

import { recordAudit } from "@/lib/admin/audit";
import { adminErrorResponse, requireAdminApi } from "@/lib/admin/api";
import {
  getPlatformSettings,
  platformSettingsSchema,
  savePlatformSettings,
} from "@/lib/admin/platform-settings";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    return NextResponse.json({ settings: await getPlatformSettings() });
  } catch (error) {
    return adminErrorResponse(error, "Unable to load platform settings.");
  }
}

export async function PUT(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = platformSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check the platform settings." },
      { status: 400 },
    );
  }

  try {
    const previous = await getPlatformSettings();
    const saved = await savePlatformSettings(parsed.data);
    await recordAudit({
      adminId: auth.adminId,
      action: "PLATFORM_SETTINGS_UPDATED",
      targetType: "SYSTEM_SETTING",
      targetId: "platform.settings",
      previousValue: JSON.stringify(previous),
      newValue: JSON.stringify(saved),
      reason: "Platform settings updated by administrator.",
    });
    return NextResponse.json({ settings: saved });
  } catch (error) {
    return adminErrorResponse(error, "Unable to save platform settings.");
  }
}
