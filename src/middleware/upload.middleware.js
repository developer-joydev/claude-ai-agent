/**
 * Upload Middleware
 * Handles file upload and validation
 */
import multer from "multer";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const allowedMimeTypes = ["application/pdf", "text/plain"];

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
    fields: 0,
    parts: 1,
  },

  fileFilter: (req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return callback(new Error("Only PDF and TXT files are supported."));
    }

    callback(null, true);
  },
});

export const uploadDocument = upload.single("file");
