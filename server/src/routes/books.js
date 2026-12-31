import { Router } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { Book } from "../models/Book.js";
import { Bundle } from "../models/Bundle.js";
import { College } from "../models/College.js";
import { Offer } from "../models/Offer.js";
import { BookRequest } from "../models/BookRequest.js";
import { Notification } from "../models/Notification.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, forbidden, notFound } from "../utils/ApiError.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { serializeBook, serializeOffer } from "../utils/serialize.js";
import {
  BOOK_CATEGORIES,
  BRANCHES,
  CATEGORY_LABELS,
  CONDITIONS,
  GENRES,
  LANGUAGES,
  LEGACY_GENRE_CATEGORY,
  MARK_LEVELS,
  PICKUP_POINTS,
  STREAMS,
  normalizeStreamBranch
} from "../utils/constants.js";
import { config } from "../config.js";

const router = Router();

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Categories in the order the browse screen shows them. */
export const CATEGORY_ORDER = BOOK_CATEGORIES;

const bookBody = z.object({
  title: z.string().trim().min(3, "Book title is required").max(160),
  author: z.string().trim().min(2, "Author is required").max(120),
  subject: z.string().trim().min(2, "Subject is required").max(80),
  subjectCode: z.string().trim().max(24).optional().default(""),
  university: z.string().trim().max(80).optional().default(""),
  category: z.union([z.enum(BOOK_CATEGORIES), z.literal("general")]).optional().default("academic"),
  genre: z.union([z.enum(GENRES), z.null()]).optional().default(null),
  language: z.enum(LANGUAGES).optional().default("English"),
  stream: z.string().trim().max(40).optional().default(""),
  branch: z.string().trim().max(40).optional().default(""),
  semester: z.coerce.number().int().min(1, "Pick a semester").max(8).optional().default(1),
  condition: z.enum(CONDITIONS),
  conditionScore: z.coerce.number().int().min(1).max(5).optional(),
  penMarks: z.enum(MARK_LEVELS).optional().default("none"),
  highlighterMarks: z.enum(MARK_LEVELS).optional().default("none"),
  tornPages: z.coerce.boolean().optional().default(false),
  missingPages: z.coerce.boolean().optional().default(false),
  edition: z.string().trim().max(60).optional().default(""),
  publisher: z.string().trim().max(80).optional().default(""),
  mrp: z.coerce.number().min(0, "Enter the original price").max(100000),
  price: z.coerce.number().min(0, "Enter your selling price").max(100000),
  isFree: z.coerce.boolean().optional().default(false),
  freeNote: z.string().trim().max(160).optional().default(""),
  description: z.string().trim().max(1200).optional().default(""),
  highlights: z.array(z.string().trim().max(80)).max(6).optional().default([]),
  coverColor: z.string().trim().max(20).optional().default("indigo"),
  coverUrl: z.string().trim().max(400).optional().default(""),
  pickupPoint: z.union([z.enum(PICKUP_POINTS), z.literal("")]).optional().default(""),
  pickupSpot: z.string().trim().max(120).optional().default(""),
  photos: z.array(z.string().trim().max(400)).max(4).optional().default([])
});

const scoreFromMeter = ({ condition, penMarks, highlighterMarks, tornPages, missingPages }) => {
  let score = condition === "Like New" ? 5 : condition === "Good" ? 4 : 3;
  if (penMarks === "light") score -= 0.3;
  if (penMarks === "heavy") score -= 0.8;
  if (highlighterMarks === "light") score -= 0.3;
  if (highlighterMarks === "heavy") score -= 0.8;
  if (tornPages) score -= 0.6;
  if (missingPages) score -= 1;
  return Math.min(5, Math.max(1, Math.round(score)));
};

/** Category coming from the form, with the old `general` value resolved by genre. */
const resolveCategory = (category, genre) => {
  if (category === "general") return LEGACY_GENRE_CATEGORY[genre] || "fiction";
  return category || "academic";
};

