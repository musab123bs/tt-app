import { NextResponse } from "next/server";
import { z } from "zod";

import { adminErrorResponse, requireAdminApi } from "@/lib/admin/api";
import {
  changeUserRole,
  deleteUser,
  isAssignableRole,
  reactivateUser,
  suspendUser,
} from "@/lib/services/admin/user-actions";

const bodySchema = z.object({
  action: z.enum(["CHANGE_ROLE", "SUSPEND", "RESTRICT", "REACTIVATE", "DELETE"]),
  role: z.string().optional(),
  reason: z.string().trim().min(3, "A reason is required.").max(1000),
  until: z.iso.datetime().nullable().optional(),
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
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the request." }, { status: 400 });
  }

  const { action, role, reason, until } = parsed.data;

  try {
    if (action === "CHANGE_ROLE") {
      if (!isAssignableRole(role)) {
        return NextResponse.json({ error: "That role cannot be assigned." }, { status: 400 });
      }
      await changeUserRole(auth.adminId, userId, role, reason);
      return NextResponse.json({ ok: true });
    }
    if (action === "SUSPEND") {
      await suspendUser(auth.adminId, userId, { reason, until: until ? new Date(until) : null });
      return NextResponse.json({ ok: true });
    }
    if (action === "RESTRICT") {
      await suspendUser(auth.adminId, userId, { reason, restrictOnly: true });
      return NextResponse.json({ ok: true });
    }
    if (action === "REACTIVATE") {
      await reactivateUser(auth.adminId, userId, reason);
      return NextResponse.json({ ok: true });
    }
    await deleteUser(auth.adminId, userId, reason);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return adminErrorResponse(error, "Unable to update this account.");
  }
}
