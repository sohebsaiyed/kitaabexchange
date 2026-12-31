import mongoose from "mongoose";
import { BRANCHES, NOTE_TYPES } from "../utils/constants.js";

const noteSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    subject: { type: String, required: true, trim: true, maxlength: 80 },
    subjectCode: { type: String, default: "", trim: true, maxlength: 24 },
    university: { type: String, default: "", trim: true, maxlength: 80 },
    semester: { type: Number, required: true, min: 1, max: 8 },
    stream: { type: String, default: "Common / First Year" },
    branch: { type: String, required: true, enum: BRANCHES },
    type: { type: String, enum: NOTE_TYPES, default: "notes", index: true },
    description: { type: String, default: "", maxlength: 800 },
    examYear: { type: Number, default: null },
    fileName: { type: String, default: "" },
    fileUrl: { type: String, default: "" },
    // Where the PDF bytes really live. "gridfs" means MongoDB (survives a
    // restart on a free host); "disk" is the older uploads/notes folder.
    fileId: { type: mongoose.Schema.Types.ObjectId, default: null },
    storage: { type: String, enum: ["gridfs", "disk"], default: "disk" },
    fileSize: { type: Number, default: 0 },
    pages: { type: Number, default: 0 },
    uploader: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    college: { type: mongoose.Schema.Types.ObjectId, ref: "College", required: true },
    downloads: { type: Number, default: 0 },
    status: { type: String, enum: ["active", "removed"], default: "active", index: true },
    reportCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);

noteSchema.index({ title: "text", subject: "text", description: "text" });

export const Note = mongoose.model("Note", noteSchema);
