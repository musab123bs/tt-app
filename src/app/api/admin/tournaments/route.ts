import { NextResponse } from "next/server";

import { adminErrorResponse, parsePage, requireAdminApi } from "@/lib/admin/api";
import { listTournaments } from "@/lib/services/admin/tournaments";

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  try {
    const result = await listTournaments({
      search: url.searchParams.get("q") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      format: url.searchParams.get("format") ?? undefined,
      page: parsePage(url.searchParams.get("page")),
    });
    return NextResponse.json(result);
  } catch (error) {
    return adminErrorResponse(error, "Unable to load tournaments.");
  }
}
