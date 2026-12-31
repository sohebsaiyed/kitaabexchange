import { Router } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { Offer } from "../models/Offer.js";
import { Book } from "../models/Book.js";
import { Notification } from "../models/Notification.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, forbidden, notFound } from "../utils/ApiError.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { serializeOffer } from "../utils/serialize.js";
import { createMessage, getOrCreateThread } from "../services/chat.js";

const router = Router();
const populate = (query) =>
  query
    .populate("buyer", "name avatarColor branch semester collegeEmailVerified studentIdVerified")
    .populate("seller", "name avatarColor branch semester collegeEmailVerified studentIdVerified")
    .populate("book", "title price isFree coverColor coverUrl status seller");

const notify = async (payload) => {
  try {
    await Notification.create(payload);
  } catch {
    // an alert must never break the offer itself
  }
};

/** Make an offer on a listing. One live offer per buyer per book. */
router.post(
  "/",
  requireAuth,
  validate(
    z.object({
      bookId: z.string().trim().min(1),
      amount: z.coerce.number().min(0, "Enter your offer").max(100000),
      message: z.string().trim().max(300).optional().default("")
    })
  ),
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.body.bookId)) throw badRequest("Unknown book");
    const book = await Book.findById(req.body.bookId);
    if (!book) throw notFound("Book not found");
    if (String(book.seller) === String(req.user._id)) throw badRequest("This is your own listing");
    if (book.status !== "available") throw badRequest("This book is no longer available");
    if (book.isFree) throw badRequest("This book is free, just message the seller");
    if (req.body.amount >= book.price) {
      throw badRequest("Offer a little below the asking price, or buy it at the listed price");
    }

    const thread = await getOrCreateThread({ bookId: book._id, buyerId: req.user._id });

    let offer = await Offer.findOne({ book: book._id, buyer: req.user._id, status: { $in: ["pending", "countered"] } });
    if (offer) {
      offer.amount = req.body.amount;
      offer.message = req.body.message;
      offer.status = "pending";
      offer.counterAmount = null;
      offer.thread = thread._id;
    } else {
      offer = new Offer({
        book: book._id,
        buyer: req.user._id,
        seller: book.seller,
        amount: req.body.amount,
        message: req.body.message,
        thread: thread._id
      });
    }
    await offer.save();

    const pending = await Offer.countDocuments({ book: book._id, status: { $in: ["pending", "countered"] } });
    const lowest = await Offer.find({ book: book._id, status: { $in: ["pending", "countered"] } })
      .sort({ amount: 1 })
      .limit(1);
    book.offerCount = pending;
    book.lowestOffer = lowest[0]?.amount || 0;
    await book.save();

    // The offer also lands in the chat, so the negotiation reads in one place.
    await createMessage({
      thread,
      sender: req.user._id,
      text: `Offer: ₹${req.body.amount}${req.body.message ? ` — ${req.body.message}` : ""}`,
      kind: "system"
    });

    await notify({
      user: book.seller,
      type: "offer",
      title: `${req.user.name} offered ₹${req.body.amount}`,
      body: `${book.title} — open the chat to accept, counter or decline.`,
      book: book._id,
      offer: offer._id
    });

    const populated = await populate(Offer.findById(offer._id));
    res.status(201).json({ offer: serializeOffer(populated) });
  })
);

/** Every offer the signed in student has made or received. */
router.get(
  "/mine",
  requireAuth,
  asyncHandler(async (req, res) => {
    const [sent, received] = await Promise.all([
      populate(Offer.find({ buyer: req.user._id }).sort({ createdAt: -1 }).limit(50)),
      populate(Offer.find({ seller: req.user._id }).sort({ createdAt: -1 }).limit(50))
    ]);
    res.json({
      sent: sent.map(serializeOffer),
      received: received.map(serializeOffer),
      pendingReceived: received.filter((offer) => ["pending", "countered"].includes(offer.status)).length
    });
  })
);

router.get(
  "/book/:bookId",
  requireAuth,
  asyncHandler(async (req, res) => {
    const book = await Book.findById(req.params.bookId).select("seller title");
    if (!book) throw notFound("Book not found");
    if (String(book.seller) !== String(req.user._id) && req.user.role !== "admin") {
      const mine = await populate(Offer.find({ book: book._id, buyer: req.user._id }));
      return res.json({ offers: mine.map(serializeOffer) });
    }
    const offers = await populate(Offer.find({ book: book._id }).sort({ amount: -1 }));
    res.json({ offers: offers.map(serializeOffer) });
  })
);

