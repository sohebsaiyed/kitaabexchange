import { Router } from "express";
import { z } from "zod";
import { Book } from "../models/Book.js";
import { Note } from "../models/Note.js";
import { User } from "../models/User.js";
import { Report } from "../models/Report.js";
import { ChatThread } from "../models/ChatThread.js";
import { Message } from "../models/Message.js";
import { College } from "../models/College.js";
import { Notification } from "../models/Notification.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, notFound } from "../utils/ApiError.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { serializeBook, serializeNote } from "../utils/serialize.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get(
  "/overview",
  asyncHandler(async (_req, res) => {
    const [books, availableBooks, soldBooks, notes, students, reports, messages, colleges] = await Promise.all([
      Book.countDocuments({ status: { $ne: "removed" } }),
      Book.countDocuments({ status: "available" }),
      Book.countDocuments({ status: "sold" }),
      Note.countDocuments({ status: "active" }),
      User.countDocuments({ role: { $ne: "admin" } }),
      Report.countDocuments({ status: "open" }),
      Message.countDocuments(),
      College.countDocuments({ active: true })
    ]);

    const savingsAgg = await Book.aggregate([
      { $match: { status: { $in: ["available", "sold"] } } },
      { $group: { _id: null, mrp: { $sum: "$mrp" }, price: { $sum: "$price" } } }
    ]);
    const savingsTotal = savingsAgg[0] ? savingsAgg[0].mrp - savingsAgg[0].price : 0;

    const byBranch = await Book.aggregate([
      { $match: { status: "available" } },
      { $group: { _id: "$branch", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 }
    ]);

    const bySemester = await Book.aggregate([
      { $match: { status: "available" } },
      { $group: { _id: "$semester", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    const recentUsers = await User.find({ role: { $ne: "admin" } })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("college", "shortName");

    const recentReports = await Report.find({ status: "open" })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("reporter", "name");

    res.json({
      counts: {
        books,
        availableBooks,
        soldBooks,
        notes,
        students,
        openReports: reports,
        messages,
        colleges,
        chats: await ChatThread.countDocuments()
      },
      savingsTotal,
      byBranch: byBranch.map((row) => ({ label: row._id, count: row.count })),
      bySemester: bySemester.map((row) => ({ semester: row._id, count: row.count })),
      recentUsers: recentUsers.map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        college: u.college?.shortName,
        createdAt: u.createdAt
      })),
      recentReports: recentReports.map((r) => ({
        id: r._id,
        targetType: r.targetType,
        targetLabel: r.targetLabel,
        reason: r.reason,
        reporter: r.reporter?.name,
        createdAt: r.createdAt
      }))
    });
  })
);

router.get(
  "/users",
  asyncHandler(async (req, res) => {
    const { search = "", role = "all", page = 1, limit = 20 } = req.query;
    const filter = {};
    if (role !== "all") filter.role = role;
    if (search.trim()) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: rx }, { email: rx }];
    }
    const pageNumber = Math.max(1, Number(page));
    const pageSize = Math.min(100, Number(limit));
    const [items, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize)
        .populate("college", "shortName name"),
      User.countDocuments(filter)
    ]);
    res.json({
      items: items.map((u) => ({
        ...u.toPublic(),
        college: u.college ? { id: u.college._id, name: u.college.name, shortName: u.college.shortName } : null
      })),
      total,
      page: pageNumber,
      pages: Math.max(1, Math.ceil(total / pageSize))
    });
  })
);

router.patch(
  "/users/:id",
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id).populate("college");
    if (!user) throw notFound("Student not found");
    const { role, suspended, collegeEmailVerified } = req.body;
    if (role) {
      if (!["student", "seller", "admin"].includes(role)) throw badRequest("Unknown role");
      user.role = role;
    }
    if (typeof suspended === "boolean") user.suspended = suspended;
    if (typeof collegeEmailVerified === "boolean") user.collegeEmailVerified = collegeEmailVerified;
    await user.save({ validateBeforeSave: false });
    res.json({ user: user.toPublic() });
  })
);

router.get(
  "/books",
  asyncHandler(async (req, res) => {
    const { status = "all", page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status !== "all") filter.status = status;
    const pageNumber = Math.max(1, Number(page));
    const pageSize = Math.min(100, Number(limit));
    const [items, total] = await Promise.all([
      Book.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize)
        .populate("seller", "name email avatarColor")
        .populate("college", "shortName"),
      Book.countDocuments(filter)
    ]);
    res.json({ items: items.map((b) => serializeBook(b)), total, page: pageNumber, pages: Math.max(1, Math.ceil(total / pageSize)) });
  })
);

router.patch(
  "/books/:id",
  asyncHandler(async (req, res) => {
    const book = await Book.findById(req.params.id);
    if (!book) throw notFound("Listing not found");
    const { status } = req.body;
    if (!["available", "reserved", "sold", "removed"].includes(status)) throw badRequest("Unknown status");
    book.status = status;
    if (status === "sold") book.soldAt = new Date();
    await book.save();
    res.json({ ok: true, status: book.status });
  })
);

