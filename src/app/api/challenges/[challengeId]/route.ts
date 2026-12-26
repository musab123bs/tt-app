import { NextResponse } from "next/server";

import { requireUserApi, userErrorResponse } from "@/lib/engagement/api";
import { assertNotRestricted } from "@/lib/admin/moderation";
import { readJson } from "@/lib/matches/api";
import { respondToChallenge } from "@/lib/services/challenges";
import type { ChallengeAction } from "@/lib/engagement/challenge-rules";

const ACTIONS: ChallengeAction[] = ["ACCEPT", "DECLINE", "CANCEL"];

export async function POST(
  request: Request,
  context: { params: Promise<{ challengeId: string }> },
) {
  const auth = await requireUserApi();
  if (!auth.ok) return auth.response;

  const { challengeId } = await context.params;

  let payload: unknown;
  try {
    payload = await readJson(request);
  } catch (error) {
    return userErrorResponse(error, "Unable to read the request.");
  }

  const action = String((payload as { action?: unknown } | null)?.action ?? "").toUpperCase() as ChallengeAction;

  if (!ACTIONS.includes(action)) {
    return NextResponse.json({ error: "Choose a valid challenge action." }, { status: 400 });
  }

  const restriction = await assertNotRestricted(auth.userId, "Answering a challenge");
  if (!restriction.allowed) {
    return NextResponse.json({ error: restriction.reason }, { status: 403 });
  }

  try {
    const result = await respondToChallenge(auth.userId, challengeId, action);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true, status: result.status, matchId: result.matchId });
  } catch (error) {
    return userErrorResponse(error, "Unable to update the challenge.");
  }
}
