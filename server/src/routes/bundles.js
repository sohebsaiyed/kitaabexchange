import { Router } from "express";
import { z } from "zod";
import { Bundle } from "../models/Bundle.js";
import { Book } from "../models/Book.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, forbidden, notFound } from "../utils/ApiError.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { serializeBundle } from "../utils/serialize.js";

const router = Router();

router.get(
  "/",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { semester, branch } = req.query;
    const filter = { status: "available" };
    if (semester && semester !== "all") filter.semester = Number(semester);
    if (branch && branch !== "all") filter.branch = branch;
    const items = await Bundle.find(filter)
      .sort({ createdAt: -1 })
      .populate("seller", "name avatarColor branch semester")
      .populate("college", "name shortName")
      .populate("books", "title author subject price mrp coverColor condition");
    res.json({ items: items.map(serializeBundle) });
  })
);

router.get(
  "/mine",
  requireAuth,
  asyncHandler(async (req, res) => {
    const items = await Bundle.find({ seller: req.user._id })
      .populate("seller", "name avatarColor")
      .populate("college", "name shortName")
      .populate("books", "title author subject price mrp coverColor condition");
    res.json({ items: items.map(serializeBundle) });
  })
);

router.post(
  "/",
  requireAuth,
  validate(
    z.object({
      title: z.string().trim().min(4, "Give the bundle a name").max(140),
      description: z.string().trim().max(600).optional().default(""),
      bookIds: z.array(z.string()).min(2, "Pick at least two of your books"),
      price: z.coerce.number().min(1, "Enter the bundle price")
    })
  ),
  asyncHandler(async (req, res) => {
    const books = await Book.find({ _id: { $in: req.body.bookIds }, seller: req.user._id, status: "available" });
    if (books.length !== req.body.bookIds.length) {
      throw badRequest("You can only bundle your own available listings");
    }
    const listTotal = books.reduce((sum, b) => sum + b.price, 0);
    if (req.body.price >= listTotal) {
      throw badRequest("Bundle price should be lower than the total of the individual prices");
    }
    const bundle = await Bundle.create({
      title: req.body.title,
      description: req.body.description,
      price: req.body.price,
      books: books.map((b) => b._id),
      seller: req.user._id,
      college: req.user.college?._id || req.user.college,
      semester: books[0].semester,
      branch: books[0].branch
    });
    await Book.updateMany({ _id: { $in: books.map((b) => b._id) } }, { isBundlePart: true });
    await bundle.populate("seller", "name avatarColor");
    await bundle.populate("college", "name shortName");
    await bundle.populate("books", "title author subject price mrp coverColor condition");
    res.status(201).json({ bundle: serializeBundle(bundle) });
  })
);

router.get(
  "/:id",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const bundle = await Bundle.findById(req.params.id)
      .populate("seller", "name avatarColor branch semester phone email")
      .populate("college", "name shortName")
      .populate("books", "title author subject price mrp coverColor condition seller");
    if (!bundle) throw notFound("Bundle not found");
    res.json({ bundle: serializeBundle(bundle) });
  })
);

router.delete(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const bundle = await Bundle.findById(req.params.id);
    if (!bundle) throw notFound();
    if (String(bundle.seller) !== String(req.user._id) && req.user.role !== "admin") throw forbidden();
    bundle.status = "removed";
    await bundle.save();
    res.json({ ok: true });
  })
);

export default router;
