import fs from "node:fs";
import { Readable } from "node:stream";
import mongoose from "mongoose";

/**
 * PDF notes are kept inside MongoDB (GridFS), not on the server's disk.
 *
 * Why: free hosts give the app a temporary filesystem. Render's free plan wipes
 * it on every restart, redeploy and idle spin-down, so a file written to disk
 * during seeding or upload disappears later and the download link breaks.
 * MongoDB Atlas is the one place this app already stores data that survives, so
 * the PDFs live there too. 17 seeded notes are about 76 KB in total, well
 * inside the 512 MB free cluster.
 */

const BUCKET_NAME = "noteFiles";

export function pdfBucket() {
  const db = mongoose.connection.db;
  if (!db) throw new Error("Database is not connected, so the PDF store is unavailable");
  return new mongoose.mongo.GridFSBucket(db, { bucketName: BUCKET_NAME });
}

const asObjectId = (id) => (id instanceof mongoose.Types.ObjectId ? id : new mongoose.Types.ObjectId(String(id)));

export async function storePdfBuffer(buffer, { filename, contentType = "application/pdf" } = {}) {
  const bucket = pdfBucket();
  const upload = bucket.openUploadStream(filename || "notes.pdf", {
    contentType,
    metadata: { uploadedAt: new Date() }
  });
  await new Promise((resolve, reject) => {
    Readable.from([buffer])
      .pipe(upload)
      .on("finish", resolve)
      .on("error", reject);
  });
  return upload.id;
}

export async function storePdfFile(filePath, options = {}) {
  const buffer = await fs.promises.readFile(filePath);
  const id = await storePdfBuffer(buffer, options);
  return { id, size: buffer.length };
}

export async function findPdf(id) {
  if (!id) return null;
  try {
    const files = await pdfBucket().find({ _id: asObjectId(id) }).limit(1).toArray();
    return files[0] || null;
  } catch {
    return null;
  }
}

export function openPdfStream(id) {
  return pdfBucket().openDownloadStream(asObjectId(id));
}

export async function deletePdf(id) {
  if (!id) return;
  try {
    await pdfBucket().delete(asObjectId(id));
  } catch {
    /* already gone */
  }
}

export async function clearPdfs() {
  try {
    const bucket = pdfBucket();
    const files = await bucket.find({}).toArray();
    await Promise.all(files.map((file) => bucket.delete(file._id).catch(() => {})));
  } catch {
    /* bucket not created yet */
  }
}
