import { NextResponse } from "next/server";

import { requireUserApi, userErrorResponse } from "@/lib/engagement/api";
import { readJson } from "@/lib/matches/api";
import { followPlayer, getFollowState, unfollowPlayer } from "@/lib/services/social";

export async function GET(request: Request) {
  const auth = await requireUserApi();
  if (!auth.ok) return auth.response;

  const targetId = new URL(request.url).searchParams.get("playerId") ?? undefined;

  try {
    const state = await getFollowState(auth.userId, targetId);
    return NextResponse.json(state);
  } catch (error) {
    return userErrorResponse(error, "Unable to load your connections.");
  }
}

export async function POST(request: Request) {
  const auth = await requireUserApi();
  if (!auth.ok) return auth.response;

  let payload: unknown;
  try {
    payload = await readJson(request);
  } catch (error) {
    return userErrorResponse(error, "Unable to read the request.");
  }

  const targetId =
    payload && typeof payload === "object" && "playerId" in payload
      ? String((payload as { playerId: unknown }).playerId ?? "")
      : "";

  if (!targetId) {
    return NextResponse.json({ error: "Choose a player to follow." }, { status: 400 });
  }

  try {
    const result = await followPlayer(auth.userId, targetId);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return userErrorResponse(error, "Unable to follow this player.");
  }
}

export async function DELETE(request: Request) {
  const auth = await requireUserApi();
  if (!auth.ok) return auth.response;

  let payload: unknown;
  try {
    payload = await readJson(request);
  } catch (error) {
    return userErrorResponse(error, "Unable to read the request.");
  }

  const targetId =
    payload && typeof payload === "object" && "playerId" in payload
      ? String((payload as { playerId: unknown }).playerId ?? "")
      : "";

  if (!targetId) {
    return NextResponse.json({ error: "Choose a player to unfollow." }, { status: 400 });
  }

  try {
    const result = await unfollowPlayer(auth.userId, targetId);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return userErrorResponse(error, "Unable to unfollow this player.");
  }
}
