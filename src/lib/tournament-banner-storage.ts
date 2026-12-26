import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { isSupportedImageType } from "@/lib/profile-image-storage";

const localBannerPrefix = "local:";
const bannerDirectory = path.join(process.cwd(), "uploads", "tournament-banners");

export const MAX_TOURNAMENT_BANNER_BYTES = 5 * 1024 * 1024;

export { isSupportedImageType };

export async function storeLocalTournamentBanner(bytes: Buffer, type: string) {
  if (!isSupportedImageType(type)) {
    throw new Error("Upload a PNG, JPEG, or WebP image.");
  }

  const extension = type === "image/jpeg" ? "jpg" : type.split("/")[1];
  const fileName = `${randomUUID()}.${extension}`;

  await mkdir(bannerDirectory, { recursive: true });
  await writeFile(path.join(bannerDirectory, fileName), bytes, { flag: "wx" });

  return {
    publicId: `${localBannerPrefix}${fileName}`,
    bannerImage: `/api/tournaments/banners/${fileName}`,
  };
}

export function isLocalTournamentBanner(publicId: string | null | undefined) {
  return Boolean(publicId?.startsWith(localBannerPrefix));
}

function localBannerFileName(publicId: string) {
  const fileName = publicId.slice(localBannerPrefix.length);
  return /^[0-9a-f-]{36}\.(png|jpg|webp)$/i.test(fileName) ? fileName : null;
}

export async function deleteLocalTournamentBanner(publicId: string) {
  const fileName = localBannerFileName(publicId);
  if (!fileName) return;

  try {
    await unlink(path.join(bannerDirectory, fileName));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

export function localBannerFileNameFromReference(value: string | null | undefined) {
  if (!value?.startsWith("/api/tournaments/banners/")) return null;
  const fileName = value.slice("/api/tournaments/banners/".length);
  return /^[0-9a-f-]{36}\.(png|jpg|webp)$/i.test(fileName) ? fileName : null;
}

export async function deleteLocalTournamentBannerByReference(value: string | null | undefined) {
  const fileName = localBannerFileNameFromReference(value);
  if (!fileName) return;

  try {
    await unlink(path.join(bannerDirectory, fileName));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

export async function readLocalTournamentBanner(fileName: string) {
  if (!/^[0-9a-f-]{36}\.(png|jpg|webp)$/i.test(fileName)) return null;

  const extension = path.extname(fileName).slice(1).toLowerCase();
  const contentType = extension === "jpg" ? "image/jpeg" : `image/${extension}`;

  try {
    return { bytes: await readFile(path.join(bannerDirectory, fileName)), contentType };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export function isAllowedBannerReference(value: string) {
  if (!value) return true;
  if (value.startsWith("/api/tournaments/banners/")) return /^\/api\/tournaments\/banners\/[0-9a-f-]{36}\.(png|jpg|webp)$/i.test(value);
  if (value.startsWith("https://")) return value.length <= 2048;
  return false;
}
