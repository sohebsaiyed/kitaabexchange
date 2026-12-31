import { Router } from "express";
import { z } from "zod";
import { User } from "../models/User.js";
import { Notification } from "../models/Notification.js";
import { College } from "../models/College.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, unauthorized, notFound } from "../utils/ApiError.js";
import { signToken, randomToken } from "../utils/token.js";
import { sendVerificationEmail } from "../utils/mailer.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { config, isProd } from "../config.js";

const router = Router();

const passwordRule = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Password is too long");

const registerSchema = z.object({
  name: z.string().trim().min(2, "Tell us your full name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: passwordRule,
  collegeId: z.string().trim().min(1, "Pick your college"),
  branch: z.string().trim().min(1, "Pick your course"),
  semester: z.coerce.number().int().min(1).max(8).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{10,15}$/, "Enter a 10 digit mobile number")
    .optional()
    .or(z.literal(""))
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password")
});

const domainOf = (email) => (email.split("@")[1] || "").toLowerCase();

const isCampusDomain = async (email, college) => {
  const domain = domainOf(email);
  const collegeDomains = (college?.emailDomains || []).map((d) => d.toLowerCase());
  const allowed = new Set([...config.collegeDomains, ...collegeDomains]);
  return allowed.has(domain);
};

router.post(
  "/register",
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { name, email, password, collegeId, branch, semester, phone } = req.body;
    const college = await College.findById(collegeId);
    if (!college) throw badRequest("Pick a college from the list");

    const campusEmail = await isCampusDomain(email, college);
    if (!campusEmail) {
      throw badRequest(
        "Use your college email address. " +
          college.shortName +
          " addresses end with @" +
          (college.emailDomains[0] || config.collegeDomains[0] || "college.ac.in")
      );
    }

    const existing = await User.findOne({ email });
    if (existing) throw badRequest("An account with this email already exists. Try signing in.");

    const user = new User({
      name,
      email,
      role: "student",
      college: college._id,
      branch,
      semester: semester || null,
      phone: phone || "",
      city: college.city,
      collegeEmailVerified: !config.requireCollegeVerification,
      avatarColor: ["indigo", "amber", "emerald", "rose", "sky", "violet"][Math.floor(Math.random() * 6)]
    });
    user.verificationToken = randomToken();
    user.verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.setPassword(password);
    await user.save();

    const mail = await sendVerificationEmail({ to: email, name, token: user.verificationToken });
    await user.populate("college");

    res.status(201).json({
      token: signToken(user),
      user: user.toPublic(),
      verification: {
        required: config.requireCollegeVerification,
        delivered: mail.delivered,
        devLink: isProd ? undefined : mail.link
      }
    });
  })
);

router.post(
  "/login",
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+passwordHash").populate("college");
    if (!user) throw unauthorized("Email or password is incorrect");
    const ok = await user.checkPassword(password);
    if (!ok) throw unauthorized("Email or password is incorrect");
    if (user.suspended) throw unauthorized("This account is suspended. Contact the admin.");
    user.lastSeenAt = new Date();
    await user.save({ validateBeforeSave: false });
    res.json({ token: signToken(user), user: user.toPublic() });
  })
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user.toPublic() });
  })
);

router.patch(
  "/me",
  requireAuth,
  validate(
    z.object({
      name: z.string().trim().min(2).max(80).optional(),
      phone: z.string().trim().max(15).optional(),
      branch: z.string().trim().max(60).optional(),
      semester: z.coerce.number().int().min(1).max(8).nullable().optional(),
      bio: z.string().trim().max(400).optional(),
      city: z.string().trim().max(60).optional()
    })
  ),
  asyncHandler(async (req, res) => {
    Object.assign(req.user, req.body);
    await req.user.save();
    res.json({ user: req.user.toPublic() });
  })
);

router.post(
  "/verify-email",
  validate(z.object({ token: z.string().trim().min(10, "That link looks incomplete") })),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ verificationToken: req.body.token })
      .select("+verificationToken +verificationExpires")
      .populate("college");
    if (!user) throw badRequest("This verification link is not valid. Request a new one.");
    if (user.verificationExpires && user.verificationExpires < new Date()) {
      throw badRequest("This verification link has expired. Request a new one.");
    }
    user.collegeEmailVerified = true;
    user.verificationToken = undefined;
    user.verificationExpires = undefined;
    await user.save();
    res.json({ user: user.toPublic(), message: "Campus email verified" });
  })
);

router.post(
  "/resend-verification",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user.collegeEmailVerified) throw badRequest("Your campus email is already verified");
    const token = randomToken();
    req.user.verificationToken = token;
    req.user.verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await req.user.save();
    const mail = await sendVerificationEmail({ to: req.user.email, name: req.user.name, token });
    res.json({
      message: "Verification mail sent",
      delivered: mail.delivered,
      devLink: isProd ? undefined : mail.link
    });
  })
);

/**
 * Student ID verification: the second way onto campus, for students whose
 * college does not give them an email address on the campus domain yet.
 * The admin reviews the card and flips the badge.
 */
router.post(
  "/student-id",
  requireAuth,
  validate(
    z.object({
      studentIdNumber: z.string().trim().min(4, "Enter the number printed on your ID card").max(40),
      studentIdProof: z.string().trim().max(400).optional().default("")
    })
  ),
  asyncHandler(async (req, res) => {
    if (req.user.studentIdVerified) throw badRequest("Your student ID is already verified");
    req.user.studentIdNumber = req.body.studentIdNumber;
    req.user.studentIdProof = req.body.studentIdProof || "";
    req.user.studentIdStatus = "pending";
    req.user.studentIdNote = "";
    await req.user.save({ validateBeforeSave: false });
    await Notification.create({
      user: req.user._id,
      type: "verification",
      title: "Student ID sent for review",
      body: "The campus admin checks it within a day. Your badge appears once it is approved."
    });
    res.json({ user: req.user.toPublic(), message: "Sent for review" });
  })
);

/** Demo helper: seeded logins so a reviewer can try every role quickly. */
router.get(
  "/demo-accounts",
  asyncHandler(async (_req, res) => {
    if (isProd && process.env.SHOW_DEMO_ACCOUNTS !== "true") throw notFound();
    const users = await User.find({
      email: {
        $in: [
          "admin@kitaabexchange.in",
          "riya.shah@vivekanandcollege.ac.in",
          "manav.patel@vivekanandcollege.ac.in",
          "sneha.iyer@ssagrawal.ac.in"
        ]
      }
    })
      .populate("college")
      .lean();
    res.json({
      password: "Kitaab@123",
      adminPassword: "Admin@123",
      accounts: users.map((u) => ({
        name: u.name,
        email: u.email,
        role: u.role,
        college: u.college?.shortName || "",
        branch: u.branch,
        semester: u.semester
      }))
    });
  })
);

export default router;
