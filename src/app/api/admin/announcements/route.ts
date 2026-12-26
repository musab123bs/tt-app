import { NextResponse } from "next/server";

import { adminErrorResponse, requireAdminApi } from "@/lib/admin/api";
import { recordAudit } from "@/lib/admin/audit";
import { readJson } from "@/lib/matches/api";
import { listAnnouncements, publishAnnouncement } from "@/lib/services/announcements";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const announcements = await listAnnouncements({ includeExpired: true });
    return NextResponse.json({ announcements });
  } catch (error) {
    return adminErrorResponse(error, "Unable to load announcements.");
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  let payload: unknown;
  try {
    payload = await readJson(request);
  } catch (error) {
    return adminErrorResponse(error, "Unable to read the announcement.");
  }

  const data = (payload ?? {}) as { title?: unknown; body?: unknown; expiresAt?: unknown };

  const title = typeof data.title === "string" ? data.title.trim() : "";
  const body = typeof data.body === "string" ? data.body.trim() : "";

  if (title.length < 3) {
    return NextResponse.json({ error: "Give the announcement a title of at least 3 characters." }, { status: 400 });
  }

  if (body.length < 10) {
    return NextResponse.json(
      { error: "Write at least 10 characters so players know what this announcement says." },
      { status: 400 },
    );
  }

  let expiresAt: Date | null = null;
  if (typeof data.expiresAt === "string" && data.expiresAt.trim()) {
    const parsed = new Date(data.expiresAt);
    if (Number.isNaN(parsed.getTime())) {
      return NextResponse.json({ error: "Choose a valid expiry date." }, { status: 400 });
    }
    expiresAt = parsed;
  }

  try {
    const announcement = await publishAnnouncement({
      adminId: auth.adminId,
      title,
      body,
      expiresAt,
    });

    await recordAudit({
      adminId: auth.adminId,
      action: "ANNOUNCEMENT_PUBLISHED",
      targetType: "ANNOUNCEMENT",
      targetId: announcement.id,
      newValue: title,
      metadata: { expiresAt: expiresAt?.toISOString() ?? null },
    });

    return NextResponse.json({ announcement }, { status: 201 });
  } catch (error) {
    return adminErrorResponse(error, "Unable to publish the announcement.");
  }
}
