import { NextResponse } from "next/server";

import { requireUserApi, userErrorResponse } from "@/lib/engagement/api";
import { listAnnouncements } from "@/lib/services/announcements";

export async function GET() {
  const auth = await requireUserApi();
  if (!auth.ok) return auth.response;

  try {
    const announcements = await listAnnouncements();
    return NextResponse.json({ announcements });
  } catch (error) {
    return userErrorResponse(error, "Unable to load announcements.");
  }
}
