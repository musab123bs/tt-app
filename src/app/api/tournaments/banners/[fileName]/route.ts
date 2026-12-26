import { NextResponse } from "next/server";

import { getPrismaClient } from "@/lib/prisma";
import { readLocalTournamentBanner } from "@/lib/tournament-banner-storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ fileName: string }> },
) {
  const { fileName } = await context.params;
  const image = await readLocalTournamentBanner(fileName);

  if (!image) {
    return NextResponse.json({ error: "Image not found." }, { status: 404 });
  }

  const prisma = getPrismaClient();
  if (!prisma) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const bannerUrl = `/api/tournaments/banners/${fileName}`;
  const tournament = await prisma.tournament.findFirst({
    where: { bannerImage: bannerUrl },
    select: { id: true },
  });

  if (!tournament) {
    return NextResponse.json({ error: "Image not found." }, { status: 404 });
  }

  return new Response(new Uint8Array(image.bytes), {
    headers: {
      "Cache-Control": "public, max-age=3600",
      "Content-Type": image.contentType,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
