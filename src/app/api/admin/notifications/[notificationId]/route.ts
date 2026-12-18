import { NextResponse } from "next/server";

import { adminErrorResponse, requireAdminApi } from "@/lib/admin/api";
import { markNotificationRead } from "@/lib/admin/notifications";

export async function POST(_request: Request, context: { params: Promise<{ notificationId: string }> }) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { notificationId } = await context.params;

  try {
    await markNotificationRead(notificationId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return adminErrorResponse(error, "Unable to update this notification.");
  }
}
