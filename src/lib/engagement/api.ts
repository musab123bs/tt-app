import { NextResponse } from "next/server";

import { getCurrentSession } from "@/lib/session";

export type UserApiError = { error: string; status: number };

/**
 * Resolves the signed in player for user facing API routes. The session is
 * always resolved on the server; no route trusts a client supplied user id.
 */
export async function requireUserApi(): Promise<
  { ok: true; userId: string } | { ok: false; response: NextResponse<{ error: string }> }
> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Sign in to continue." }, { status: 401 }),
    };
  }

  return { ok: true, userId: session.user.id };
}

export function userErrorResponse(error: unknown, fallback: string): NextResponse<{ error: string }> {
  const status = typeof (error as { status?: unknown })?.status === "number" ? (error as { status: number }).status : 500;
  const message = error instanceof Error ? error.message : fallback;
  return NextResponse.json({ error: message }, { status });
}
