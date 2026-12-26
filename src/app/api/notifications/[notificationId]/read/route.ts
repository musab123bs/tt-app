import { NextResponse } from "next/server";

import { requireUserApi, userErrorResponse } from "@/lib/engagement/api";
import { markNotificationRead } from "@/lib/services/notifications";

export async function POST(
  _request: Request,
  context: { params: Promise<{ notificationId: string }> },
) {
  const auth = await requireUserApi();
  if (!auth.ok) return auth.response;

  const { notificationId } = await context.params;

  try {
    const updated = await markNotificationRead(auth.userId, notificationId);
    if (!updated) {
      return NextResponse.json({ error: "Notification not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return userErrorResponse(error, "Unable to update the notification.");
  }
}