router.get(
  "/",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const {
      search = "",
      category,
      genre,
      stream,
      branch,
      semester,
      condition,
      college,
      subject,
      subjectCode,
      university,
      language,
      free,
      hasOffers,
      minPrice,
      maxPrice,
      sort = "newest",
      page = 1,
      limit = 24,
      status = "available"
    } = req.query;

    const filter = {};
    if (status && status !== "all") filter.status = status;
    if (category && category !== "all") {
      // `general` is the old catch-all: every non academic category.
      if (category === "general") filter.category = { $ne: "academic" };
      else filter.category = category;
    }
    if (genre && genre !== "all") filter.genre = genre;
    if (stream && stream !== "all") filter.stream = stream;
    if (branch && branch !== "all") filter.branch = branch;
    if (semester && semester !== "all") filter.semester = Number(semester);
    if (condition && condition !== "all") filter.condition = condition;
    if (language && language !== "all") filter.language = language;
    if (free === "true" || free === "1") filter.isFree = true;
    if (hasOffers === "true") filter.offerCount = { $gt: 0 };
    if (college && college !== "all" && mongoose.isValidObjectId(college)) filter.college = college;
    if (subject && subject !== "all") filter.subject = subject;
    if (subjectCode && subjectCode !== "all") filter.subjectCode = subjectCode;
    if (university && university !== "all") filter.university = university;
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [
        { title: rx },
        { author: rx },
        { subject: rx },
        { subjectCode: rx },
        { university: rx },
        { branch: rx },
        { stream: rx },
        { genre: rx },
        { description: rx }
      ];
    }

    const sortMap = {
      newest: { createdAt: -1 },
      price_low: { price: 1 },
      price_high: { price: -1 },
      popular: { views: -1, savedCount: -1 },
      savings: { mrp: -1 }
    };

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(60, Math.max(1, Number(limit) || 24));

    const [items, total] = await Promise.all([
      Book.find(filter)
        .sort(sortMap[sort] || sortMap.newest)
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize)
        .populate("seller", "name avatarColor branch stream semester ratingAvg ratingCount phone email collegeEmailVerified studentIdVerified")
        .populate("college", "name shortName city"),
      Book.countDocuments(filter)
    ]);

    res.json({
      items: items.map((book) => serializeBook(book, req.user)),
      total,
      page: pageNumber,
      pages: Math.max(1, Math.ceil(total / pageSize)),
      pageSize,
      shown: items.length,
      hasMore: pageNumber * pageSize < total
    });
  })
);

router.get(
  "/facets",
  asyncHandler(async (_req, res) => {
    const base = { status: "available" };
    const [subjects, genres, colleges, universities, subjectCodes, byCategory, byLanguage, freeCount, streamCounts] =
      await Promise.all([
        Book.distinct("subject", { ...base, category: "academic" }),
        Book.distinct("genre", { ...base, genre: { $ne: null } }),
        College.find({ active: true }).select("name shortName city isPilot").lean(),
        Book.distinct("university", { ...base, university: { $ne: "" } }),
        Book.distinct("subjectCode", { ...base, subjectCode: { $ne: "" } }),
        Book.aggregate([{ $match: base }, { $group: { _id: "$category", count: { $sum: 1 } } }]),
        Book.aggregate([{ $match: base }, { $group: { _id: "$language", count: { $sum: 1 } } }]),
        Book.countDocuments({ ...base, isFree: true }),
        Book.aggregate([
          { $match: { ...base, category: "academic" } },
          { $group: { _id: { stream: "$stream", branch: "$branch" }, count: { $sum: 1 } } }
        ])
      ]);

    const counts = Object.fromEntries(byCategory.map((row) => [row._id, row.count]));
    const categories = CATEGORY_ORDER.map((value) => ({
      value,
      label: CATEGORY_LABELS[value],
      count: counts[value] || 0
    }));

    const branchCounts = {};
    for (const row of streamCounts) {
      const stream = row._id.stream || "Common / First Year";
      branchCounts[stream] = branchCounts[stream] || {};
      branchCounts[stream][row._id.branch || "General / Common"] = row.count;
    }

    res.json({
      categories,
      totalBooks: Object.values(counts).reduce((sum, n) => sum + n, 0),
      freeCount,
      languages: LANGUAGES.map((value) => ({
        value,
        count: (byLanguage.find((row) => row._id === value) || {}).count || 0
      })),
      streams: STREAMS,
      branches: BRANCHES,
      branchCounts,
      subjects: subjects.sort(),
      subjectCodes: subjectCodes.sort(),
      universities: universities.sort(),
      genres: genres.filter(Boolean).sort(),
      pickupPoints: PICKUP_POINTS,
      conditions: CONDITIONS,
      colleges
    });
  })
);

