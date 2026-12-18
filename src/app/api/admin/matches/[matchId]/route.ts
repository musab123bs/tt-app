import { NextResponse } from "next/server";
import { z } from "zod";

import { adminErrorResponse, requireAdminApi } from "@/lib/admin/api";
import { cancelMatch, correctMatchResult, flagMatch } from "@/lib/services/admin/matches";

const bodySchema = z.object({
  action: z.enum(["FLAG", "CANCEL", "CORRECT"]),
  reason: z.string().trim().min(3, "A reason is required.").max(1000),
  winnerId: z.string().min(1).optional(),
  player1GamesWon: z.number().int().min(0).max(7).optional(),
  player2GamesWon: z.number().int().min(0).max(7).optional(),
  player1TotalPoints: z.number().int().min(0).max(999).optional(),
  player2TotalPoints: z.number().int().min(0).max(999).optional(),
});

export async function POST(request: Request, context: { params: Promise<{ matchId: string }> }) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { matchId } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the request." }, { status: 400 });
  }

  const { action, reason } = parsed.data;

  try {
    if (action === "FLAG") {
      await flagMatch(auth.adminId, matchId, reason);
      return NextResponse.json({ ok: true });
    }
    if (action === "CANCEL") {
      await cancelMatch(auth.adminId, matchId, reason);
      return NextResponse.json({ ok: true });
    }

    const { winnerId, player1GamesWon, player2GamesWon, player1TotalPoints, player2TotalPoints } = parsed.data;
    if (
      !winnerId ||
      player1GamesWon === undefined ||
      player2GamesWon === undefined ||
      player1TotalPoints === undefined ||
      player2TotalPoints === undefined
    ) {
      return NextResponse.json({ error: "Provide the corrected result and the winner." }, { status: 400 });
    }

    await correctMatchResult(auth.adminId, matchId, {
      winnerId,
      player1GamesWon,
      player2GamesWon,
      player1TotalPoints,
      player2TotalPoints,
      reason,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return adminErrorResponse(error, "Unable to update this match.");
  }
}
