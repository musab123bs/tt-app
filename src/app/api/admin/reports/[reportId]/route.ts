import { NextResponse } from "next/server";
import { z } from "zod";

import { adminErrorResponse, requireAdminApi } from "@/lib/admin/api";
import { addReportNote, changeReportStatus, reportNoteSchema, reportStatusSchema } from "@/lib/services/admin/reports";

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("STATUS"), status: reportStatusSchema.shape.status, reason: reportStatusSchema.shape.reason }),
  z.object({ action: z.literal("NOTE"), body: reportNoteSchema.shape.body }),
]);

export async function POST(request: Request, context: { params: Promise<{ reportId: string }> }) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { reportId } = await context.params;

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

  try {
    if (parsed.data.action === "STATUS") {
      await changeReportStatus(auth.adminId, reportId, parsed.data.status, parsed.data.reason);
      return NextResponse.json({ ok: true });
    }
    await addReportNote(auth.adminId, reportId, parsed.data.body);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return adminErrorResponse(error, "Unable to update this report.");
  }
}