/** Accept, decline or counter. Only the seller can answer an offer. */
router.post(
  "/:id/respond",
  requireAuth,
  validate(
    z.object({
      action: z.enum(["accept", "decline", "counter"]),
      counterAmount: z.coerce.number().min(0).max(100000).optional(),
      note: z.string().trim().max(200).optional().default("")
    })
  ),
  asyncHandler(async (req, res) => {
    const offer = await Offer.findById(req.params.id);
    if (!offer) throw notFound("Offer not found");
    const isSeller = String(offer.seller) === String(req.user._id);
    if (!isSeller) throw forbidden("Only the seller can answer this offer");
    if (!["pending", "countered"].includes(offer.status)) throw badRequest("This offer is already closed");

    const { action, counterAmount, note } = req.body;
    if (action === "counter") {
      if (!counterAmount) throw badRequest("Enter the counter amount");
      if (counterAmount >= 0 && counterAmount <= offer.amount) {
        throw badRequest("A counter offer should be higher than what the buyer offered");
      }
      offer.status = "countered";
      offer.counterAmount = counterAmount;
      offer.responseNote = note;
      offer.respondedAt = new Date();
    } else if (action === "accept") {
      offer.status = "accepted";
      offer.responseNote = note;
      offer.respondedAt = new Date();
      await Book.updateOne({ _id: offer.book }, { $set: { status: "reserved" } });
      await Offer.updateMany(
        { book: offer.book, _id: { $ne: offer._id }, status: { $in: ["pending", "countered"] } },
        { $set: { status: "declined", respondedAt: new Date(), responseNote: "Another offer was accepted" } }
      );
      await Book.updateOne({ _id: offer.book }, { $set: { offerCount: 0, lowestOffer: 0 } });
    } else {
      offer.status = "declined";
      offer.responseNote = note;
      offer.respondedAt = new Date();
    }
    await offer.save();

    if (offer.thread) {
      const thread = { _id: offer.thread, buyer: offer.buyer, seller: offer.seller, unread: new Map() };
      const label =
        action === "accept"
          ? `Offer accepted at ₹${offer.amount}`
          : action === "counter"
          ? `Seller countered with ₹${offer.counterAmount}`
          : "Offer declined";
      await createMessage({ thread, sender: req.user._id, text: label, kind: "system" });
    }

    await notify({
      user: offer.buyer,
      type: "offer-response",
      title:
        action === "accept"
          ? `Your offer of ₹${offer.amount} was accepted`
          : action === "counter"
          ? `Seller countered at ₹${offer.counterAmount}`
          : "Your offer was declined",
      body: note || "Open the chat to reply.",
      book: offer.book,
      offer: offer._id
    });

    const populated = await populate(Offer.findById(offer._id));
    res.json({ offer: serializeOffer(populated) });
  })
);

/** A buyer can also accept the seller's counter offer. */
router.post(
  "/:id/accept-counter",
  requireAuth,
  asyncHandler(async (req, res) => {
    const offer = await Offer.findById(req.params.id);
    if (!offer) throw notFound("Offer not found");
    if (String(offer.buyer) !== String(req.user._id)) throw forbidden();
    if (offer.status !== "countered") throw badRequest("There is no counter offer to accept");
    offer.status = "accepted";
    offer.amount = offer.counterAmount;
    offer.respondedAt = new Date();
    await offer.save();
    await Book.updateOne({ _id: offer.book }, { $set: { status: "reserved", offerCount: 0, lowestOffer: 0 } });
    await notify({
      user: offer.seller,
      type: "offer-response",
      title: `${req.user.name} accepted your counter of ₹${offer.amount}`,
      body: "Agree a pickup point in the chat.",
      book: offer.book,
      offer: offer._id
    });
    const populated = await populate(Offer.findById(offer._id));
    res.json({ offer: serializeOffer(populated) });
  })
);

router.post(
  "/:id/withdraw",
  requireAuth,
  asyncHandler(async (req, res) => {
    const offer = await Offer.findById(req.params.id);
    if (!offer) throw notFound("Offer not found");
    if (String(offer.buyer) !== String(req.user._id)) throw forbidden();
    if (!["pending", "countered"].includes(offer.status)) throw badRequest("This offer is already closed");
    offer.status = "withdrawn";
    await offer.save();
    const remaining = await Offer.countDocuments({ book: offer.book, status: { $in: ["pending", "countered"] } });
    await Book.updateOne({ _id: offer.book }, { $set: { offerCount: remaining } });
    const populated = await populate(Offer.findById(offer._id));
    res.json({ offer: serializeOffer(populated) });
  })
);

export default router;
