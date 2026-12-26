import { NextResponse } from "next/server";

import { requireUserApi, userErrorResponse } from "@/lib/engagement/api";
import { markAllNotificationsRead } from "@/lib/services/notifications";

export async function POST() {
  const auth = await requireUserApi();
  if (!auth.ok) return auth.response;

  try {
    const updated = await markAllNotificationsRead(auth.userId);
    return NextResponse.json({ ok: true, updated });
  } catch (error) {
    return userErrorResponse(error, "Unable to update your notifications.");
  }
}
