import "server-only";

import { redirect } from "next/navigation";

import { getPrismaClient } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/session";

export type AdminIdentity = {
  id: string;
  name: string;
  email: string;
};

/**
 * Resolves the caller into an admin identity by reading the role from the
 * database rather than trusting anything the client sends. The session only
 * proves *who* the caller is; the database decides *what* they may do.
 */
export async function getAdminIdentity(): Promise<AdminIdentity | null> {
  const session = await getCurrentSession();
  if (!session) return null;

  const prisma = getPrismaClient();
  if (!prisma) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true, status: true, deletedAt: true },
  });

  if (!user || user.deletedAt) return null;
  if (user.role !== "SUPER_ADMIN") return null;
  if (user.status !== "ACTIVE") return null;

  return { id: user.id, name: user.name, email: user.email };
}

/** Server-side guard for admin pages. Redirects unauthorized callers away. */
export async function requireAdminIdentity(): Promise<AdminIdentity> {
  const session = await getCurrentSession();
  if (!session) redirect("/login");

  const admin = await getAdminIdentity();
  if (!admin) redirect("/dashboard");
  return admin;
}
