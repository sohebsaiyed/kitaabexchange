import { Router } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { Report } from "../models/Report.js";
import { Book } from "../models/Book.js";
import { Note } from "../models/Note.js";
import { User } from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, notFound } from "../utils/ApiError.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { REPORT_REASONS } from "../utils/constants.js";

const router = Router();

router.post(
  "/",
  requireAuth,
  validate(
    z.object({
      targetType: z.enum(["book", "note", "user"]),
      targetId: z.string().trim().min(1),
      reason: z.enum(REPORT_REASONS),
      details: z.string().trim().max(800).optional().default("")
    })
  ),
  asyncHandler(async (req, res) => {
    const { targetType, targetId, reason, details } = req.body;
    if (!mongoose.isValidObjectId(targetId)) throw badRequest("Unknown target");

    let targetLabel = "";
    if (targetType === "book") {
      const book = await Book.findById(targetId);
      if (!book) throw notFound("Listing not found");
      if (String(book.seller) === String(req.user._id)) throw badRequest("You cannot report your own listing");
      targetLabel = book.title;
      book.reportCount += 1;
      await book.save();
    } else if (targetType === "note") {
      const note = await Note.findById(targetId);
      if (!note) throw notFound("Note not found");
      targetLabel = note.title;
      note.reportCount += 1;
      await note.save();
    } else {
      const user = await User.findById(targetId);
      if (!user) throw notFound("Student not found");
      targetLabel = user.name;
    }

    const existing = await Report.findOne({
      reporter: req.user._id,
      targetId,
      status: "open"
    });
    if (existing) throw badRequest("You already reported this. The admin team is looking at it.");

    const report = await Report.create({
      reporter: req.user._id,
      targetType,
      targetId,
      targetLabel,
      reason,
      details
    });
    res.status(201).json({ report: { id: report._id, status: report.status }, message: "Report sent to the admin" });
  })
);

router.get(
  "/mine",
  requireAuth,
  asyncHandler(async (req, res) => {
    const items = await Report.find({ reporter: req.user._id }).sort({ createdAt: -1 }).limit(50);
    res.json({
      items: items.map((r) => ({
        id: r._id,
        targetType: r.targetType,
        targetLabel: r.targetLabel,
        reason: r.reason,
        status: r.status,
        createdAt: r.createdAt
      }))
    });
  })
);

export default router;
