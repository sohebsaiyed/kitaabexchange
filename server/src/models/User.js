import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["student", "seller", "admin"], default: "student", index: true },
    college: { type: mongoose.Schema.Types.ObjectId, ref: "College", index: true },
    branch: { type: String, default: "" },
    semester: { type: Number, default: null },
    phone: { type: String, default: "" },
    city: { type: String, default: "Surat" },
    bio: { type: String, default: "", maxlength: 400 },
    avatarColor: { type: String, default: "indigo" },
    collegeEmailVerified: { type: Boolean, default: false },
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
    suspended: this.suspended,
    ratingAvg: this.ratingAvg,
    ratingCount: this.ratingCount,
    wishlistCount: Array.isArray(this.wishlist) ? this.wishlist.length : 0,
    createdAt: this.createdAt
  };
};

export const User = mongoose.model("User", userSchema);
