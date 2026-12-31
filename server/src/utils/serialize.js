import { CATEGORY_LABELS, CONDITION_SCORE_LABELS, NOTE_TYPE_LABELS } from "./constants.js";

export const verificationLevelOf = (user) => {
  if (!user) return null;
  if (user.studentIdVerified) return "student_id";
  if (user.collegeEmailVerified) return "email";
  return null;
};

const personBrief = (user) => {
  if (!user) return null;
  if (typeof user === "string") return { id: user };
  const level = verificationLevelOf(user);
  return {
    id: user._id || user.id,
    name: user.name,
    avatarColor: user.avatarColor,
    branch: user.branch,
    stream: user.stream,
    semester: user.semester,
    ratingAvg: user.ratingAvg,
    ratingCount: user.ratingCount,
    phone: user.phone,
    email: user.email,
    verified: Boolean(level),
    verificationLevel: level,
    studentIdVerified: Boolean(user.studentIdVerified),
    collegeEmailVerified: Boolean(user.collegeEmailVerified),
    college: user.college && user.college.shortName ? user.college.shortName : undefined
  };
};

export const conditionMeter = (raw) => {
  const score = Math.min(5, Math.max(1, Number(raw.conditionScore) || 3));
  return {
    score,
    label: CONDITION_SCORE_LABELS[score] || "Read once",
    penMarks: raw.penMarks || "none",
    highlighterMarks: raw.highlighterMarks || "none",
    tornPages: Boolean(raw.tornPages),
    missingPages: Boolean(raw.missingPages),
    edition: raw.edition || "",
    summary: [
      raw.penMarks && raw.penMarks !== "none" ? "pen marks" : null,
      raw.highlighterMarks && raw.highlighterMarks !== "none" ? "highlighter" : null,
      raw.tornPages ? "torn pages" : null,
      raw.missingPages ? "missing pages" : null
    ]
      .filter(Boolean)
      .join(", ")
  };
};

export const serializeBook = (book, viewer) => {
  const raw = book.toObject ? book.toObject() : book;
  const wishlist = viewer?.wishlist?.map((id) => String(id)) || [];
  const isFree = Boolean(raw.isFree);
  return {
    id: raw._id,
    title: raw.title,
    author: raw.author,
    subject: raw.subject,
    subjectCode: raw.subjectCode || "",
    university: raw.university || "",
    category: raw.category || "academic",
    categoryLabel: CATEGORY_LABELS[raw.category] || "Academic",
    genre: raw.genre || null,
    language: raw.language || "English",
    stream: raw.stream || "Common / First Year",
    branch: raw.branch || "General / Common",
    semester: raw.semester,
    condition: raw.condition,
    conditionMeter: conditionMeter(raw),
    edition: raw.edition,
    publisher: raw.publisher,
    mrp: raw.mrp,
    price: raw.price,
    isFree,
    freeNote: raw.freeNote || "",
    priceLabel: isFree ? "Free" : null,
    savings: Math.max(0, raw.mrp - raw.price),
    discountPercent: raw.mrp ? Math.round(((raw.mrp - raw.price) / raw.mrp) * 100) : 0,
    description: raw.description,
    highlights: raw.highlights,
    coverColor: raw.coverColor,
    coverUrl: raw.coverUrl || "",
    photos: raw.photos,
    status: raw.status,
    city: raw.city,
    pickupPoint: raw.pickupPoint || "",
    pickupSpot: raw.pickupSpot,
    views: raw.views,
    savedCount: raw.savedCount,
    offerCount: raw.offerCount || 0,
    lowestOffer: raw.lowestOffer || 0,
    isWishlisted: wishlist.includes(String(raw._id)),
    seller: personBrief(raw.seller),
    college: raw.college
      ? { id: raw.college._id, name: raw.college.name, shortName: raw.college.shortName, city: raw.college.city }
      : null,
    createdAt: raw.createdAt,
    soldAt: raw.soldAt
  };
};

