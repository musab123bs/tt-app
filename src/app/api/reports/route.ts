import { NextResponse } from "next/server";

import { adminErrorResponse } from "@/lib/admin/api";
import { getCurrentSession } from "@/lib/session";
import { createReport, reportCreateSchema } from "@/lib/services/admin/reports";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = reportCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the report details." }, { status: 400 });
  }

  try {
    const report = await createReport(session.user.id, parsed.data);
    return NextResponse.json({ report }, { status: 201 });
  } catch (error) {
    return adminErrorResponse(error, "Unable to submit this report.");
  }
}