router.get(
  "/wishlist",
  requireAuth,
  asyncHandler(async (req, res) => {
    const items = await Book.find({ _id: { $in: req.user.wishlist } })
      .populate("seller", "name avatarColor branch stream semester ratingAvg ratingCount phone email collegeEmailVerified studentIdVerified")
      .populate("college", "name shortName city");
    res.json({ items: items.map((book) => serializeBook(book, req.user)) });
  })
);

router.get(
  "/mine",
  requireAuth,
  asyncHandler(async (req, res) => {
    const items = await Book.find({ seller: req.user._id })
      .sort({ createdAt: -1 })
      .populate("seller", "name avatarColor")
      .populate("college", "name shortName city");
    res.json({ items: items.map((book) => serializeBook(book, req.user)) });
  })
);

router.get(
  "/:id",
  optionalAuth,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound("Book not found");
    const book = await Book.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }, { new: true })
      .populate("seller", "name avatarColor branch stream semester ratingAvg ratingCount phone email collegeEmailVerified studentIdVerified")
      .populate("college", "name shortName city university");
    if (!book) throw notFound("Book not found");

    const isOwner = req.user && String(book.seller._id) === String(req.user._id);
    const [related, offers, myOffer] = await Promise.all([
      Book.find({
        _id: { $ne: book._id },
        status: "available",
        $or: [{ subject: book.subject }, { semester: book.semester, branch: book.branch }]
      })
        .limit(4)
        .populate("seller", "name avatarColor")
        .populate("college", "name shortName city"),
      isOwner
        ? Offer.find({ book: book._id }).sort({ createdAt: -1 }).populate("buyer", "name avatarColor branch semester collegeEmailVerified studentIdVerified")
        : [],
      !isOwner && req.user ? Offer.findOne({ book: book._id, buyer: req.user._id }).sort({ createdAt: -1 }) : null
    ]);

    res.json({
      book: serializeBook(book, req.user),
      related: related.map((item) => serializeBook(item, req.user)),
      offers: offers.map(serializeOffer),
      myOffer: myOffer ? serializeOffer(myOffer) : null,
      isOwner
    });
  })
);

router.post(
  "/",
  requireAuth,
  validate(bookBody),
  asyncHandler(async (req, res) => {
    if (config.requireCollegeVerification && !req.user.collegeEmailVerified && req.user.role !== "admin") {
      throw forbidden("Verify your college email before listing a book");
    }
    const body = req.body;
    const category = resolveCategory(body.category, body.genre);
    const { stream, branch } = normalizeStreamBranch(body.branch, body.stream);
    const isFree = Boolean(body.isFree);
    const price = isFree ? 0 : body.price;
    if (!isFree && price >= body.mrp) {
      throw badRequest("Selling price should be lower than the original price", {
        price: "Selling price should be lower than the original price"
      });
    }
    if (isFree && !body.mrp) {
      throw badRequest("Enter the original price of the book, even when you are giving it away");
    }

    const college = req.user.college?._id || req.user.college;
    let university = body.university;
    if (!university && college) {
      const doc = await College.findById(college).select("university").lean();
      university = doc?.university || "";
    }

    const book = await Book.create({
      ...body,
      // Only academic listings belong to a semester.
      semester: category === "academic" ? body.semester : null,
      category,
      stream,
      branch,
      university,
      price,
      isFree,
      conditionScore: body.conditionScore ?? scoreFromMeter(body),
      seller: req.user._id,
      college,
      city: req.user.city
    });

    if (req.user.role === "student") {
      req.user.role = "seller";
      await req.user.save({ validateBeforeSave: false });
    }

    // Anyone waiting for this book gets an alert straight away.
    const rx = new RegExp(escapeRegex(book.subject || book.title), "i");
    const waiting = await BookRequest.find({
      status: "open",
      $or: [{ subjectCode: book.subjectCode && book.subjectCode.length ? book.subjectCode : rx }, { subject: rx }, { title: rx }]
    }).limit(50);
    if (waiting.length) {
      await Notification.insertMany(
        waiting.map((request) => ({
          user: request.requester,
          type: "wish-match",
          title: `${book.title} is now listed`,
          body: `Someone listed a copy for ${isFree ? "free" : `₹${price}`}. It matches your request.`,
          book: book._id,
          request: request._id
        }))
      );
      await BookRequest.updateMany(
        { _id: { $in: waiting.map((r) => r._id) } },
        { $inc: { matchCount: 1 }, $set: { lastMatchedAt: new Date() } }
      );
    }

    await book.populate("seller", "name avatarColor branch stream semester phone email collegeEmailVerified studentIdVerified");
    await book.populate("college", "name shortName city");
    res.status(201).json({ book: serializeBook(book, req.user), matchedRequests: waiting.length });
  })
);

