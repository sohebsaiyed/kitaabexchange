import { Router } from "express";
import { z } from "zod";
import { BookRequest } from "../models/BookRequest.js";
import { Book } from "../models/Book.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { notFound, forbidden } from "../utils/ApiError.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { serializeBook, serializeRequest } from "../utils/serialize.js";
import { BRANCHES, LANGUAGES, STREAMS, normalizeStreamBranch } from "../utils/constants.js";

const router = Router();

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const matchingBooks = async (request) => {
  const rx = new RegExp(escapeRegex(request.subject || request.title), "i");
  const filter = {
    status: "available",
    $or: [
      ...(request.subjectCode ? [{ subjectCode: request.subjectCode }] : []),
      { subject: rx },
      { title: new RegExp(escapeRegex(request.title), "i") }
    ]
  };
  if (request.semester) filter.semester = request.semester;
  if (request.maxPrice) filter.price = { $lte: request.maxPrice };
  return Book.find(filter)
    .sort({ createdAt: -1 })
    .limit(8)
    .populate("seller", "name avatarColor branch semester collegeEmailVerified studentIdVerified")
    .populate("college", "name shortName city");
};

/** Open requests on campus, so a seller can look for someone to sell to. */
router.get(
  "/",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { status = "open", stream, semester, mine } = req.query;
    const filter = {};
    if (status !== "all") filter.status = status;
    if (stream && stream !== "all") filter.stream = stream;
    if (semester && semester !== "all") filter.semester = Number(semester);
    if (mine === "true") {
      if (!req.user) return res.json({ items: [] });
      filter.requester = req.user._id;
    }
    const items = await BookRequest.find(filter)
      .sort({ createdAt: -1 })
      .limit(60)
      .populate("requester", "name avatarColor branch semester collegeEmailVerified studentIdVerified")
      .populate("college", "shortName");
    res.json({ items: items.map(serializeRequest) });
  })
);

router.post(
  "/",
  requireAuth,
  validate(
    z.object({
      title: z.string().trim().min(2, "Which book are you looking for?").max(160),
      author: z.string().trim().max(120).optional().default(""),
      subject: z.string().trim().max(80).optional().default(""),
      subjectCode: z.string().trim().max(24).optional().default(""),
      stream: z.string().trim().max(40).optional().default(""),
      branch: z.string().trim().max(40).optional().default(""),
      semester: z.coerce.number().int().min(1).max(8).optional().nullable(),
      language: z.enum(LANGUAGES).optional().default("English"),
      maxPrice: z.coerce.number().min(0).max(100000).optional().default(0),
      note: z.string().trim().max(300).optional().default("")
    })
  ),
  asyncHandler(async (req, res) => {
    const { stream, branch } = normalizeStreamBranch(req.body.branch, req.body.stream);
    const request = await BookRequest.create({
      ...req.body,
      stream,
      branch,
      requester: req.user._id,
      college: req.user.college?._id || req.user.college || null
    });
    const matches = await matchingBooks(request);
    if (matches.length) {
      request.matchCount = matches.length;
      request.lastMatchedAt = new Date();
      await request.save();
    }
    await request.populate("requester", "name avatarColor branch semester collegeEmailVerified studentIdVerified");
    res.status(201).json({
      request: serializeRequest(request),
      matches: matches.map((book) => serializeBook(book, req.user))
    });
  })
);

router.get(
  "/:id/matches",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const request = await BookRequest.findById(req.params.id);
    if (!request) throw notFound("Request not found");
    const matches = await matchingBooks(request);
    res.json({ items: matches.map((book) => serializeBook(book, req.user)) });
  })
);

router.delete(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const request = await BookRequest.findById(req.params.id);
    if (!request) throw notFound("Request not found");
    if (String(request.requester) !== String(req.user._id) && req.user.role !== "admin") throw forbidden();
    request.status = "closed";
    await request.save();
    res.json({ ok: true });
  })
);

export default router;
