import mongoose from "mongoose";
import { OFFER_STATUS } from "../utils/constants.js";

/**
 * A price offer on a listing: the "Make an Offer" half of the negotiation.
 * Every offer keeps its own history so a counter-offer reads like a thread
 * instead of overwriting the first number.
 */
const offerSchema = new mongoose.Schema(
  {
    book: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true, index: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    amount: { type: Number, required: true, min: 0, max: 100000 },
    message: { type: String, default: "", maxlength: 300 },
    status: { type: String, enum: OFFER_STATUS, default: "pending", index: true },
    // Set when the seller counters; the buyer can accept it from the chat.
    counterAmount: { type: Number, default: null },
    thread: { type: mongoose.Schema.Types.ObjectId, ref: "ChatThread", default: null },
    respondedAt: { type: Date, default: null },
    responseNote: { type: String, default: "", maxlength: 200 }
  },
  { timestamps: true }
);

offerSchema.index({ book: 1, buyer: 1, status: 1 });
offerSchema.index({ seller: 1, status: 1, createdAt: -1 });

export const Offer = mongoose.model("Offer", offerSchema);
