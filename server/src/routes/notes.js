import { Router } from "express";
import { z } from "zod";
import path from "node:path";
import fs from "node:fs";
import mongoose from "mongoose";
import { Note } from "../models/Note.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, forbidden, notFound } from "../utils/ApiError.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { uploadPdf, notesDirectory } from "../middleware/upload.js";
import { deletePdf, findPdf, openPdfStream, storePdfFile } from "../services/pdfStore.js";
import { serializeNote } from "../utils/serialize.js";
import { BRANCHES, NOTE_TYPES, normalizeStreamBranch } from "../utils/constants.js";
import { config } from "../config.js";

const router = Router();

router.get(
  "/",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { search = "", semester, branch, subject, type, sort = "newest", page = 1, limit = 12 } = req.query;
    const filter = { status: "active" };
    if (semester && semester !== "all") filter.semester = Number(semester);
    if (branch && branch !== "all") filter.branch = branch;
    if (subject && subject !== "all") filter.subject = subject;
    if (type && type !== "all") filter.type = type;
    if (search.trim()) {
      const safe = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const rx = new RegExp(safe, "i");
      filter.$or = [{ title: rx }, { subject: rx }, { description: rx }, { branch: rx }];
    }
    const sortMap = { newest: { createdAt: -1 }, popular: { downloads: -1 }, title: { title: 1 } };
    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(48, Math.max(1, Number(limit) || 12));

    const [items, total, subjects] = await Promise.all([
      Note.find(filter)
        .sort(sortMap[sort] || sortMap.newest)
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize)
        .populate("uploader", "name avatarColor branch semester")
        .populate("college", "name shortName"),
      Note.countDocuments(filter),
      Note.distinct("subject", { status: "active" })
    ]);

    res.json({
      items: items.map(serializeNote),
      total,
      page: pageNumber,
      pages: Math.max(1, Math.ceil(total / pageSize)),
      subjects: subjects.sort()
    });
  })
);

router.post(
  "/",
  requireAuth,
  uploadPdf.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) throw badRequest("Attach a PDF file");
    if (config.requireCollegeVerification && !req.user.collegeEmailVerified && req.user.role !== "admin") {
      throw forbidden("Verify your college email before uploading notes");
    }
    const parsed = z
      .object({
        title: z.string().trim().min(4, "Give the notes a clear title").max(160),
        subject: z.string().trim().min(2, "Subject is required").max(80),
        semester: z.coerce.number().int().min(1).max(8),
        branch: z.string().trim().max(40),
        type: z.enum(NOTE_TYPES).optional().default("notes"),
        description: z.string().trim().max(800).optional().default(""),
        examYear: z.coerce.number().int().min(2000).max(2100).optional()
      })
      .safeParse(req.body);

    if (!parsed.success) {
      fs.unlink(req.file.path, () => {});
      throw badRequest(parsed.error.issues[0].message, {
        [parsed.error.issues[0].path.join(".")]: parsed.error.issues[0].message
      });
    }

    const notePair = normalizeStreamBranch(parsed.data.branch);
    const note = await Note.create({
      ...parsed.data,
      stream: notePair.stream,
      branch: notePair.branch,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      uploader: req.user._id,
      college: req.user.college?._id || req.user.college
    });

    // Move the uploaded PDF off the temporary disk and into MongoDB, so it is
    // still there after the host restarts the app.
    try {
      const stored = await storePdfFile(req.file.path, { filename: req.file.originalname });
      note.fileId = stored.id;
      note.storage = "gridfs";
      note.fileUrl = `/api/notes/${note._id}/download`;
      await note.save();
    } finally {
      fs.unlink(req.file.path, () => {});
    }
    if (req.user.role === "student") {
      req.user.role = "seller";
      await req.user.save({ validateBeforeSave: false });
    }
    await note.populate("uploader", "name avatarColor branch semester");
    await note.populate("college", "name shortName");
    res.status(201).json({ note: serializeNote(note) });
  })
);

router.get(
  "/:id/download",
  requireAuth,
  asyncHandler(async (req, res) => {
    const note = await Note.findById(req.params.id);
    if (!note || note.status !== "active") throw notFound("This note is not available");

    // New notes keep their PDF inside MongoDB. Notes created before that change
    // (or seeded on an older build) still point at a file in uploads/notes.
    let stream = null;
    let size = 0;
    const stored = await findPdf(note.fileId);
    if (stored) {
      stream = openPdfStream(note.fileId);
      size = stored.length || 0;
    } else {
      const diskName = path.basename(note.fileUrl || "");
      const filePath = path.join(notesDirectory, diskName);
      if (diskName && fs.existsSync(filePath)) {
        stream = fs.createReadStream(filePath);
        size = fs.statSync(filePath).size;
      }
    }
    if (!stream) throw notFound("The file for this note is missing");

    note.downloads += 1;
    await note.save();

    const downloadName = (note.fileName || "kitaabexchange-notes.pdf").replace(/"/g, "");
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${downloadName}"`);
    if (size) res.setHeader("Content-Length", String(size));
    stream.on("error", (error) => {
      console.error(`[notes] download stream failed: ${error.message}`);
      if (!res.headersSent) res.status(500).end();
      else res.destroy();
    });
    stream.pipe(res);
  })
);

router.delete(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const note = await Note.findById(req.params.id);
    if (!note) throw notFound("Note not found");
    if (String(note.uploader) !== String(req.user._id) && req.user.role !== "admin") throw forbidden();
    note.status = "removed";
    await note.save();
    await deletePdf(note.fileId);
    res.json({ ok: true });
  })
);

router.get(
  "/:id",
  optionalAuth,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound();
    const note = await Note.findById(req.params.id)
      .populate("uploader", "name avatarColor branch semester")
      .populate("college", "name shortName");
    if (!note || note.status !== "active") throw notFound("Note not found");
    res.json({ note: serializeNote(note) });
  })
);

export default router;
