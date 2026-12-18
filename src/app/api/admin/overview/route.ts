import { NextResponse } from "next/server";

import { adminErrorResponse, requireAdminApi } from "@/lib/admin/api";
import { getAdminOverview } from "@/lib/services/admin/overview";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    return NextResponse.json({ overview: await getAdminOverview() });
  } catch (error) {
    return adminErrorResponse(error, "Unable to load the admin overview.");
  }
}
