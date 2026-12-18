import { NextResponse } from "next/server";
import { z } from "zod";

import { adminErrorResponse, requireAdminApi } from "@/lib/admin/api";
import { cancelTournament, correctTournament, flagTournament } from "@/lib/services/admin/tournaments";

const bodySchema = z.object({
  action: z.enum(["FLAG", "CANCEL", "CORRECT"]),
  reason: z.string().trim().min(3, "A reason is required.").max(1000),
  name: z.string().trim().min(3).max(120).optional(),
  location: z.string().trim().max(200).nullable().optional(),
  startDate: z.iso.datetime().optional(),
  endDate: z.iso.datetime().optional(),
  registrationDeadline: z.iso.datetime().optional(),
  maxParticipants: z.number().int().min(2).max(256).optional(),
  minParticipants: z.number().int().min(2).max(256).optional(),
  bestOf: z.union([z.literal(3), z.literal(5), z.literal(7)]).optional(),
});

export async function POST(request: Request, context: { params: Promise<{ tournamentId: string }> }) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { tournamentId } = await context.params;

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
      await flagTournament(auth.adminId, tournamentId, reason);
      return NextResponse.json({ ok: true });
    }
    if (action === "CANCEL") {
      await cancelTournament(auth.adminId, tournamentId, reason);
      return NextResponse.json({ ok: true });
    }

    await correctTournament(auth.adminId, tournamentId, {
      reason,
      name: parsed.data.name,
      location: parsed.data.location,
      startDate: parsed.data.startDate ? new Date(parsed.data.startDate) : undefined,
      endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : undefined,
      registrationDeadline: parsed.data.registrationDeadline
        ? new Date(parsed.data.registrationDeadline)
        : undefined,
      maxParticipants: parsed.data.maxParticipants,
      minParticipants: parsed.data.minParticipants,
      bestOf: parsed.data.bestOf,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return adminErrorResponse(error, "Unable to update this tournament.");
  }
}
