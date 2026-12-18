import { v2 as cloudinary } from "cloudinary";
import env from "../../config/env.mjs";
import AppError from "../../utils/appError.mjs";

const { enabled, cloudName, apiKey, apiSecret, folder } = env.cloudinary;
const UPLOAD_TIMEOUT_MS = 15_000;

if (enabled) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
}

export const isCloudinaryConfigured = () => enabled;

// Fixed per user and kind: a new upload overwrites the old file.
const publicIdOf = (userId, kind) => `${folder}/${kind}-${userId}`;

// Incoming transformation: shrink big photos, never enlarge.
const TRANSFORMATIONS = {
  avatar: [{ width: 512, height: 512, crop: "limit" }],
  banner: [{ width: 1600, height: 1600, crop: "limit" }],
};

// Logs only the message (never credentials or the request).
const toAppError = (error) => {
  console.error("[cloudinary]", error?.message ?? error);
  const code = error?.http_code;
  if (code === 499 || error?.name === "TimeoutError") {
    return new AppError("Image service timed out", 504);
  }
  if (code === 400) return new AppError("Image could not be processed", 400);
  if (code === 420 || code === 429) {
    return new AppError("Image service is busy. Try again shortly", 429);
  }
  return new AppError("Image service failed", 502);
};

export const uploadProfileImage = ({ userId, kind, buffer }) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        public_id: publicIdOf(userId, kind),
        overwrite: true,
        invalidate: true,
        resource_type: "image",
        allowed_formats: ["jpg", "png", "webp"],
        transformation: TRANSFORMATIONS[kind],
        timeout: UPLOAD_TIMEOUT_MS,
      },
      (error, result) => {
        if (error || !result?.secure_url) {
          return reject(toAppError(error ?? new Error("No URL returned")));
        }
        resolve({ url: result.secure_url });
      },
    );
    stream.end(buffer);
  });

// "not found" from Cloudinary is fine (already gone).
export const deleteProfileImage = async ({ userId, kind }) => {
  try {
    await cloudinary.uploader.destroy(publicIdOf(userId, kind), {
      resource_type: "image",
      invalidate: true,
    });
  } catch (error) {
    throw toAppError(error);
  }
};
