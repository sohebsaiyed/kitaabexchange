import mongoose from "mongoose";
import {
  BOOK_CATEGORIES,
  BOOK_STATUS,
  BRANCHES,
  CONDITIONS,
  GENRES,
  LANGUAGES,
  MARK_LEVELS,
  PICKUP_POINTS,
  STREAMS
} from "../utils/constants.js";

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    author: { type: String, required: true, trim: true, maxlength: 120 },
    subject: { type: String, required: true, trim: true, maxlength: 80 },
    // University subject code, e.g. CA-301 for VNSGU BCA Sem 3.
    subjectCode: { type: String, default: "", trim: true, maxlength: 24, index: true },
    // University the syllabus belongs to, e.g. VNSGU or GTU.
    university: { type: String, default: "", trim: true, maxlength: 80, index: true },
    category: { type: String, enum: BOOK_CATEGORIES, default: "academic", index: true },
    genre: { type: String, enum: [...GENRES, null], default: null, index: true },
    language: { type: String, enum: LANGUAGES, default: "English", index: true },
    // Stream (course) and branch (specialisation). Academic listings carry a
    // real pair; comics and novels keep the Common / First Year defaults.
    stream: { type: String, enum: STREAMS, default: "Common / First Year", index: true },
    branch: { type: String, enum: BRANCHES, default: "General / Common", index: true },
    // Textbooks carry a semester; comics, novels and comics do not (null).
    semester: { type: Number, min: 1, max: 8, default: 1 },
    condition: { type: String, required: true, enum: CONDITIONS },
    // Condition meter: what the previous owner left behind.
    conditionScore: { type: Number, default: 3, min: 1, max: 5 },
    penMarks: { type: String, enum: MARK_LEVELS, default: "none" },
    highlighterMarks: { type: String, enum: MARK_LEVELS, default: "none" },
    tornPages: { type: Boolean, default: false },
    missingPages: { type: Boolean, default: false },
    edition: { type: String, default: "", maxlength: 60 },
    publisher: { type: String, default: "" },
    mrp: { type: Number, required: true, min: 0, max: 100000 },
    price: { type: Number, required: true, min: 0, max: 100000 },
    // Free / donate listings ignore the price entirely.
    isFree: { type: Boolean, default: false, index: true },
    freeNote: { type: String, default: "", maxlength: 160 },
    description: { type: String, default: "", maxlength: 1200 },
    highlights: { type: [String], default: [] },
    coverColor: { type: String, default: "indigo" },
    // A real cover image. The coloured cover stays as the fallback.
    coverUrl: { type: String, default: "", maxlength: 400 },
    photos: { type: [String], default: [] },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    college: { type: mongoose.Schema.Types.ObjectId, ref: "College", required: true, index: true },
    city: { type: String, default: "Surat", index: true },
    pickupPoint: { type: String, enum: [...PICKUP_POINTS, ""], default: "" },
    pickupSpot: { type: String, default: "" },
    status: { type: String, enum: BOOK_STATUS, default: "available", index: true },
    isBundlePart: { type: Boolean, default: false },
    offerCount: { type: Number, default: 0 },
    lowestOffer: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    savedCount: { type: Number, default: 0 },
    reportCount: { type: Number, default: 0 },
    soldAt: { type: Date, default: null }
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

bookSchema.virtual("savings").get(function savings() {
  return Math.max(0, (this.mrp || 0) - (this.price || 0));
});

bookSchema.virtual("discountPercent").get(function discountPercent() {
  if (!this.mrp) return 0;
  return Math.round(((this.mrp - this.price) / this.mrp) * 100);
});

// MongoDB reads a document field named "language" as a per-document text-index
// language override, and rejects values it does not support (Hindi among them),
// which made seeding a Hindi listing fail. Point the override at a field we
// never set so the index keeps its default language for every document.
bookSchema.index(
  { title: "text", author: "text", subject: "text", description: "text", subjectCode: "text" },
  { language_override: "textLanguage" }
);
bookSchema.index({ status: 1, semester: 1, branch: 1, createdAt: -1 });
bookSchema.index({ status: 1, category: 1, language: 1, createdAt: -1 });
bookSchema.index({ status: 1, stream: 1, branch: 1, semester: 1 });

export const Book = mongoose.model("Book", bookSchema);
