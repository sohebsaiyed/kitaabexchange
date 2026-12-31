import mongoose from "mongoose";

const collegeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    shortName: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, default: "Gujarat" },
    university: { type: String, default: "VNSGU" },
    emailDomains: { type: [String], default: [] },
    isPilot: { type: Boolean, default: false },
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

collegeSchema.index({ city: 1, name: 1 });

export const College = mongoose.model("College", collegeSchema);
