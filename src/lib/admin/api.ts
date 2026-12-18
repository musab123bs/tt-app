import { NextResponse } from "next/server";

import { getAdminIdentity } from "@/lib/admin/authorization";

export type AdminApiError = { error: string; status: number };

/**
 * Resolves the caller into an admin identity for API routes. Returns a
 * response instead of throwing so every admin route can protect itself the
 * same way, independent of any frontend check.
 */
export async function requireAdminApi(): Promise<
  { ok: true; adminId: string } | { ok: false; response: NextResponse<{ error: string }> }
> {
  const admin = await getAdminIdentity();
  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Administrator access is required." }, { status: 403 }),
    };
  }
  return { ok: true, adminId: admin.id };
}

export function adminErrorResponse(error: unknown, fallback: string): NextResponse<{ error: string }> {
  const status = typeof (error as { status?: unknown })?.status === "number" ? (error as { status: number }).status : 500;
  const message = error instanceof Error ? error.message : fallback;
  return NextResponse.json({ error: message }, { status });
}

export function parsePage(value: string | null): number {
  const parsed = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}
