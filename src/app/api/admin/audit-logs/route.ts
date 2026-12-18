import { NextResponse } from "next/server";

import { adminErrorResponse, parsePage, requireAdminApi } from "@/lib/admin/api";
import { listAuditLogs, type AuditAction } from "@/lib/admin/audit";

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  try {
    const result = await listAuditLogs({
      action: (url.searchParams.get("action") ?? "ALL") as AuditAction | "ALL",
      targetType: url.searchParams.get("targetType") ?? undefined,
      page: parsePage(url.searchParams.get("page")),
    });
    return NextResponse.json(result);
  } catch (error) {
    return adminErrorResponse(error, "Unable to load audit logs.");
  }
}
