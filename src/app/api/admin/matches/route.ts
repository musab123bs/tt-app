import { NextResponse } from "next/server";

import { adminErrorResponse, parsePage, requireAdminApi } from "@/lib/admin/api";
import { listMatches } from "@/lib/services/admin/matches";

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  try {
    const result = await listMatches({
      search: url.searchParams.get("q") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      reviewState: url.searchParams.get("reviewState") ?? undefined,
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
      page: parsePage(url.searchParams.get("page")),
    });
    return NextResponse.json(result);
  } catch (error) {
    return adminErrorResponse(error, "Unable to load matches.");
  }
}
