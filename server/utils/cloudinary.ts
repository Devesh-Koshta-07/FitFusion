import { createHash } from "node:crypto";

const CLOUDINARY_AVATAR_FOLDER = "fitusion/avatars";
export const CLOUDINARY_AVATAR_MAX_BYTES = 5 * 1024 * 1024;

function requireEnv(name: string) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error("CLOUDINARY_NOT_CONFIGURED");
  }

  return value;
}

export function getCloudinaryAvatarUploadSignature(userId: string) {
  const cloudName = requireEnv("CLOUDINARY_CLOUD_NAME");
  const apiKey = requireEnv("CLOUDINARY_API_KEY");
  const apiSecret = requireEnv("CLOUDINARY_API_SECRET");
  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = `community-avatar-${userId}-${Date.now()}`;
  const paramsToSign = {
    folder: CLOUDINARY_AVATAR_FOLDER,
    public_id: publicId,
    timestamp,
  };

  const signatureBase = Object.entries(paramsToSign)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");

  const signature = createHash("sha1")
    .update(`${signatureBase}${apiSecret}`)
    .digest("hex");

  return {
    apiKey,
    cloudName,
    folder: CLOUDINARY_AVATAR_FOLDER,
    maxFileSize: CLOUDINARY_AVATAR_MAX_BYTES,
    publicId,
    signature,
    timestamp,
  };
}
