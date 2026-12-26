import { v2 as cloudinary } from "cloudinary";

import { isSupportedImageType } from "@/lib/profile-image-storage";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export type StoredImage = {
  url: string;
  publicId: string;
  storage: "cloudinary" | "local";
};

export function isCloudinaryConfigured() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() ?? "";
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() ?? "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() ?? "";

  if (!cloudName || !apiKey || !apiSecret) return false;

  // Placeholder values are not usable credentials.
  const placeholders = ["your_cloud_name", "your_api_key", "your_api_secret"];
  return ![cloudName, apiKey, apiSecret].some((value) =>
    placeholders.includes(value.toLowerCase()),
  );
}

/**
 * Checks the magic bytes of an upload so a renamed file cannot be stored.
 */
export function hasValidImageSignature(bytes: Buffer) {
  const isPng = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isWebp =
    bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  return isPng || isJpeg || isWebp;
}

async function uploadToCloudinary(bytes: Buffer, folder: string): Promise<StoredImage> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        transformation: [{ quality: "auto" }, { fetch_format: "auto" }],
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Image upload failed."));
          return;
        }

        resolve({ url: result.secure_url, publicId: result.public_id, storage: "cloudinary" });
      },
    );

    uploadStream.end(bytes);
  });
}

/**
 * Uploads an image to Cloudinary and falls back to the local disk store when
 * Cloudinary is not configured or rejects the upload, so image features keep
 * working instead of failing with a provider error.
 */
export async function storeImage(
  bytes: Buffer,
  type: string,
  options: { folder: string; fallback: () => Promise<StoredImage> },
): Promise<StoredImage> {
  if (!isSupportedImageType(type)) {
    throw new Error("Upload a PNG, JPEG, or WebP image.");
  }

  if (bytes.byteLength > MAX_IMAGE_BYTES) {
    throw new Error("Image size must be 5MB or less.");
  }

  if (!hasValidImageSignature(bytes)) {
    throw new Error("The uploaded file is not a valid PNG, JPEG, or WebP image.");
  }

  if (isCloudinaryConfigured()) {
    try {
      return await uploadToCloudinary(bytes, options.folder);
    } catch {
      // Fall through to the local store so the upload still succeeds.
    }
  }

  try {
    return await options.fallback();
  } catch {
    throw new Error(
      "Image storage is unavailable. Add valid Cloudinary credentials to the environment and try again.",
    );
  }
}
