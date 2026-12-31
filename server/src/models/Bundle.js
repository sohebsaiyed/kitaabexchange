import mongoose from "mongoose";

const bundleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, default: "", maxlength: 600 },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    college: { type: mongoose.Schema.Types.ObjectId, ref: "College", required: true },
    semester: { type: Number, required: true, min: 1, max: 8 },
    branch: { type: String, required: true },
    books: [{ type: mongoose.Schema.Types.ObjectId, ref: "Book" }],
    price: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ["available", "sold", "removed"], default: "available" },
    views: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export const Bundle = mongoose.model("Bundle", bundleSchema);
