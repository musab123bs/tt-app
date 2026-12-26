import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";

import { FollowButton } from "@/components/social/follow-button";
import { getPrismaClient } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export const instant = false;

export default async function PlayersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await connection();

  const session = await requireUser();
  const params = await searchParams;
  const query = (params.q ?? "").trim();

  const prisma = getPrismaClient();

  const players = prisma
    ? await prisma.playerProfile.findMany({
        where: {
          isPublic: true,
          user: { status: "ACTIVE", deletedAt: null },
          ...(query
            ? {
                OR: [
                  { fullName: { contains: query, mode: "insensitive" as const } },
                  { clubName: { contains: query, mode: "insensitive" as const } },
                  { city: { contains: query, mode: "insensitive" as const } },
                ],
              }
            : {}),
        },
        orderBy: { fullName: "asc" },
        take: 60,
        select: {
          userId: true,
          fullName: true,
          profileImage: true,
          level: true,
          clubName: true,
          city: true,
          user: {
            select: {
              name: true,
              image: true,
              _count: { select: { followers: true } },
            },
          },
        },
      })
    : [];

  const followingRows = prisma
    ? await prisma.follow.findMany({
        where: { followerId: session.user.id },
        select: { followingId: true },
      })
    : [];
  const followingIds = new Set(followingRows.map((row) => row.followingId));

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-blue-700">Community</p>
            <h1 className="mt-1 text-3xl font-semibold">Players</h1>
          </div>
          <Link href="/dashboard" className="rounded-full bg-[#0B82FF] px-4 py-2 text-sm font-medium text-white">
            Dashboard
          </Link>
        </header>

        <form method="get" className="mb-6 flex max-w-md gap-2">
          <input
            name="q"
            defaultValue={query}
            placeholder="Search by name, club or city"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B82FF]"
          />
          <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white">
            Search
          </button>
        </form>

        {players.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h2 className="font-semibold">No players found</h2>
            <p className="mt-2 text-sm text-slate-500">Try a different name, club or city.</p>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {players.map((player) => {
              const name = player.fullName?.trim() || player.user.name;
              const image = player.profileImage || player.user.image;

              return (
                <li key={player.userId} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center gap-3">
                    {image ? (
                      <Image
                        src={image}
                        alt=""
                        width={48}
                        height={48}
                        unoptimized
                        className="h-12 w-12 rounded-full border border-slate-200 object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700"
                      >
                        {name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <Link href={`/players/${player.userId}`} className="truncate font-semibold hover:text-blue-700">
                        {name}
                      </Link>
                      <p className="truncate text-xs text-slate-500">
                        {[player.level?.toLowerCase(), player.clubName, player.city]
                          .filter(Boolean)
                          .join(" · ") || "Table tennis player"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    {player.userId === session.user.id ? (
                      <p className="text-xs text-slate-500">This is you.</p>
                    ) : (
                      <FollowButton
                        playerId={player.userId}
                        initialFollowing={followingIds.has(player.userId)}
                        followerCount={player.user._count.followers}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
