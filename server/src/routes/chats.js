import { Router } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { ChatThread } from "../models/ChatThread.js";
import { Message } from "../models/Message.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, forbidden, notFound } from "../utils/ApiError.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createMessage, getOrCreateThread, markRead, threadSummary } from "../services/chat.js";

const router = Router();

const populateThread = (query) =>
  query
    .populate("book", "title price condition coverColor status author")
    .populate("buyer", "name avatarColor branch semester")
    .populate("seller", "name avatarColor branch semester");

const assertMember = (thread, userId) => {
  const member =
    String(thread.buyer?._id || thread.buyer) === String(userId) ||
    String(thread.seller?._id || thread.seller) === String(userId);
  if (!member) throw forbidden("This chat is not yours");
};

router.get(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const threads = await populateThread(
      ChatThread.find({ $or: [{ buyer: req.user._id }, { seller: req.user._id }] }).sort({ lastMessageAt: -1 })
    );
    const items = threads.map((thread) => threadSummary(thread, req.user._id));
    const unreadTotal = items.reduce((sum, item) => sum + (item.unread || 0), 0);
    res.json({ items, unreadTotal });
  })
);

router.post(
  "/",
  requireAuth,
  validate(z.object({ bookId: z.string().trim().min(1) })),
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.body.bookId)) throw badRequest("Unknown book");
    const thread = await getOrCreateThread({ bookId: req.body.bookId, buyerId: req.user._id });
    const populated = await populateThread(ChatThread.findById(thread._id));
    res.status(201).json({ thread: threadSummary(populated, req.user._id) });
  })
);

router.get(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const thread = await populateThread(ChatThread.findById(req.params.id));
    if (!thread) throw notFound("Chat not found");
    assertMember(thread, req.user._id);
    const messages = await Message.find({ thread: thread._id })
      .sort({ createdAt: 1 })
      .limit(300)
      .populate("sender", "name avatarColor");
    await markRead({ thread, userId: req.user._id });
    res.json({
      thread: threadSummary(thread, req.user._id),
      messages: messages.map((m) => ({
        id: m._id,
        text: m.text,
        kind: m.kind,
        sender: { id: m.sender?._id, name: m.sender?.name, avatarColor: m.sender?.avatarColor },
        mine: String(m.sender?._id) === String(req.user._id),
        createdAt: m.createdAt
      }))
    });
  })
);

router.post(
  "/:id/messages",
  requireAuth,
  validate(z.object({ text: z.string().trim().min(1, "Type a message").max(2000) })),
  asyncHandler(async (req, res) => {
    const thread = await ChatThread.findById(req.params.id);
    if (!thread) throw notFound("Chat not found");
    assertMember(thread, req.user._id);
    const { message, recipient } = await createMessage({ thread, sender: req.user._id, text: req.body.text });

    const io = req.app.get("io");
    if (io) {
      const payload = {
        threadId: String(thread._id),
        message: {
          id: message._id,
          text: message.text,
          kind: message.kind,
          sender: { id: message.sender._id, name: message.sender.name, avatarColor: message.sender.avatarColor },
          createdAt: message.createdAt
        }
      };
      io.to(`thread:${thread._id}`).emit("chat:message", payload);
      io.to(`user:${recipient}`).emit("chat:notify", {
        threadId: String(thread._id),
        preview: message.text.slice(0, 90),
        senderName: message.sender.name,
        at: message.createdAt
      });
    }

    res.status(201).json({
      message: {
        id: message._id,
        text: message.text,
        kind: message.kind,
        sender: { id: message.sender._id, name: message.sender.name, avatarColor: message.sender.avatarColor },
        mine: true,
        createdAt: message.createdAt
      }
    });
  })
);

router.post(
  "/:id/read",
  requireAuth,
  asyncHandler(async (req, res) => {
    const thread = await ChatThread.findById(req.params.id);
    if (!thread) throw notFound("Chat not found");
    assertMember(thread, req.user._id);
    await markRead({ thread, userId: req.user._id });
    res.json({ ok: true });
  })
);

export default router;
