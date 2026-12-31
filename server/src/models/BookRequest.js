import mongoose from "mongoose";
import { BRANCHES, LANGUAGES, REQUEST_STATUS, STREAMS } from "../utils/constants.js";

/**
 * A wanted-book request. When a matching listing is created the requester gets
 * a notification, so a student does not have to refresh the site every day.
 */
const bookRequestSchema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    college: { type: mongoose.Schema.Types.ObjectId, ref: "College", default: null, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    author: { type: String, default: "", trim: true, maxlength: 120 },
    subject: { type: String, default: "", trim: true, maxlength: 80 },
    subjectCode: { type: String, default: "", trim: true, maxlength: 24 },
    stream: { type: String, enum: STREAMS, default: "Common / First Year" },
    branch: { type: String, enum: BRANCHES, default: "General / Common" },
    semester: { type: Number, default: null, min: 1, max: 8 },
    language: { type: String, enum: LANGUAGES, default: "English" },
    maxPrice: { type: Number, default: 0, min: 0 },
    note: { type: String, default: "", maxlength: 300 },
    status: { type: String, enum: REQUEST_STATUS, default: "open", index: true },
    matchCount: { type: Number, default: 0 },
    lastMatchedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

bookRequestSchema.index({ status: 1, stream: 1, semester: 1 });

export const BookRequest = mongoose.model("BookRequest", bookRequestSchema);
