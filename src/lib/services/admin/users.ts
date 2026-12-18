import "server-only";

import { getPrismaClient } from "@/lib/prisma";

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  status: string;
  suspendedUntil: Date | null;
  suspensionReason: string | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  lastActiveAt: Date | null;
  completedMatches: number;
  tournaments: number;
  hasProfile: boolean;
};

export type AdminUserQuery = {
  search?: string;
  role?: string;
  status?: string;
  page?: number;
  pageSize?: number;
};

export async function listUsers(query: AdminUserQuery) {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  const pageSize = Math.min(Math.max(query.pageSize ?? 25, 1), 100);
  const page = Math.max(query.page ?? 1, 1);
  const search = query.search?.trim();

  const where = {
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { email: { contains: search, mode: "insensitive" as const } },
            { playerProfile: { fullName: { contains: search, mode: "insensitive" as const } } },
          ],
        }
      : {}),
    ...(query.role && query.role !== "ALL" ? { role: query.role as never } : {}),
    ...(query.status && query.status !== "ALL"
      ? query.status === "DELETED"
        ? { deletedAt: { not: null } }
        : { status: query.status as never, deletedAt: null }
      : { deletedAt: null }),
  };

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        status: true,
        suspendedUntil: true,
        suspensionReason: true,
        deletedAt: true,
        createdAt: true,
        updatedAt: true,
        lastActiveAt: true,
        playerProfile: { select: { id: true } },
        _count: {
          select: {
            matchesAsPlayer1: { where: { status: "COMPLETED" } },
            tournamentRegistrations: true,
          },
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  const items: AdminUserRow[] = users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
    role: user.role,
    status: user.deletedAt ? "DELETED" : user.status,
    suspendedUntil: user.suspendedUntil,
    suspensionReason: user.suspensionReason,
    deletedAt: user.deletedAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    lastActiveAt: user.lastActiveAt,
    completedMatches: user._count.matchesAsPlayer1,
    tournaments: user._count.tournamentRegistrations,
    hasProfile: Boolean(user.playerProfile),
  }));

  return { items, total, page, pageSize, pageCount: Math.max(Math.ceil(total / pageSize), 1) };
}

export async function getUserDetail(userId: string) {
  const prisma = getPrismaClient();
  if (!prisma) throw new Error("Database unavailable.");

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      image: true,
      role: true,
      status: true,
      suspendedUntil: true,
      suspensionReason: true,
      deletedAt: true,
      createdAt: true,
      updatedAt: true,
      lastActiveAt: true,
      playerProfile: true,
      moderationActions: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          type: true,
          reason: true,
          startsAt: true,
          endsAt: true,
          revokedAt: true,
          createdAt: true,
          admin: { select: { id: true, name: true } },
        },
      },
      _count: {
        select: {
          matchesAsPlayer1: true,
          matchesAsPlayer2: true,
          matchesWon: true,
          tournamentRegistrations: true,
          reports: true,
        },
      },
    },
  });

  return user;
}
