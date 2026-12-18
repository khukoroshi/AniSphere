import multer from "multer";
import AppError from "../../utils/appError.mjs";
import { isCloudinaryConfigured } from "../../integrations/cloudinary/index.mjs";

const MB = 1024 * 1024;
const LIMITS = {
  avatar: { maxBytes: 2 * MB, label: "Avatar" },
  banner: { maxBytes: 4 * MB, label: "Banner" },
};

const requireImageService = (req, res, next) =>
  isCloudinaryConfigured()
    ? next()
    : next(new AppError("Image uploads are not available right now", 503));

// File stays in memory (never written to disk). Field name: "file".
const createParser = (kind) => {
  const { maxBytes, label } = LIMITS[kind];
  const single = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxBytes, files: 1, fields: 0 },
  }).single("file");

  return (req, res, next) =>
    single(req, res, (error) => {
      if (!error) {
        return req.file
          ? next()
          : next(new AppError('Image file is required (field "file")', 400));
      }
      if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
          return next(
            new AppError(`${label} must be at most ${maxBytes / MB} MB`, 413),
          );
        }
        if (error.code === "LIMIT_UNEXPECTED_FILE") {
          return next(
            new AppError('Send exactly one file in the field "file"', 400),
          );
        }
      }
      return next(new AppError("Upload is not valid", 400));
    });
};

// Use as: router.put(path, protect, limiter, ...receiveImage("avatar"), handler)
export const receiveImage = (kind) => [requireImageService, createParser(kind)];
