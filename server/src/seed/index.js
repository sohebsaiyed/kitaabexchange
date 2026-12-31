import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { config } from "../config.js";
import { connectDatabase, disconnectDatabase } from "../db.js";
import { College } from "../models/College.js";
import { User } from "../models/User.js";
import { Book } from "../models/Book.js";
import { Note } from "../models/Note.js";
import { Bundle } from "../models/Bundle.js";
import { ChatThread } from "../models/ChatThread.js";
import { Message } from "../models/Message.js";
import { Report } from "../models/Report.js";
import { colleges, users, books, notes, bundles, threads, reports, wishlists } from "./data.js";
import { noteDocument } from "./pdf.js";
import { clearPdfs, storePdfBuffer } from "../services/pdfStore.js";

const notesDir = config.uploadsDir;
const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60 * 1000);

const countPages = (buffer) => (buffer.toString("latin1").match(/\/Type \/Page[^s]/g) || []).length;

export async function runSeed({ reset = false, quiet = false } = {}) {
  const log = (...args) => {
    if (!quiet) console.log(...args);
  };
  fs.mkdirSync(notesDir, { recursive: true });

  if (reset) {
    log("Clearing existing collections...");
    await Promise.all([
      Book.deleteMany({}),
      Note.deleteMany({}),
      Bundle.deleteMany({}),
      ChatThread.deleteMany({}),
      Message.deleteMany({}),
      Report.deleteMany({}),
      User.deleteMany({}),
      College.deleteMany({})
    ]);
    await clearPdfs();
  }

  const collegeMap = new Map();
  for (const entry of colleges) {
    const { key, ...rest } = entry;
    const doc = await College.findOneAndUpdate(
      { name: rest.name },
      { $set: rest },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    collegeMap.set(key, doc);
  }
  log(`Colleges ready: ${collegeMap.size}`);

  const userMap = new Map();
  for (const entry of users) {
    const college = collegeMap.get(entry.collegeKey);
    let user = await User.findOne({ email: entry.email }).select("+passwordHash");
    if (!user) user = new User({ email: entry.email });
    await user.setPassword(entry.password);
    Object.assign(user, {
      name: entry.name,
      role: entry.role,
      college: college._id,
      branch: entry.branch,
      semester: entry.semester,
      phone: entry.phone,
      city: college.city,
      bio: entry.bio,
      avatarColor: entry.avatarColor,
      collegeEmailVerified: entry.verified !== false,
      suspended: false,
      ratingAvg: entry.ratingAvg || 0,
      ratingCount: entry.ratingCount || 0
    });
    await user.save();
    userMap.set(entry.key, user);
  }
  log(`Users ready: ${userMap.size}`);

  await Promise.all([
    Book.deleteMany({}),
    Note.deleteMany({}),
    Bundle.deleteMany({}),
    Report.deleteMany({}),
    ChatThread.deleteMany({}),
    Message.deleteMany({})
  ]);

  const bookDocs = books.map((entry) => {
    const seller = userMap.get(entry.sellerKey);
    const college = collegeMap.get(users.find((u) => u.key === entry.sellerKey).collegeKey);
    return {
      title: entry.title,
      author: entry.author,
      subject: entry.subject,
      category: entry.category || "academic",
      genre: entry.genre || null,
      semester: entry.semester,
      branch: entry.branch,
      condition: entry.condition,
      edition: entry.edition,
      publisher: entry.publisher,
      mrp: entry.mrp,
      price: entry.price,
      description: entry.description,
      highlights: entry.highlights || [],
      coverColor: entry.coverColor,
      seller: seller._id,
      college: college._id,
      city: college.city,
      pickupSpot: entry.pickupSpot,
      status: entry.status || "available",
      views: entry.views || 0,
      savedCount: entry.savedCount || 0,
      soldAt: entry.status === "sold" ? daysAgo(2) : null,
      createdAt: daysAgo(entry.createdAtDaysAgo || 1),
      updatedAt: daysAgo(entry.createdAtDaysAgo || 1)
    };
  });
  const insertedBooks = await Book.insertMany(bookDocs, { timestamps: false });
  const bookMap = new Map();
  books.forEach((entry, index) => bookMap.set(entry.key, insertedBooks[index]));
  log(`Books ready: ${bookMap.size}`);

  const noteDocs = [];
  for (const entry of notes) {
    const uploader = userMap.get(entry.uploaderKey);
    const college = collegeMap.get(users.find((u) => u.key === entry.uploaderKey).collegeKey);
    const buffer = noteDocument({
      title: entry.title,
      subject: entry.subject,
      category: entry.category || "academic",
      genre: entry.genre || null,
      semester: entry.semester,
      branch: entry.branch,
      uploader: uploader.name,
      college: college.shortName,
      type: entry.type,
      examYear: entry.examYear,
      bullets: entry.bullets
    });
    const fileName = `${entry.key}.pdf`;
    // The PDF bytes go into MongoDB, not the server's disk: a free host wipes
    // its disk on every restart, which would leave every download broken.
    const fileId = await storePdfBuffer(buffer, { filename: fileName });
    noteDocs.push({
      title: entry.title,
      subject: entry.subject,
      category: entry.category || "academic",
      genre: entry.genre || null,
      semester: entry.semester,
      branch: entry.branch,
      type: entry.type,
      description: entry.description,
      examYear: entry.examYear || null,
      fileName: `${entry.title.replace(/[^a-zA-Z0-9]+/g, "-").slice(0, 60)}.pdf`,
      fileUrl: "",
      fileId,
      storage: "gridfs",
      fileSize: buffer.length,
      pages: countPages(buffer),
      uploader: uploader._id,
      college: college._id,
      downloads: entry.downloads || 0,
      createdAt: daysAgo(entry.createdAtDaysAgo || 5),
      updatedAt: daysAgo(entry.createdAtDaysAgo || 5)
    });
  }
  const insertedNotes = await Note.insertMany(noteDocs, { timestamps: false });
  log(`Notes ready: ${insertedNotes.length} (PDFs stored in MongoDB)`);

  const bundleDocs = bundles.map((entry) => {
    const seller = userMap.get(entry.sellerKey);
    const college = collegeMap.get(users.find((u) => u.key === entry.sellerKey).collegeKey);
    const bundleBooks = entry.bookKeys.map((key) => bookMap.get(key)).filter(Boolean);
    return {
      title: entry.title,
      description: entry.description,
      seller: seller._id,
      college: college._id,
      semester: bundleBooks[0].semester,
      branch: bundleBooks[0].branch,
      books: bundleBooks.map((b) => b._id),
      price: entry.price,
      status: "available",
      views: 20 + Math.floor(Math.random() * 60),
      createdAt: daysAgo(entry.createdAtDaysAgo || 2),
      updatedAt: daysAgo(entry.createdAtDaysAgo || 2)
    };
  });
  const insertedBundles = await Bundle.insertMany(bundleDocs, { timestamps: false });
  await Book.updateMany({ _id: { $in: insertedBundles.flatMap((b) => b.books) } }, { isBundlePart: true });
  log(`Bundles ready: ${insertedBundles.length}`);

  let messageCount = 0;
  for (const entry of threads) {
    const book = bookMap.get(entry.bookKey);
    const buyer = userMap.get(entry.buyerKey);
    const seller = book.seller;
    const last = entry.messages[entry.messages.length - 1];
    const thread = await ChatThread.create({
      book: book._id,
      buyer: buyer._id,
      seller,
      lastMessage: last.text,
      lastMessageAt: minutesAgo(last.minutesAgo),
      unread: {}
    });
    const docs = entry.messages.map((m) => ({
      thread: thread._id,
      sender: m.from === "buyer" ? buyer._id : seller,
      text: m.text,
      kind: "text",
      readBy: [m.from === "buyer" ? buyer._id : seller],
      createdAt: minutesAgo(m.minutesAgo),
      updatedAt: minutesAgo(m.minutesAgo)
    }));
    const inserted = await Message.insertMany(docs, { timestamps: false });
    messageCount += inserted.length;

    if (entry.unreadFor === "seller") {
      thread.unread.set(String(seller), 1);
      await thread.save();
    }
  }
  log(`Chat threads ready: ${threads.length} (${messageCount} messages)`);

  for (const entry of reports) {
    const reporter = userMap.get(entry.reporterKey);
    const target =
      entry.targetType === "book"
        ? bookMap.get(entry.targetKey)
        : insertedNotes[notes.findIndex((n) => n.key === entry.targetKey)];
    await Report.create({
      reporter: reporter._id,
      targetType: entry.targetType,
      targetId: target._id,
      targetLabel: target.title,
      reason: entry.reason,
      details: entry.details,
      status: entry.status,
      resolutionNote: entry.resolutionNote || "",
      handledBy: entry.status === "resolved" ? userMap.get("admin")._id : null,
      handledAt: entry.status === "resolved" ? daysAgo(7) : null,
      createdAt: daysAgo(entry.createdAtDaysAgo || 2)
    });
  }
  await Book.findByIdAndUpdate(bookMap.get("spam-listing")._id, { reportCount: 2 });
  log(`Reports ready: ${reports.length}`);

  for (const [userKey, bookKeys] of Object.entries(wishlists)) {
    const user = userMap.get(userKey);
    user.wishlist = bookKeys.map((key) => bookMap.get(key)._id);
    await user.save({ validateBeforeSave: false });
  }

  const summary = {
    colleges: collegeMap.size,
    users: userMap.size,
    books: bookMap.size,
    notes: insertedNotes.length,
    bundles: insertedBundles.length,
    threads: threads.length,
    messages: messageCount,
    reports: reports.length
  };

  if (!quiet) {
    console.log("\nSeed complete");
    console.table(summary);
    console.log("Demo logins");
    console.log("  Admin          admin@kitaabexchange.in             Admin@123");
    console.log("  Seller         riya.shah@vivekanandcollege.ac.in   Kitaab@123");
    console.log("  Seller         manav.patel@vivekanandcollege.ac.in Kitaab@123");
    console.log("  Buyer          devansh.trivedi@vivekanandcollege.ac.in Kitaab@123");
    console.log("  Other college  sneha.iyer@ssagrawal.ac.in          Kitaab@123\n");
  }
  return summary;
}

export async function autoSeedIfEmpty() {
  const [collegeCount, bookCount] = await Promise.all([
    College.estimatedDocumentCount(),
    Book.estimatedDocumentCount()
  ]);
  if (collegeCount === 0 && bookCount === 0) {
    console.log("[seed] empty database detected, loading the pilot catalogue");
    await runSeed({ quiet: true });
  }
}

const isDirectRun = process.argv[1] && process.argv[1].endsWith("seed/index.js");
if (isDirectRun) {
  const reset = process.argv.includes("--reset");
  connectDatabase()
    .then(() => runSeed({ reset }))
    .then(async () => {
      await disconnectDatabase();
      console.log(`Database: ${config.mongoUri.replace(/\/\/[^@]*@/, "//***@")}`);
      process.exit(0);
    })
    .catch(async (error) => {
      console.error("Seed failed:", error.message);
      if (/ECONNREFUSED|Server selection timed out/i.test(error.message)) {
        console.error("Start MongoDB first: docker compose up -d");
      }
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });
}
