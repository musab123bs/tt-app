import { NextResponse } from "next/server";

import { adminErrorResponse, parsePage, requireAdminApi } from "@/lib/admin/api";
import { listPlayers } from "@/lib/services/admin/players";

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  try {
    const result = await listPlayers({
      search: url.searchParams.get("q") ?? undefined,
      level: url.searchParams.get("level") ?? undefined,
      page: parsePage(url.searchParams.get("page")),
    });
    return NextResponse.json(result);
  } catch (error) {
    return adminErrorResponse(error, "Unable to load players.");
  }
}
