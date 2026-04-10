import api from "@/lib/api";

type CloudinaryAvatarUploadSignature = {
  apiKey: string;
  cloudName: string;
  folder: string;
  maxFileSize: number;
  publicId: string;
  signature: string;
  timestamp: number;
};

type CloudinaryUploadResponse = {
  secure_url?: string;
  error?: { message?: string };
};

function readCloudinaryError(
  payload: CloudinaryUploadResponse,
  fallback: string
) {
  return payload.error?.message || fallback;
}

export async function uploadCommunityAvatar(file: File) {
  if (!file.type.startsWith("image/")) {
    throw new Error("Choose an image file for the avatar.");
  }

  const { data } = await api.post<{ upload: CloudinaryAvatarUploadSignature }>(
    "/community/avatar/signature"
  );
  const { upload } = data;

  if (file.size > upload.maxFileSize) {
    throw new Error("Keep the avatar under 5 MB.");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", upload.apiKey);
  formData.append("folder", upload.folder);
  formData.append("public_id", upload.publicId);
  formData.append("signature", upload.signature);
  formData.append("timestamp", String(upload.timestamp));

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${upload.cloudName}/image/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  const payload = (await response.json()) as CloudinaryUploadResponse;

  if (!response.ok || !payload.secure_url) {
    throw new Error(
      readCloudinaryError(payload, "Cloudinary could not upload the avatar.")
    );
  }

  return payload.secure_url;
}