router.patch(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const book = await Book.findById(req.params.id);
    if (!book) throw notFound("Book not found");
    const isOwner = String(book.seller) === String(req.user._id);
    if (!isOwner && req.user.role !== "admin") throw forbidden();

    const allowed = [
      "title",
      "author",
      "subject",
      "subjectCode",
      "university",
      "category",
      "genre",
      "language",
      "semester",
      "condition",
      "conditionScore",
      "penMarks",
      "highlighterMarks",
      "tornPages",
      "missingPages",
      "edition",
      "publisher",
      "mrp",
      "price",
      "isFree",
      "freeNote",
      "description",
      "highlights",
      "coverColor",
      "coverUrl",
      "pickupPoint",
      "pickupSpot",
      "status",
      "photos"
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) book[key] = req.body[key];
    }
    if (req.body.branch !== undefined || req.body.stream !== undefined) {
      const { stream, branch } = normalizeStreamBranch(req.body.branch ?? book.branch, req.body.stream ?? book.stream);
      book.stream = stream;
      book.branch = branch;
    }
    if (book.isFree) book.price = 0;
    if (book.category !== "academic") book.semester = null;
    if (!book.isFree && book.price >= book.mrp) throw badRequest("Selling price should be lower than the original price");
    if (book.status === "sold" && !book.soldAt) book.soldAt = new Date();
    await book.save();
    await book.populate("seller", "name avatarColor branch stream semester phone email collegeEmailVerified studentIdVerified");
    await book.populate("college", "name shortName city");
    res.json({ book: serializeBook(book, req.user) });
  })
);

router.post(
  "/:id/sold",
  requireAuth,
  asyncHandler(async (req, res) => {
    const book = await Book.findById(req.params.id);
    if (!book) throw notFound("Book not found");
    if (String(book.seller) !== String(req.user._id) && req.user.role !== "admin") throw forbidden();
    book.status = book.status === "sold" ? "available" : "sold";
    book.soldAt = book.status === "sold" ? new Date() : null;
    await book.save();
    await Bundle.updateMany({ books: book._id }, { status: book.status === "sold" ? "sold" : "available" });
    res.json({ book: serializeBook(book, req.user) });
  })
);

router.delete(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const book = await Book.findById(req.params.id);
    if (!book) throw notFound("Book not found");
    if (String(book.seller) !== String(req.user._id) && req.user.role !== "admin") throw forbidden();
    book.status = "removed";
    await book.save();
    await Bundle.updateMany({ books: book._id }, { status: "removed" });
    res.json({ ok: true, message: "Listing removed" });
  })
);

router.post(
  "/:id/wishlist",
  requireAuth,
  asyncHandler(async (req, res) => {
    const book = await Book.findById(req.params.id);
    if (!book) throw notFound("Book not found");
    const list = req.user.wishlist.map((id) => String(id));
    const id = String(book._id);
    const saved = list.includes(id);
    if (saved) {
      req.user.wishlist = req.user.wishlist.filter((entry) => String(entry) !== id);
      book.savedCount = Math.max(0, book.savedCount - 1);
    } else {
      req.user.wishlist.push(book._id);
      book.savedCount += 1;
    }
    await req.user.save({ validateBeforeSave: false });
    await book.save();
    res.json({ saved: !saved, savedCount: book.savedCount, wishlistCount: req.user.wishlist.length });
  })
);

export default router;
