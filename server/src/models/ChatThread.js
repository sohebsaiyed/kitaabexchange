import mongoose from "mongoose";

const chatThreadSchema = new mongoose.Schema(
  {
    book: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    lastMessage: { type: String, default: "" },
    lastMessageAt: { type: Date, default: Date.now },
    unread: {
      type: Map,
      of: Number,
      default: {}
    },
    archivedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }]
  },
  { timestamps: true }
);

chatThreadSchema.index({ book: 1, buyer: 1, seller: 1 }, { unique: true });
chatThreadSchema.index({ lastMessageAt: -1 });

export const ChatThread = mongoose.model("ChatThread", chatThreadSchema);
