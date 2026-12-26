import { NextResponse } from "next/server";

import { requireUserApi, userErrorResponse } from "@/lib/engagement/api";
import { assertNotRestricted } from "@/lib/admin/moderation";
import { readJson } from "@/lib/matches/api";
import { createChallenge, listChallenges } from "@/lib/services/challenges";

export async function GET() {
  const auth = await requireUserApi();
  if (!auth.ok) return auth.response;

  try {
    const result = await listChallenges(auth.userId);
    return NextResponse.json(result);
  } catch (error) {
    return userErrorResponse(error, "Unable to load your challenges.");
  }
}

export async function POST(request: Request) {
  const auth = await requireUserApi();
  if (!auth.ok) return auth.response;

  const restriction = await assertNotRestricted(auth.userId, "Sending a challenge");
  if (!restriction.allowed) {
    return NextResponse.json({ error: restriction.reason }, { status: 403 });
  }

  let payload: unknown;
  try {
    payload = await readJson(request);
  } catch (error) {
    return userErrorResponse(error, "Unable to read the request.");
  }

  const data = (payload ?? {}) as { playerId?: unknown; message?: unknown };
  const targetId = typeof data.playerId === "string" ? data.playerId : "";
  const message = typeof data.message === "string" ? data.message : null;

  if (!targetId) {
    return NextResponse.json({ error: "Choose a player to challenge." }, { status: 400 });
  }

  if (message && message.length > 280) {
    return NextResponse.json({ error: "Keep the message under 280 characters." }, { status: 400 });
  }

  try {
    const result = await createChallenge(auth.userId, targetId, message);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true, challengeId: result.challenge.id }, { status: 201 });
  } catch (error) {
    return userErrorResponse(error, "Unable to send the challenge.");
  }
}
