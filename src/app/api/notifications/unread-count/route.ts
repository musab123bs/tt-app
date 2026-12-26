import { NextResponse } from "next/server";

import { requireUserApi, userErrorResponse } from "@/lib/engagement/api";
import { unreadNotificationCount } from "@/lib/services/notifications";

export async function GET() {
  const auth = await requireUserApi();
  if (!auth.ok) return auth.response;

  try {
    const count = await unreadNotificationCount(auth.userId);
    return NextResponse.json({ count });
  } catch (error) {
    return userErrorResponse(error, "Unable to load your notifications.");
  }
}