export const serializeNote = (note) => {
  const raw = note.toObject ? note.toObject() : note;
  return {
    id: raw._id,
    title: raw.title,
    subject: raw.subject,
    subjectCode: raw.subjectCode || "",
    university: raw.university || "",
    category: raw.category || "academic",
    genre: raw.genre || null,
    stream: raw.stream || raw.branch || "Common / First Year",
    semester: raw.semester,
    branch: raw.branch,
    type: raw.type,
    typeLabel: NOTE_TYPE_LABELS[raw.type] || "Study notes",
    description: raw.description,
    examYear: raw.examYear,
    fileName: raw.fileName,
    fileSize: raw.fileSize,
    pages: raw.pages,
    downloads: raw.downloads,
    status: raw.status,
    uploader: personBrief(raw.uploader),
    college: raw.college
      ? { id: raw.college._id, shortName: raw.college.shortName, name: raw.college.name }
      : null,
    createdAt: raw.createdAt
  };
};

export const serializeBundle = (bundle) => {
  const raw = bundle.toObject ? bundle.toObject() : bundle;
  const books = (raw.books || []).filter((b) => b && b.title);
  const mrpTotal = books.reduce((sum, b) => sum + (b.mrp || 0), 0);
  const listTotal = books.reduce((sum, b) => sum + (b.price || 0), 0);
  return {
    id: raw._id,
    title: raw.title,
    description: raw.description,
    stream: raw.stream || "Common / First Year",
    semester: raw.semester,
    branch: raw.branch,
    bookCount: books.length,
    isFullSemester: Boolean(raw.isFullSemester),
    price: raw.price,
    mrpTotal,
    listTotal,
    bundleSavings: Math.max(0, listTotal - raw.price),
    discountPercent: mrpTotal ? Math.round(((mrpTotal - raw.price) / mrpTotal) * 100) : 0,
    status: raw.status,
    seller: personBrief(raw.seller),
    college: raw.college ? { id: raw.college._id, shortName: raw.college.shortName } : null,
    books: books.map((b) => ({
      id: b._id,
      title: b.title,
      author: b.author,
      subject: b.subject,
      price: b.price,
      mrp: b.mrp,
      coverColor: b.coverColor,
      coverUrl: b.coverUrl || "",
      condition: b.condition
    })),
    createdAt: raw.createdAt
  };
};

export const serializeOffer = (offer) => {
  const raw = offer.toObject ? offer.toObject() : offer;
  return {
    id: raw._id,
    amount: raw.amount,
    counterAmount: raw.counterAmount ?? null,
    message: raw.message || "",
    status: raw.status,
    responseNote: raw.responseNote || "",
    respondedAt: raw.respondedAt,
    createdAt: raw.createdAt,
    book: raw.book && raw.book.title
      ? {
          id: raw.book._id,
          title: raw.book.title,
          price: raw.book.price,
          isFree: Boolean(raw.book.isFree),
          coverColor: raw.book.coverColor,
          coverUrl: raw.book.coverUrl || "",
          status: raw.book.status
        }
      : raw.book,
    buyer: personBrief(raw.buyer),
    seller: personBrief(raw.seller),
    thread: raw.thread || null
  };
};

export const serializeRequest = (request) => {
  const raw = request.toObject ? request.toObject() : request;
  return {
    id: raw._id,
    title: raw.title,
    author: raw.author,
    subject: raw.subject,
    subjectCode: raw.subjectCode,
    stream: raw.stream,
    branch: raw.branch,
    semester: raw.semester,
    language: raw.language,
    maxPrice: raw.maxPrice,
    note: raw.note,
    status: raw.status,
    matchCount: raw.matchCount || 0,
    requester: personBrief(raw.requester),
    college: raw.college && raw.college.shortName ? { id: raw.college._id, shortName: raw.college.shortName } : null,
    createdAt: raw.createdAt
  };
};

export const serializeNotification = (notification) => {
  const raw = notification.toObject ? notification.toObject() : notification;
  return {
    id: raw._id,
    type: raw.type,
    title: raw.title,
    body: raw.body,
    bookId: raw.book ? String(raw.book._id || raw.book) : null,
    requestId: raw.request ? String(raw.request._id || raw.request) : null,
    offerId: raw.offer ? String(raw.offer._id || raw.offer) : null,
    read: Boolean(raw.read),
    createdAt: raw.createdAt
  };
};