router.get(
  "/notes",
  asyncHandler(async (req, res) => {
    const { status = "all" } = req.query;
    const filter = {};
    if (status !== "all") filter.status = status;
    const items = await Note.find(filter)
      .sort({ createdAt: -1 })
      .limit(60)
      .populate("uploader", "name email avatarColor")
      .populate("college", "shortName");
    res.json({ items: items.map(serializeNote) });
  })
);

router.patch(
  "/notes/:id",
  asyncHandler(async (req, res) => {
    const note = await Note.findById(req.params.id);
    if (!note) throw notFound("Note not found");
    const { status } = req.body;
    if (!["active", "removed"].includes(status)) throw badRequest("Unknown status");
    note.status = status;
    await note.save();
    res.json({ ok: true, status: note.status });
  })
);

router.get(
  "/reports",
  asyncHandler(async (req, res) => {
    const { status = "open" } = req.query;
    const filter = status === "all" ? {} : { status };
    const items = await Report.find(filter)
      .sort({ createdAt: -1 })
      .limit(80)
      .populate("reporter", "name email avatarColor")
      .populate("handledBy", "name");
    res.json({
      items: items.map((r) => ({
        id: r._id,
        targetType: r.targetType,
        targetId: r.targetId,
        targetLabel: r.targetLabel,
        reason: r.reason,
        details: r.details,
        status: r.status,
        reporter: r.reporter ? { name: r.reporter.name, email: r.reporter.email } : null,
        handledBy: r.handledBy?.name || null,
        resolutionNote: r.resolutionNote,
        createdAt: r.createdAt
      }))
    });
  })
);

router.patch(
  "/reports/:id",
  asyncHandler(async (req, res) => {
    const { action, note = "" } = req.body;
    const report = await Report.findById(req.params.id);
    if (!report) throw notFound("Report not found");
    if (!["resolve", "dismiss", "remove-target"].includes(action)) throw badRequest("Unknown action");

    if (action === "remove-target") {
      if (report.targetType === "book") await Book.findByIdAndUpdate(report.targetId, { status: "removed" });
      if (report.targetType === "note") await Note.findByIdAndUpdate(report.targetId, { status: "removed" });
      report.status = "resolved";
    } else {
      report.status = action === "resolve" ? "resolved" : "dismissed";
    }
    report.resolutionNote = note;
    report.handledBy = req.user._id;
    report.handledAt = new Date();
    await report.save();
    res.json({ ok: true, status: report.status });
  })
);

router.get(
  "/colleges",
  asyncHandler(async (_req, res) => {
    const items = await College.find().sort({ isPilot: -1, name: 1 }).lean();
    const counts = await User.aggregate([{ $group: { _id: "$college", students: { $sum: 1 } } }]);
    const map = new Map(counts.map((c) => [String(c._id), c.students]));
    res.json({
      items: items.map((c) => ({
        id: c._id,
        name: c.name,
        shortName: c.shortName,
        city: c.city,
        university: c.university,
        isPilot: c.isPilot,
        emailDomains: c.emailDomains,
        students: map.get(String(c._id)) || 0
      }))
    });
  })
);

/** Student ID cards waiting for a human look. */
router.get(
  "/student-ids",
  asyncHandler(async (req, res) => {
    const status = req.query.status || "pending";
    const filter = status === "all" ? { studentIdStatus: { $ne: "none" } } : { studentIdStatus: status };
    const users = await User.find(filter)
      .sort({ updatedAt: -1 })
      .limit(60)
      .populate("college", "shortName");
    res.json({
      items: users.map((user) => ({
        id: user._id,
        name: user.name,
        email: user.email,
        college: user.college?.shortName || "",
        stream: user.stream,
        branch: user.branch,
        studentIdNumber: user.studentIdNumber,
        studentIdProof: user.studentIdProof,
        studentIdStatus: user.studentIdStatus,
        studentIdVerified: user.studentIdVerified,
        studentIdNote: user.studentIdNote,
        submittedAt: user.updatedAt
      }))
    });
  })
);

/** Approve or reject a student ID, and tell the student either way. */
router.patch(
  "/users/:id/student-id",
  asyncHandler(async (req, res) => {
    const action = req.body?.action;
    if (!["verify", "reject"].includes(action)) throw badRequest("Send action: verify or reject");
    const user = await User.findById(req.params.id).populate("college", "shortName");
    if (!user) throw notFound("Student not found");
    if (user.studentIdStatus !== "pending") throw badRequest("This card is not waiting for review");

    user.studentIdVerified = action === "verify";
    user.studentIdStatus = action === "verify" ? "verified" : "rejected";
    user.studentIdNote = String(req.body?.note || "").slice(0, 200);
    await user.save({ validateBeforeSave: false });

    await Notification.create({
      user: user._id,
      type: "verification",
      title: action === "verify" ? "Student ID verified" : "Student ID not accepted",
      body:
        action === "verify"
          ? "Your badge now shows on every listing and message."
          : user.studentIdNote || "Send a clearer photo of the card from your profile."
    });

    res.json({ user: user.toPublic() });
  })
);

export default router;