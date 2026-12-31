import { Router } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { Book } from "../models/Book.js";
import { Bundle } from "../models/Bundle.js";
import { College } from "../models/College.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, forbidden, notFound } from "../utils/ApiError.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { serializeBook } from "../utils/serialize.js";
import { BOOK_CATEGORIES, BRANCHES, CONDITIONS, GENRES } from "../utils/constants.js";
import { config } from "../config.js";

const router = Router();

const bookBody = z.object({
  title: z.string().trim().min(3, "Book title is required").max(160),
  author: z.string().trim().min(2, "Author is required").max(120),
  subject: z.string().trim().min(2, "Subject is required").max(80),
  category: z.enum(BOOK_CATEGORIES).optional().default("academic"),
  genre: z.union([z.enum(GENRES), z.null()]).optional().default(null),
  semester: z.coerce.number().int().min(1, "Pick a semester").max(8).optional().default(1),
  branch: z.enum(BRANCHES).optional().default("Common / First Year"),
  condition: z.enum(CONDITIONS),
  edition: z.string().trim().max(60).optional().default(""),
  publisher: z.string().trim().max(80).optional().default(""),
  mrp: z.coerce.number().min(1, "Enter the original price").max(100000),
  price: z.coerce.number().min(1, "Enter your selling price").max(100000),
  description: z.string().trim().max(1200).optional().default(""),
  highlights: z.array(z.string().trim().max(80)).max(6).optional().default([]),
  coverColor: z.string().trim().max(20).optional().default("indigo"),
  pickupSpot: z.string().trim().max(120).optional().default(""),
  photos: z.array(z.string().trim().max(300)).max(4).optional().default([])
});

router.get(
  "/",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const {
      search = "",
      category,
      genre,
      semester,
      branch,
      condition,
      college,
      subject,
      minPrice,
      maxPrice,
      sort = "newest",
      page = 1,
      limit = 12,
      status = "available"
    } = req.query;

    const filter = {};
    if (status && status !== "all") filter.status = status;
    if (category && category !== "all") filter.category = category;
    if (genre && genre !== "all") filter.genre = genre;
    if (semester && semester !== "all") filter.semester = Number(semester);
    if (branch && branch !== "all") filter.branch = branch;
    if (condition && condition !== "all") filter.condition = condition;
    if (college && college !== "all" && mongoose.isValidObjectId(college)) filter.college = college;
    if (subject && subject !== "all") filter.subject = subject;
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (search.trim()) {
      const safe = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const rx = new RegExp(safe, "i");
      filter.$or = [
        { title: rx },
        { author: rx },
        { subject: rx },
        { branch: rx },
        { genre: rx },
        { category: rx },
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
    const pageSize = Math.min(48, Math.max(1, Number(limit) || 12));

    const [items, total] = await Promise.all([
      Book.find(filter)
        .sort(sortMap[sort] || sortMap.newest)
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize)
        .populate("seller", "name avatarColor branch semester ratingAvg ratingCount phone email")
        .populate("college", "name shortName city"),
      Book.countDocuments(filter)
    ]);

    res.json({
      items: items.map((book) => serializeBook(book, req.user)),
      total,
      page: pageNumber,
      pages: Math.max(1, Math.ceil(total / pageSize)),
      pageSize
    });
  })
);

router.get(
  "/facets",
  asyncHandler(async (_req, res) => {
    const [subjects, genres, colleges] = await Promise.all([
      Book.distinct("subject", { status: "available", category: { $ne: "general" } }),
      Book.distinct("genre", { status: "available", genre: { $ne: null } }),
      College.find({ active: true }).select("name shortName city isPilot").lean()
    ]);
    res.json({ subjects: subjects.sort(), genres: genres.filter(Boolean).sort(), colleges });
  })
);

router.get(
  "/wishlist",
  requireAuth,
  asyncHandler(async (req, res) => {
    const items = await Book.find({ _id: { $in: req.user.wishlist } })
      .populate("seller", "name avatarColor branch semester ratingAvg ratingCount phone email")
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
    const book = await Book.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    )
      .populate("seller", "name avatarColor branch semester ratingAvg ratingCount phone email college")
      .populate("college", "name shortName city university");
    if (!book) throw notFound("Book not found");
    const related = await Book.find({
      _id: { $ne: book._id },
      status: "available",
      $or: [{ subject: book.subject }, { semester: book.semester, branch: book.branch }]
    })
      .limit(4)
      .populate("seller", "name avatarColor")
      .populate("college", "name shortName city");
    res.json({
      book: serializeBook(book, req.user),
      related: related.map((item) => serializeBook(item, req.user))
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
    if (req.body.price >= req.body.mrp) {
      throw badRequest("Selling price should be lower than the original price", {
        price: "Selling price should be lower than the original price"
      });
    }
    const book = await Book.create({
      ...req.body,
      seller: req.user._id,
      college: req.user.college?._id || req.user.college,
      city: req.user.city
    });
    if (req.user.role === "student") {
      req.user.role = "seller";
      await req.user.save({ validateBeforeSave: false });
    }
    await book.populate("seller", "name avatarColor branch semester phone email");
    await book.populate("college", "name shortName city");
    res.status(201).json({ book: serializeBook(book, req.user) });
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
      "semester",
      "branch",
      "condition",
      "edition",
      "publisher",
      "mrp",
      "price",
      "description",
      "highlights",
      "coverColor",
      "pickupSpot",
      "status",
      "photos"
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) book[key] = req.body[key];
    }
    if (book.price >= book.mrp) throw badRequest("Selling price should be lower than the original price");
    if (book.status === "sold" && !book.soldAt) book.soldAt = new Date();
    await book.save();
    await book.populate("seller", "name avatarColor branch semester phone email");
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
