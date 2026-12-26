import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { storeImage } from "@/lib/image-upload";
import {
  MAX_TOURNAMENT_BANNER_BYTES,
  isSupportedImageType,
  storeLocalTournamentBanner,
} from "@/lib/tournament-banner-storage";

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "A valid image file is required." }, { status: 400 });
  }

  if (!isSupportedImageType(file.type)) {
    return NextResponse.json({ error: "Upload a PNG, JPEG, or WebP image." }, { status: 400 });
  }

  if (file.size > MAX_TOURNAMENT_BANNER_BYTES) {
    return NextResponse.json({ error: "Banner size must be 5MB or less." }, { status: 400 });
  }

  try {
    const bytes = Buffer.from(await file.arrayBuffer());

    const stored = await storeImage(bytes, file.type, {
      folder: "table-tennis-analytics/tournament-banners",
      fallback: async () => {
        const local = await storeLocalTournamentBanner(bytes, file.type);
        return { url: local.bannerImage, publicId: local.publicId, storage: "local" as const };
      },
    });

    return NextResponse.json({ bannerImage: stored.url, publicId: stored.publicId });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Banner upload failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
