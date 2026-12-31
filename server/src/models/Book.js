import mongoose from "mongoose";
import { BOOK_CATEGORIES, BRANCHES, CONDITIONS, BOOK_STATUS, GENRES } from "../utils/constants.js";

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    author: { type: String, required: true, trim: true, maxlength: 120 },
    subject: { type: String, required: true, trim: true, maxlength: 80 },
    // "academic" listings carry semester and branch; "general" listings carry a genre
    // and keep semester 1 plus the Common / First Year branch so one schema serves both.
    category: { type: String, enum: BOOK_CATEGORIES, default: "academic", index: true },
    genre: { type: String, enum: [...GENRES, null], default: null, index: true },
    semester: { type: Number, required: true, min: 1, max: 8, default: 1 },
    branch: { type: String, required: true, enum: BRANCHES },
    condition: { type: String, required: true, enum: CONDITIONS },
    edition: { type: String, default: "", maxlength: 60 },
    publisher: { type: String, default: "" },
    mrp: { type: Number, required: true, min: 1, max: 100000 },
    price: { type: Number, required: true, min: 1, max: 100000 },
    description: { type: String, default: "", maxlength: 1200 },
    highlights: { type: [String], default: [] },
    coverColor: { type: String, default: "indigo" },
    photos: { type: [String], default: [] },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    college: { type: mongoose.Schema.Types.ObjectId, ref: "College", required: true, index: true },
    city: { type: String, default: "Surat", index: true },
    pickupSpot: { type: String, default: "" },
    status: { type: String, enum: BOOK_STATUS, default: "available", index: true },
    isBundlePart: { type: Boolean, default: false },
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

bookSchema.index({ title: "text", author: "text", subject: "text", description: "text" });
bookSchema.index({ status: 1, semester: 1, branch: 1, createdAt: -1 });
bookSchema.index({ status: 1, category: 1, genre: 1, createdAt: -1 });

export const Book = mongoose.model("Book", bookSchema);
