import multer from "multer";
import { fileTypeFromBuffer } from "file-type";

// Maximum allowed poster size: 5 MB.
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// Only allow genuine JPEG, PNG, and WebP images.
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

// Receive the file in memory before uploading it to object storage.
const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
  },

  fileFilter: (req, file, callback) => {
    // This is an initial check based on the declared MIME type.
    // We will verify the actual file contents separately.
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      return callback(new Error("Only JPEG, PNG, and WebP images are allowed."));
    }

    callback(null, true);
  },
});

// Verify the actual file format using its contents.
export const validateImageContent = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image to upload.",
      });
    }

    const detectedType = await fileTypeFromBuffer(req.file.buffer);

    if (!detectedType || !ALLOWED_IMAGE_TYPES.includes(detectedType.mime)) {
      return res.status(400).json({
        success: false,
        message: "The uploaded file is not a supported image.",
      });
    }

    // Replace the declared MIME type with the detected type.
    req.file.mimetype = detectedType.mime;

    next();
  } catch (error) {
    next(error);
  }
};

export const uploadEventPoster = upload.single("poster");