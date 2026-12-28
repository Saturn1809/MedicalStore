import { v2 as cloudinary } from "cloudinary";
import { EnvConfig } from "../../config/env";
import { AppError } from "../../utils/AppError";

export type MediaPurpose = "pharmacist" | "medicine";

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const ALLOWED_IMAGE_FORMATS = ["jpg", "png", "webp"] as const;
const VERIFY_ALLOWED_FORMATS = new Set(["jpg", "jpeg", "png", "webp"]);

export interface MediaSignaturePayload {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  allowedFormats: readonly string[];
  maxBytes: number;
  signature: string;
}

export interface MediaVerifier {
  verifyAsset(
    storeId: string,
    purpose: MediaPurpose,
    publicId: string,
    version: number
  ): Promise<void>;
}

/**
 * Builds the canonical Cloudinary upload folder scoped to storeId and purpose.
 */
export function getStoreMediaFolder(
  storeId: string,
  purpose: MediaPurpose
): string {
  return `medicalstore/${storeId}/${purpose}`;
}

/**
 * Signs direct Cloudinary upload parameters while keeping apiSecret on the server.
 */
export function createMediaSignature(
  storeId: string,
  purpose: MediaPurpose,
  config: EnvConfig
): MediaSignaturePayload {
  if (
    !config.CLOUDINARY_CLOUD_NAME ||
    !config.CLOUDINARY_API_KEY ||
    !config.CLOUDINARY_API_SECRET
  ) {
    throw new AppError(
      503,
      "MEDIA_NOT_CONFIGURED",
      "Cloudinary credentials are not configured"
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = getStoreMediaFolder(storeId, purpose);
  const paramsToSign = {
    timestamp,
    folder,
    allowed_formats: ALLOWED_IMAGE_FORMATS.join(","),
  };

  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    config.CLOUDINARY_API_SECRET
  );

  return {
    cloudName: config.CLOUDINARY_CLOUD_NAME,
    apiKey: config.CLOUDINARY_API_KEY,
    timestamp,
    folder,
    allowedFormats: ALLOWED_IMAGE_FORMATS,
    maxBytes: MAX_IMAGE_BYTES,
    signature,
  };
}

/**
 * Creates a verifier that validates publicId scoping and (when configured outside test) checks Cloudinary metadata.
 */
export function createMediaVerifier(config: EnvConfig): MediaVerifier {
  return {
    async verifyAsset(
      storeId: string,
      purpose: MediaPurpose,
      publicId: string,
      version: number
    ): Promise<void> {
      const expectedPrefix = `${getStoreMediaFolder(storeId, purpose)}/`;
      if (!publicId.startsWith(expectedPrefix) || publicId.includes("..")) {
        throw new AppError(
          400,
          "INVALID_MEDIA_ASSET",
          "Media asset does not belong to this store or purpose"
        );
      }

      if (
        config.NODE_ENV === "test" ||
        !config.CLOUDINARY_CLOUD_NAME ||
        !config.CLOUDINARY_API_KEY ||
        !config.CLOUDINARY_API_SECRET
      ) {
        return;
      }

      cloudinary.config({
        cloud_name: config.CLOUDINARY_CLOUD_NAME,
        api_key: config.CLOUDINARY_API_KEY,
        api_secret: config.CLOUDINARY_API_SECRET,
        secure: true,
      });

      const resource = (await cloudinary.api.resource(publicId, {
        resource_type: "image",
      })) as {
        format?: string;
        bytes?: number;
        version?: number;
      };

      const format = (resource.format ?? "").toLowerCase();
      if (!VERIFY_ALLOWED_FORMATS.has(format)) {
        throw new AppError(
          400,
          "INVALID_IMAGE_FORMAT",
          "Only jpg, png, and webp images are allowed"
        );
      }

      if (typeof resource.bytes !== "number" || resource.bytes > MAX_IMAGE_BYTES) {
        throw new AppError(
          400,
          "IMAGE_TOO_LARGE",
          "Uploaded image exceeds the maximum allowed size"
        );
      }

      if (resource.version !== version) {
        throw new AppError(
          400,
          "INVALID_MEDIA_ASSET",
          "Media asset version mismatch"
        );
      }
    },
  };
}

/**
 * Builds a safe Cloudinary delivery URL from stored publicId and version.
 */
export function buildCloudinaryImageUrl(
  publicId: string,
  version: number,
  cloudName?: string
): string | null {
  if (!cloudName) {
    return null;
  }
  return `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/image/upload/v${version}/${publicId}`;
}
