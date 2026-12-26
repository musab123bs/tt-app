import { NextResponse } from "next/server";

import { requireUserApi, userErrorResponse } from "@/lib/engagement/api";
import { getActivityFeed } from "@/lib/services/social";

export async function GET(request: Request) {
  const auth = await requireUserApi();
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const page = Number.parseInt(url.searchParams.get("page") ?? "1", 10);
  const playerId = url.searchParams.get("playerId") ?? undefined;

  try {
    const result = await getActivityFeed(auth.userId, {
      page: Number.isFinite(page) && page > 0 ? page : 1,
      playerId,
    });
    return NextResponse.json(result);
  } catch (error) {
    return userErrorResponse(error, "Unable to load your feed.");
  }
}
