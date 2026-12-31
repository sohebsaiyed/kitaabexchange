import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { config } from "../config.js";
import { badRequest } from "../utils/ApiError.js";

const notesDir = config.uploadsDir;
fs.mkdirSync(notesDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, notesDir),
  filename: (_req, file, cb) => {
    const safe = path
      .basename(file.originalname)
      .replace(/[^a-zA-Z0-9._-]/g, "-")
      .slice(-80);
    cb(null, `${Date.now()}-${safe}`);
  }
});

const pdfOnly = (_req, file, cb) => {
  const isPdf = file.mimetype === "application/pdf" || /\.pdf$/i.test(file.originalname);
  if (!isPdf) return cb(badRequest("Only PDF files can be uploaded"));
  cb(null, true);
};

export const uploadPdf = multer({
  storage,
  fileFilter: pdfOnly,
  limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 1 }
});

export const notesDirectory = notesDir;
