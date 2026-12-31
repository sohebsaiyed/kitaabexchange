import { ChatThread } from "../models/ChatThread.js";
import { Message } from "../models/Message.js";
import { Book } from "../models/Book.js";

const unreadKey = (id) => String(id);

export async function getOrCreateThread({ bookId, buyerId }) {
  const book = await Book.findById(bookId).populate("seller", "name avatarColor");
  if (!book) {
    const error = new Error("Book not found");
    error.status = 404;
    throw error;
  }
  if (String(book.seller._id) === String(buyerId)) {
    const error = new Error("This is your own listing");
    error.status = 400;
    throw error;
  }
  let thread = await ChatThread.findOne({ book: book._id, buyer: buyerId, seller: book.seller._id });
  if (!thread) {
    thread = await ChatThread.create({
      book: book._id,
      buyer: buyerId,
      seller: book.seller._id,
      lastMessage: "",
      lastMessageAt: new Date(),
      unread: {}
    });
  }
  return thread;
}

export async function createMessage({ thread, sender, text }) {
  const trimmed = String(text || "").trim().slice(0, 2000);
  if (!trimmed) {
    const error = new Error("Message is empty");
    error.status = 400;
    throw error;
  }
  const message = await Message.create({ thread: thread._id, sender, text: trimmed, readBy: [sender] });

  const recipient = String(thread.buyer) === String(sender) ? thread.seller : thread.buyer;
  const current = thread.unread?.get(unreadKey(recipient)) || 0;
  thread.unread.set(unreadKey(recipient), current + 1);
  thread.lastMessage = trimmed;
  thread.lastMessageAt = new Date();
  await thread.save();

  const populated = await message.populate("sender", "name avatarColor");
  return { message: populated, recipient };
}

export async function markRead({ thread, userId }) {
  thread.unread.set(unreadKey(userId), 0);
  await thread.save();
  await Message.updateMany({ thread: thread._id, readBy: { $ne: userId } }, { $addToSet: { readBy: userId } });
}

export function threadSummary(thread, viewerId) {
  const raw = thread.toObject ? thread.toObject() : thread;
  const isBuyer = String(raw.buyer?._id || raw.buyer) === String(viewerId);
  const counterpart = isBuyer ? raw.seller : raw.buyer;
  return {
    id: raw._id,
    book: raw.book
      ? {
          id: raw.book._id,
          title: raw.book.title,
          price: raw.book.price,
          condition: raw.book.condition,
          coverColor: raw.book.coverColor,
          status: raw.book.status,
          author: raw.book.author
        }
      : null,
    counterpart: counterpart
      ? {
          id: counterpart._id,
          name: counterpart.name,
          avatarColor: counterpart.avatarColor,
          branch: counterpart.branch,
          semester: counterpart.semester
        }
      : null,
    role: isBuyer ? "buyer" : "seller",
    lastMessage: raw.lastMessage,
    lastMessageAt: raw.lastMessageAt,
    unread: raw.unread?.get?.(String(viewerId)) || raw.unread?.[String(viewerId)] || 0
  };
}
