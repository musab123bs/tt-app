import { NextResponse } from "next/server";

import { adminErrorResponse, requireAdminApi } from "@/lib/admin/api";
import { listNotifications } from "@/lib/admin/notifications";

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const onlyUnread = url.searchParams.get("unread") === "true";

  try {
    return NextResponse.json({ notifications: await listNotifications({ onlyUnread }) });
  } catch (error) {
    return adminErrorResponse(error, "Unable to load notifications.");
  }
}
