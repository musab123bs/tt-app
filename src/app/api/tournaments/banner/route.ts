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

  // Reject oversized uploads before the body is buffered so a large file can
  // never exhaust the request handler.
  const declaredLength = Number(request.headers.get("content-length") ?? "0");

  if (Number.isFinite(declaredLength) && declaredLength > MAX_TOURNAMENT_BANNER_BYTES * 2) {
    return NextResponse.json(
      { error: "Banner size must be 5MB or less." },
      { status: 400 },
    );
  }

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Send the banner as multipart form data." },
      { status: 400 },
    );
  }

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
