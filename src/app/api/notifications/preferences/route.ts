import { NextResponse } from "next/server";

import { requireUserApi, userErrorResponse } from "@/lib/engagement/api";
import {
  getNotificationPreferences,
  updateNotificationPreferences,
} from "@/lib/services/notifications";
import { readJson } from "@/lib/matches/api";

export async function GET() {
  const auth = await requireUserApi();
  if (!auth.ok) return auth.response;

  try {
    const categories = await getNotificationPreferences(auth.userId);
    return NextResponse.json({ categories });
  } catch (error) {
    return userErrorResponse(error, "Unable to load your notification preferences.");
  }
}

export async function PUT(request: Request) {
  const auth = await requireUserApi();
  if (!auth.ok) return auth.response;

  let payload: unknown;
  try {
    payload = await readJson(request);
  } catch (error) {
    return userErrorResponse(error, "Unable to read the preferences.");
  }

  const categories =
    payload && typeof payload === "object" && "categories" in payload
      ? (payload as { categories: unknown }).categories
      : payload;

  try {
    const saved = await updateNotificationPreferences(auth.userId, categories);
    return NextResponse.json({ categories: saved });
  } catch (error) {
    return userErrorResponse(error, "Unable to save your notification preferences.");
  }
}
