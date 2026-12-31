import mongoose from "mongoose";
import { REPORT_REASONS } from "../utils/constants.js";

const reportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: ["book", "note", "user"], required: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    targetLabel: { type: String, default: "" },
    reason: { type: String, enum: REPORT_REASONS, required: true },
    details: { type: String, default: "", maxlength: 800 },
    status: { type: String, enum: ["open", "resolved", "dismissed"], default: "open", index: true },
    resolutionNote: { type: String, default: "" },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    handledAt: { type: Date, default: null }
  },
  { timestamps: true }
);

export const Report = mongoose.model("Report", reportSchema);
