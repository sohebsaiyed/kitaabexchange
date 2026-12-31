import { Router } from "express";
import { Book } from "../models/Book.js";
import { Note } from "../models/Note.js";
import { User } from "../models/User.js";
import { College } from "../models/College.js";
import { Bundle } from "../models/Bundle.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  BRANCHES,
  BOOK_CATEGORIES,
  CATEGORY_LABELS,
  CONDITIONS,
  LANGUAGES,
  NOTE_TYPES,
  NOTE_TYPE_LABELS,
  PICKUP_POINTS,
  STREAMS,
  STREAM_BRANCHES
} from "../utils/constants.js";

const router = Router();

router.get(
  "/stats",
  asyncHandler(async (_req, res) => {
    const [booksAvailable, notesCount, students, colleges, bundles, agg] = await Promise.all([
      Book.countDocuments({ status: "available" }),
      Note.countDocuments({ status: "active" }),
      User.countDocuments({ role: { $ne: "admin" } }),
      College.countDocuments({ active: true }),
      Bundle.countDocuments({ status: "available" }),
      Book.aggregate([
        { $match: { status: { $in: ["available", "sold"] } } },
        { $group: { _id: null, mrp: { $sum: "$mrp" }, price: { $sum: "$price" }, count: { $sum: 1 } } }
      ])
    ]);
    const totals = agg[0] || { mrp: 0, price: 0, count: 0 };
    const savingsTotal = Math.max(0, totals.mrp - totals.price);
    res.json({
      booksAvailable,
      notesCount,
      students,
      colleges,
      bundles,
      savingsTotal,
      avgSavings: totals.count ? Math.round(savingsTotal / totals.count) : 0,
      cities: ["Surat"]
    });
  })
);

/** Everything a form needs in one call: streams, branches, categories, pickup points. */
router.get(
  "/meta",
  asyncHandler(async (_req, res) => {
    const [byCategory, byLanguage] = await Promise.all([
      Book.aggregate([{ $match: { status: "available" } }, { $group: { _id: "$category", count: { $sum: 1 } } }]),
      Book.aggregate([{ $match: { status: "available" } }, { $group: { _id: "$language", count: { $sum: 1 } } }])
    ]);
    const counts = Object.fromEntries(byCategory.map((row) => [row._id, row.count]));
    res.json({
      streams: STREAMS,
      branches: BRANCHES,
      streamBranches: STREAM_BRANCHES,
      categories: BOOK_CATEGORIES.map((value) => ({ value, label: CATEGORY_LABELS[value], count: counts[value] || 0 })),
      languages: LANGUAGES.map((value) => ({
        value,
        count: (byLanguage.find((row) => row._id === value) || {}).count || 0
      })),
      pickupPoints: PICKUP_POINTS,
      conditions: CONDITIONS,
      noteTypes: NOTE_TYPES.map((value) => ({ value, label: NOTE_TYPE_LABELS[value] }))
    });
  })
);

router.get(
  "/colleges",
  asyncHandler(async (_req, res) => {
    const items = await College.find({ active: true }).sort({ isPilot: -1, name: 1 }).lean();
    res.json({
      items: items.map((c) => ({
        id: c._id,
        name: c.name,
        shortName: c.shortName,
        city: c.city,
        university: c.university,
        isPilot: c.isPilot,
        emailDomains: c.emailDomains
      }))
    });
  })
);

export default router;
