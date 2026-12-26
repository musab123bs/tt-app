import { NextResponse } from "next/server";

import { requireUserApi, userErrorResponse } from "@/lib/engagement/api";
import { evaluateAchievements, listAchievements } from "@/lib/services/achievements";

export async function GET() {
  const auth = await requireUserApi();
  if (!auth.ok) return auth.response;

  try {
    // Evaluation keeps the stored unlock state in sync with the real records
    // before the list is returned.
    await evaluateAchievements(auth.userId);
    const result = await listAchievements(auth.userId);
    return NextResponse.json(result);
  } catch (error) {
    return userErrorResponse(error, "Unable to load your achievements.");
  }
}
