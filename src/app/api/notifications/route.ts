import { NextResponse } from "next/server";

import { requireUserApi, userErrorResponse } from "@/lib/engagement/api";
import { listUserNotifications } from "@/lib/services/notifications";

export async function GET(request: Request) {
  const auth = await requireUserApi();
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const page = Number.parseInt(url.searchParams.get("page") ?? "1", 10);
  const onlyUnread = url.searchParams.get("unread") === "true";

  try {
    const result = await listUserNotifications(auth.userId, {
      page: Number.isFinite(page) && page > 0 ? page : 1,
      onlyUnread,
    });
    return NextResponse.json(result);
  } catch (error) {
    return userErrorResponse(error, "Unable to load your notifications.");
  }
}
