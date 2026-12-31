import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["student", "seller", "admin"], default: "student", index: true },
    college: { type: mongoose.Schema.Types.ObjectId, ref: "College", index: true },
    stream: { type: String, default: "" },
    branch: { type: String, default: "" },
    semester: { type: Number, default: null },
    phone: { type: String, default: "" },
    city: { type: String, default: "Surat" },
    bio: { type: String, default: "", maxlength: 400 },
    avatarColor: { type: String, default: "indigo" },
    collegeEmailVerified: { type: Boolean, default: false },
    // Student ID path: a photo of the ID card, reviewed by the admin.
    studentIdNumber: { type: String, default: "", maxlength: 40 },
    studentIdProof: { type: String, default: "", maxlength: 400 },
    studentIdStatus: {
      type: String,
      enum: ["none", "pending", "verified", "rejected"],
      default: "none",
      index: true
    },
    studentIdVerified: { type: Boolean, default: false },
    studentIdNote: { type: String, default: "", maxlength: 200 },
    verificationToken: { type: String, select: false },
    verificationExpires: { type: Date, select: false },
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Book" }],
    suspended: { type: Boolean, default: false },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    lastSeenAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

userSchema.methods.setPassword = async function setPassword(plain) {
  this.passwordHash = await bcrypt.hash(plain, 10);
};

userSchema.methods.checkPassword = function checkPassword(plain) {
  if (!this.passwordHash) return Promise.resolve(false);
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    college: this.college,
    branch: this.branch,
    semester: this.semester,
    phone: this.phone,
    city: this.city,
    bio: this.bio,
    avatarColor: this.avatarColor,
    collegeEmailVerified: this.collegeEmailVerified,
    stream: this.stream,
    studentIdNumber: this.studentIdNumber,
    studentIdStatus: this.studentIdStatus,
    studentIdVerified: this.studentIdVerified,
    verificationLevel: this.studentIdVerified ? "student_id" : this.collegeEmailVerified ? "email" : null,
    verified: Boolean(this.studentIdVerified || this.collegeEmailVerified),
    suspended: this.suspended,
    ratingAvg: this.ratingAvg,
    ratingCount: this.ratingCount,
    wishlistCount: Array.isArray(this.wishlist) ? this.wishlist.length : 0,
    createdAt: this.createdAt
  };
};

export const User = mongoose.model("User", userSchema);
