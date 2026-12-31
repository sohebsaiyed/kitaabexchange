import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { config } from "../config.js";
import { normalizeStreamBranch } from "../utils/constants.js";
import { connectDatabase, disconnectDatabase } from "../db.js";
import { College } from "../models/College.js";
import { User } from "../models/User.js";
import { Book } from "../models/Book.js";
import { Note } from "../models/Note.js";
import { Bundle } from "../models/Bundle.js";
import { Offer } from "../models/Offer.js";
import { BookRequest } from "../models/BookRequest.js";
import { Notification } from "../models/Notification.js";
import { ChatThread } from "../models/ChatThread.js";
import { Message } from "../models/Message.js";
import { Report } from "../models/Report.js";
import { colleges, users, books, notes, bundles, threads, reports, wishlists } from "./data.js";
import { bookEnrichment } from "./enrich.js";
import { noteDocument } from "./pdf.js";
import { clearPdfs, storePdfBuffer } from "../services/pdfStore.js";

const notesDir = config.uploadsDir;
const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60 * 1000);

// Same subject codes the books use, so a note and its textbook line up.
const SUBJECT_CODES = {
  "Data Structures": "CA-201",
  DBMS: "CA-401",
  "Operating Systems": "CA-402",
  "Java Programming": "CA-301",
  "Computer Networks": "CA-501",
  "Cloud Computing": "CA-502",
  "Cyber Security": "CA-504",
  "Discrete Mathematics": "CA-303",
  "Web Technologies": "CA-403",
  "Python Programming": "CA-404",
  Mathematics: "CA-102",
  "Artificial Intelligence": "CA-601",
  "Financial Accounting": "CM-101",
  Syllabus: "CA-SYL"
};
const extraSubjectCode = (subject) => SUBJECT_CODES[subject] || "";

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
      Offer.deleteMany({}),
      BookRequest.deleteMany({}),
      Notification.deleteMany({}),
      ChatThread.deleteMany({}),
      Message.deleteMany({}),
      Report.deleteMany({}),
      User.deleteMany({}),
      College.deleteMany({})
    ]);
    await clearPdfs();
    // Drop the two text-indexed collections outright and build their indexes
    // again. Deleting documents leaves the old indexes in place, and a stale text
    // index keeps treating the language field as its override, which rejects
    // Hindi listings no matter what the schema now says.
    await Promise.all([
      Book.collection.drop().catch(() => {}),
      Note.collection.drop().catch(() => {})
    ]);
    await Promise.all([Book.createIndexes(), Note.createIndexes()]);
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
    Offer.deleteMany({}),
    BookRequest.deleteMany({}),
    Notification.deleteMany({}),
    Report.deleteMany({}),
    ChatThread.deleteMany({}),
    Message.deleteMany({})
  ]);

  const bookDocs = books.map((entry) => {
    const seller = userMap.get(entry.sellerKey);
    const college = collegeMap.get(users.find((u) => u.key === entry.sellerKey).collegeKey);
    const extra = bookEnrichment[entry.key] || {};
    return {
      title: entry.title,
      author: entry.author,
      subject: entry.subject,
      subjectCode: extra.subjectCode || "",
      university: extra.university || college.university || "VNSGU",
      category: extra.category || entry.category || "academic",
      genre: entry.genre || null,
      language: extra.language || entry.language || "English",
      stream: extra.stream || "Common / First Year",
      // Only textbooks belong to a semester; a novel or a comic must not show one.
      semester: (extra.category || entry.category || "academic") === "academic" ? entry.semester : null,
      branch: extra.branch || "General / Common",
      condition: entry.condition,
      conditionScore: extra.conditionScore ?? 3,
      penMarks: extra.penMarks || "none",
      highlighterMarks: extra.highlighterMarks || "none",
      tornPages: Boolean(extra.tornPages),
      missingPages: Boolean(extra.missingPages),
      isFree: Boolean(extra.isFree),
      freeNote: extra.freeNote || "",
      coverUrl: extra.coverUrl || "",
      pickupPoint: extra.pickupPoint || "",
      edition: entry.edition,
      publisher: entry.publisher,
      mrp: entry.mrp,
      price: extra.isFree ? 0 : extra.price ?? entry.price,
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
    const notePair = normalizeStreamBranch(entry.branch);
    noteDocs.push({
      title: entry.title,
      subject: entry.subject,
      subjectCode: extraSubjectCode(entry.subject),
      university: college.university || "VNSGU",
      stream: notePair.stream,
      category: entry.category || "academic",
      genre: entry.genre || null,
      semester: entry.semester,
      branch: notePair.branch,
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
      stream: bundleBooks[0].stream,
      isFullSemester: Boolean(entry.isFullSemester),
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

  // --- offers, wanted-book requests and the alerts they produce ------------
  const offerSeeds = [
    {
      bookKey: "java-complete",
      buyerKey: "devansh",
      amount: 180,
      message: "Sir/madam, 180 chalega? I can pick it up from the canteen today.",
      status: "pending"
    },
    {
      bookKey: "dbms-korth",
      buyerKey: "nidhi",
      amount: 300,
      message: "I am in your sem 4 batch. 300 de dunga, book kal hi chahiye.",
      status: "countered",
      counterAmount: 340
    }
  ];
  const createdOffers = [];
  for (const entry of offerSeeds) {
    const book = bookMap.get(entry.bookKey);
    const buyer = userMap.get(entry.buyerKey);
    // The same buyer and book can already have a seeded chat thread, and the
    // unique (book, buyer, seller) index rejects a second one, so reuse it.
    let thread = await ChatThread.findOne({ book: book._id, buyer: buyer._id, seller: book.seller });
    if (!thread) {
      thread = await ChatThread.create({
        book: book._id,
        buyer: buyer._id,
        seller: book.seller,
        lastMessage: `Offer: ₹${entry.amount}`,
        lastMessageAt: minutesAgo(90),
        unread: {}
      });
    }
    thread.lastMessage = `Offer: ₹${entry.amount}`;
    thread.lastMessageAt = minutesAgo(90);
    thread.unread.set(String(book.seller), 1);
    await thread.save();
    await Message.create({
      thread: thread._id,
      sender: buyer._id,
      text: `Offer: ₹${entry.amount} — ${entry.message}`,
      kind: "system",
      readBy: [buyer._id],
      createdAt: minutesAgo(90)
    });
    const offer = await Offer.create({
      book: book._id,
      buyer: buyer._id,
      seller: book.seller,
      amount: entry.amount,
      message: entry.message,
      status: entry.status,
      counterAmount: entry.counterAmount || null,
      thread: thread._id,
      respondedAt: entry.status === "countered" ? minutesAgo(60) : null
    });
    createdOffers.push(offer);
    await Book.updateOne(
      { _id: book._id },
      { $set: { offerCount: 1, lowestOffer: entry.amount } }
    );
    await Notification.create({
      user: book.seller,
      type: "offer",
      title: `${buyer.name} offered ₹${entry.amount}`,
      body: `${book.title} — open the chat to accept, counter or decline.`,
      book: book._id,
      offer: offer._id,
      read: false,
      createdAt: minutesAgo(88)
    });
  }

  const requestSeeds = [
    {
      requesterKey: "devansh",
      title: "Artificial Intelligence: A Modern Approach",
      author: "Russell and Norvig",
      subject: "Artificial Intelligence",
      subjectCode: "CA-601",
      stream: "BCA",
      branch: "Computer Science",
      semester: 6,
      maxPrice: 400,
      note: "Sem 6 elective. Anyone done with it after the exam, please keep it for me."
    },
    {
      requesterKey: "krisha",
      title: "Chacha Chaudhary any digest",
      author: "Pran",
      subject: "Comics",
      stream: "BCA",
      branch: "Computer Science",
      semester: 2,
      language: "Hindi",
      maxPrice: 60,
      note: "Building a Hindi comics shelf. Any Chacha Chaudhary digest is fine."
    },
    {
      requesterKey: "nidhi",
      title: "Cloud Computing: Principles and Paradigms",
      author: "Rajkumar Buyya",
      subject: "Cloud Computing",
      subjectCode: "CA-502",
      stream: "BCA",
      branch: "Computer Science",
      semester: 5,
      maxPrice: 350,
      note: "Need it before the internal exam next week."
    }
  ];
  const createdRequests = [];
  for (const entry of requestSeeds) {
    const requester = userMap.get(entry.requesterKey);
    const request = await BookRequest.create({
      ...entry,
      requester: requester._id,
      college: requester.college,
      language: entry.language || "English",
      matchCount: 1,
      lastMatchedAt: daysAgo(1),
      createdAt: daysAgo(3)
    });
    createdRequests.push(request);
  }

  // One alert so the notification bell is not empty on a fresh database.
  await Notification.create({
    user: userMap.get("devansh")._id,
    type: "wish-match",
    title: "Artificial Intelligence: A Modern Approach is now listed",
    body: "A copy for ₹420 matches your request. It is in the Sem 6 shelf.",
    book: bookMap.get("ai-russell")._id,
    request: createdRequests[0]._id,
    read: false,
    createdAt: daysAgo(1)
  });
  log(`Offers ready: ${createdOffers.length}, requests ready: ${createdRequests.length}`);

  const summary = {
    colleges: collegeMap.size,
    users: userMap.size,
    books: bookMap.size,
    notes: insertedNotes.length,
    bundles: insertedBundles.length,
    threads: threads.length,
    messages: messageCount,
    reports: reports.length,
    offers: createdOffers.length,
    requests: createdRequests.length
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
  const [collegeCount, bookCount, noteCount] = await Promise.all([
    College.estimatedDocumentCount(),
    Book.estimatedDocumentCount(),
    Note.estimatedDocumentCount()
  ]);
  if (collegeCount === 0 && bookCount === 0) {
    console.log("[seed] empty database detected, loading the pilot catalogue");
    await runSeed({ quiet: true });
    return;
  }
  // A seed that dies partway (for example on a bad listing) leaves books behind
  // with no notes or bundles, and the check above would then never run again.
  // Treat that half-loaded catalogue as broken and rebuild it.
  if (bookCount > 0 && noteCount === 0) {
    console.log("[seed] half-loaded catalogue detected, rebuilding it from scratch");
    await runSeed({ reset: true, quiet: true });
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
