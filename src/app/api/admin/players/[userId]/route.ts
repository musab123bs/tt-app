import { NextResponse } from "next/server";
import { z } from "zod";

import { adminErrorResponse, requireAdminApi } from "@/lib/admin/api";
import { correctPlayerProfile } from "@/lib/services/admin/players";

const bodySchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  bio: z.string().trim().max(500).nullable().optional(),
  country: z.string().trim().max(80).nullable().optional(),
  city: z.string().trim().max(80).nullable().optional(),
  clubName: z.string().trim().max(120).nullable().optional(),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "PROFESSIONAL"]).optional(),
  playingHand: z.enum(["RIGHT_HANDED", "LEFT_HANDED"]).nullable().optional(),
  playingStyle: z.enum(["OFFENSIVE", "DEFENSIVE", "ALL_ROUND"]).nullable().optional(),
  isPublic: z.boolean().optional(),
  reason: z.string().trim().min(3, "A reason is required.").max(1000),
});

export async function PATCH(request: Request, context: { params: Promise<{ userId: string }> }) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { userId } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the profile details." }, { status: 400 });
  }

  try {
    await correctPlayerProfile(auth.adminId, userId, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return adminErrorResponse(error, "Unable to update this player profile.");
  }
}
