import mongoose from "mongoose";

/**
 * In-app alert. Used for "a book you asked for is now listed", offers and
 * verification results, so a student never has to hunt for the change.
 */
const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: {
      type: String,
      enum: ["wish-match", "offer", "offer-response", "verification", "system"],
      default: "system",
      index: true
    },
    title: { type: String, required: true, maxlength: 140 },
    body: { type: String, default: "", maxlength: 300 },
    book: { type: mongoose.Schema.Types.ObjectId, ref: "Book", default: null },
    request: { type: mongoose.Schema.Types.ObjectId, ref: "BookRequest", default: null },
    offer: { type: mongoose.Schema.Types.ObjectId, ref: "Offer", default: null },
    read: { type: Boolean, default: false, index: true }
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

export const Notification = mongoose.model("Notification", notificationSchema);
