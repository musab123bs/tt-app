import { NextResponse } from "next/server";

import { adminErrorResponse, parsePage, requireAdminApi } from "@/lib/admin/api";
import { listUsers } from "@/lib/services/admin/users";

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  try {
    const result = await listUsers({
      search: url.searchParams.get("q") ?? undefined,
      role: url.searchParams.get("role") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      page: parsePage(url.searchParams.get("page")),
    });
    return NextResponse.json(result);
  } catch (error) {
    return adminErrorResponse(error, "Unable to load users.");
  }
}
