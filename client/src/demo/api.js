import seed from "./seed.json";
import { buildNotePdf } from "./pdf.js";

/**
 * Browser demo backend.
 *
 * The demo build ships the same React app, but every call below answers from
 * localStorage instead of Express and MongoDB. The shapes match the real API
 * one for one, so the UI code has no idea which backend it is talking to.
 * Chat replies from the other student are simulated after a short delay.
 */

const STATE_KEY = "kitaab_demo_state_v3";
const TOKEN_PREFIX = "demo.";
const REPLY_DELAY = 2200;

const clone = (value) => JSON.parse(JSON.stringify(value));

const freshState = () => ({
  version: 3,
  colleges: clone(seed.colleges),
  users: clone(seed.users),
  books: clone(seed.books),
  notes: clone(seed.notes),
  bundles: clone(seed.bundles),
  threads: clone(seed.threads),
  reports: clone(seed.reports)
});

const read = () => {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) {
      const state = freshState();
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
      return state;
    }
    const parsed = JSON.parse(raw);
    if (!parsed.version || parsed.version !== 3) {
      const state = freshState();
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
      return state;
    }
    return parsed;
  } catch {
    return freshState();
  }
};

const write = (state) => {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    /* storage full, the demo keeps running from memory */
  }
  return state;
};

const id = (prefix) => `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;

const currentUserId = () => {
  const token = localStorage.getItem("kx_token") || "";
  return token.startsWith(TOKEN_PREFIX) ? token.slice(TOKEN_PREFIX.length) : null;
};

const findUser = (state, userId) => state.users.find((user) => user.id === userId);
const findCollege = (state, collegeId) => state.colleges.find((college) => college.id === collegeId);

const publicUser = (state, user) => {
  if (!user) return null;
  const college = findCollege(state, user.collegeId);
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    college: college
      ? { id: college.id, name: college.name, shortName: college.shortName, city: college.city }
      : null,
    branch: user.branch,
    semester: user.semester,
    phone: user.phone,
    city: user.city,
    bio: user.bio,
    avatarColor: user.avatarColor,
    collegeEmailVerified: user.collegeEmailVerified,
    suspended: Boolean(user.suspended),
    ratingAvg: user.ratingAvg,
    ratingCount: user.ratingCount,
    wishlistCount: user.wishlist.length,
    createdAt: user.createdAt
  };
};

const brief = (state, user) => {
  if (!user) return null;
  const college = findCollege(state, user.collegeId);
  return {
    id: user.id,
    name: user.name,
    avatarColor: user.avatarColor,
    branch: user.branch,
    semester: user.semester,
    ratingAvg: user.ratingAvg,
    ratingCount: user.ratingCount,
    phone: user.phone,
    email: user.email,
    college: college?.shortName
  };
};

const serializeBook = (state, book, viewer) => {
  const seller = findUser(state, book.sellerId);
  const college = findCollege(state, book.collegeId);
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    subject: book.subject,
    category: book.category || "academic",
    genre: book.genre || null,
    semester: book.semester,
    branch: book.branch,
    condition: book.condition,
    edition: book.edition,
    publisher: book.publisher,
    mrp: book.mrp,
    price: book.price,
    savings: Math.max(0, book.mrp - book.price),
    discountPercent: book.mrp ? Math.round(((book.mrp - book.price) / book.mrp) * 100) : 0,
    description: book.description,
    highlights: book.highlights || [],
    coverColor: book.coverColor,
    photos: book.photos || [],
    status: book.status,
    city: book.city,
    pickupSpot: book.pickupSpot,
    views: book.views,
    savedCount: book.savedCount,
    isWishlisted: Boolean(viewer && viewer.wishlist.includes(book.id)),
    seller: brief(state, seller),
    college: college
      ? { id: college.id, name: college.name, shortName: college.shortName, city: college.city }
      : null,
    createdAt: book.createdAt,
    soldAt: book.soldAt
  };
};

const serializeNote = (state, note) => {
  const uploader = findUser(state, note.uploaderId);
  const college = findCollege(state, note.collegeId);
  return {
    id: note.id,
    title: note.title,
    subject: note.subject,
    semester: note.semester,
    branch: note.branch,
    type: note.type,
    description: note.description,
    examYear: note.examYear,
    fileName: note.fileName,
    fileSize: note.fileSize,
    pages: note.pages,
    downloads: note.downloads,
    status: note.status,
    uploader: brief(state, uploader),
    college: college ? { id: college.id, shortName: college.shortName, name: college.name } : null,
    createdAt: note.createdAt
  };
};

const serializeBundle = (state, bundle) => {
  const books = bundle.bookIds.map((bookId) => state.books.find((book) => book.id === bookId)).filter(Boolean);
  const seller = findUser(state, bundle.sellerId);
  const college = findCollege(state, bundle.collegeId);
  const mrpTotal = books.reduce((sum, book) => sum + book.mrp, 0);
  const listTotal = books.reduce((sum, book) => sum + book.price, 0);
  return {
    id: bundle.id,
    title: bundle.title,
    description: bundle.description,
    semester: books[0]?.semester || 1,
    branch: books[0]?.branch || "BCA",
    price: bundle.price,
    mrpTotal,
    listTotal,
    bundleSavings: Math.max(0, listTotal - bundle.price),
    discountPercent: mrpTotal ? Math.round(((mrpTotal - bundle.price) / mrpTotal) * 100) : 0,
    status: bundle.status,
    seller: brief(state, seller),
    college: college ? { id: college.id, shortName: college.shortName } : null,
    books: books.map((book) => ({
      id: book.id,
      title: book.title,
      author: book.author,
      subject: book.subject,
      price: book.price,
      mrp: book.mrp,
      coverColor: book.coverColor,
      condition: book.condition
    })),
    createdAt: bundle.createdAt
  };
};

const threadSummary = (state, thread, viewerId) => {
  const book = state.books.find((entry) => entry.id === thread.bookId);
  const isBuyer = thread.buyerId === viewerId;
  const counterpartId = isBuyer ? thread.sellerId : thread.buyerId;
  const counterpart = findUser(state, counterpartId);
  const last = thread.messages[thread.messages.length - 1];
  return {
    id: thread.id,
    book: book
      ? {
          id: book.id,
          title: book.title,
          price: book.price,
          condition: book.condition,
          coverColor: book.coverColor,
          status: book.status,
          author: book.author
        }
      : null,
    counterpart: counterpart
      ? {
          id: counterpart.id,
          name: counterpart.name,
          avatarColor: counterpart.avatarColor,
          branch: counterpart.branch,
          semester: counterpart.semester
        }
      : null,
    role: isBuyer ? "buyer" : "seller",
    lastMessage: last?.text || "",
    lastMessageAt: last?.createdAt || thread.createdAt,
    unread: thread.unreadFor === viewerId ? 1 : 0
  };
};

const matches = (value, search) => String(value || "").toLowerCase().includes(search);

const replyFor = (text) => {
  const lower = text.toLowerCase();
  if (/(price|negotia|kam|discount|cheap|₹|rupee)/.test(lower))
    return "I can come down a little if you pick it up from campus. What is your best price?";
  if (/(available|still|milega)/.test(lower))
    return "Yes, it is still available. I can keep it for you till tomorrow evening.";
  if (/(meet|canteen|library|gate|time|kab)/.test(lower))
    return "Canteen works for me, around 11 in the morning. I will bring the book.";
  if (/(edition|publisher|year)/.test(lower))
    return "It is the edition listed on the card. I can send a photo of the cover and the index page.";
  if (/(notes|pdf|pyq)/.test(lower))
    return "I have uploaded my notes on the notes page, download them from there. The printed copy is not for sale.";
  if (/(condition|torn|page)/.test(lower))
    return "Condition is as described. No torn pages, only a few pencil marks which you can erase.";
  if (/(thanks|thank|ok|done|great)/.test(lower)) return "Cool, see you on campus.";
  return "Sure, I will check and get back to you in a bit.";
};

const simulateReply = (threadId, viewerId) => {
  setTimeout(() => {
    const state = read();
    const thread = state.threads.find((entry) => entry.id === threadId);
    if (!thread) return;
    const counterpartId = thread.buyerId === viewerId ? thread.sellerId : thread.buyerId;
    const last = thread.messages[thread.messages.length - 1];
    if (!last || last.senderId !== viewerId) return;
    thread.messages.push({
      id: id("m"),
      senderId: counterpartId,
      text: replyFor(last.text),
      createdAt: new Date().toISOString(),
      simulated: true
    });
    write(state);
  }, REPLY_DELAY);
};

const guardUser = (state) => {
  const userId = currentUserId();
  if (!userId) {
    const error = new Error("Please sign in to continue");
    error.status = 401;
    throw error;
  }
  const user = findUser(state, userId);
  if (!user) {
    const error = new Error("Account no longer exists");
    error.status = 401;
    throw error;
  }
  return user;
};

const sortBooks = (books, sort) => {
  const list = [...books];
  if (sort === "price_low") return list.sort((a, b) => a.price - b.price);
  if (sort === "price_high") return list.sort((a, b) => b.price - a.price);
  if (sort === "popular") return list.sort((a, b) => b.views - a.views || b.savedCount - a.savedCount);
  if (sort === "savings") return list.sort((a, b) => b.mrp - b.price - (a.mrp - a.price));
  return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

const paginate = (items, page = 1, limit = 12) => {
  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(48, Math.max(1, Number(limit) || 12));
  return {
    items: items.slice((pageNumber - 1) * pageSize, pageNumber * pageSize),
    total: items.length,
    page: pageNumber,
    pages: Math.max(1, Math.ceil(items.length / pageSize)),
    pageSize
  };
};

export const demoApi = {
  isDemo: true,

  // ---------- auth ----------
  async login({ email, password }) {
    const state = read();
    const user = state.users.find((entry) => entry.email.toLowerCase() === String(email).toLowerCase());
    if (!user || user.password !== password) throw new Error("Email or password is incorrect");
    if (user.suspended) throw new Error("This account is suspended");
    localStorage.setItem("kx_token", TOKEN_PREFIX + user.id);
    return { token: TOKEN_PREFIX + user.id, user: publicUser(state, user) };
  },

  async register(payload) {
    const state = read();
    const college = findCollege(state, payload.collegeId);
    if (!college) throw new Error("Pick a college from the list");
    const domain = String(payload.email).split("@")[1] || "";
    if (!college.emailDomains.map((entry) => entry.toLowerCase()).includes(domain.toLowerCase())) {
      throw new Error(`Use your college email. ${college.shortName} addresses end with @${college.emailDomains[0]}`);
    }
    if (state.users.some((user) => user.email.toLowerCase() === payload.email.toLowerCase())) {
      throw new Error("An account with this email already exists. Try signing in.");
    }
    const user = {
      id: id("u"),
      name: payload.name,
      email: payload.email,
      password: payload.password,
      role: "student",
      collegeId: college.id,
      branch: payload.branch,
      semester: payload.semester || null,
      phone: payload.phone || "",
      city: college.city,
      bio: "",
      avatarColor: ["indigo", "amber", "emerald", "rose", "sky", "violet"][state.users.length % 6],
      collegeEmailVerified: true,
      suspended: false,
      ratingAvg: 0,
      ratingCount: 0,
      wishlist: [],
      createdAt: new Date().toISOString()
    };
    state.users.push(user);
    write(state);
    localStorage.setItem("kx_token", TOKEN_PREFIX + user.id);
    return { token: TOKEN_PREFIX + user.id, user: publicUser(state, user), verification: { required: false, delivered: false } };
  },

  async me() {
    const state = read();
    const user = guardUser(state);
    return { user: publicUser(state, user) };
  },

  async updateMe(payload) {
    const state = read();
    const user = guardUser(state);
    Object.assign(user, payload);
    write(state);
    return { user: publicUser(state, user) };
  },

  async verifyEmail() {
    const state = read();
    const user = guardUser(state);
    user.collegeEmailVerified = true;
    write(state);
    return { user: publicUser(state, user), message: "Campus email verified" };
  },

  async resendVerification() {
    return { message: "This is the demo build, verification is already complete", delivered: false };
  },

  async demoAccounts() {
    const state = read();
    const wanted = [
      "admin@kitaabexchange.in",
      "riya.shah@vivekanandcollege.ac.in",
      "manav.patel@vivekanandcollege.ac.in",
      "sneha.iyer@ssagrawal.ac.in"
    ];
    return {
      password: "Kitaab@123",
      adminPassword: "Admin@123",
      accounts: state.users
        .filter((user) => wanted.includes(user.email))
        .map((user) => ({
          name: user.name,
          email: user.email,
          role: user.role,
          college: findCollege(state, user.collegeId)?.shortName || "",
          branch: user.branch,
          semester: user.semester
        }))
    };
  },

  // ---------- public ----------
  async stats() {
    const state = read();
    const available = state.books.filter((book) => book.status === "available");
    const priced = state.books.filter((book) => book.status !== "removed");
    const savingsTotal = priced.reduce((sum, book) => sum + (book.mrp - book.price), 0);
    return {
      booksAvailable: available.length,
      notesCount: state.notes.filter((note) => note.status === "active").length,
      students: state.users.filter((user) => user.role !== "admin").length,
      colleges: state.colleges.length,
      bundles: state.bundles.filter((bundle) => bundle.status === "available").length,
      savingsTotal,
      avgSavings: priced.length ? Math.round(savingsTotal / priced.length) : 0,
      cities: [...new Set(state.colleges.map((college) => college.city))]
    };
  },

  async colleges() {
    const state = read();
    return { items: state.colleges.map((college) => ({ ...college })) };
  },

  // ---------- books ----------
  async listBooks(params = {}) {
    const state = read();
    const viewer = findUser(state, currentUserId());
    let books = state.books.filter((book) => book.status === "available");
    if (params.search) {
      const term = String(params.search).toLowerCase();
      books = books.filter(
        (book) =>
          matches(book.title, term) ||
          matches(book.author, term) ||
          matches(book.subject, term) ||
          matches(book.branch, term) ||
          matches(book.genre, term) ||
          matches(book.category, term) ||
          matches(book.description, term)
      );
    }
    if (params.category && params.category !== "all") {
      books = books.filter((book) => (book.category || "academic") === params.category);
    }
    if (params.genre && params.genre !== "all") books = books.filter((book) => book.genre === params.genre);
    if (params.semester && params.semester !== "all") books = books.filter((book) => book.semester === Number(params.semester));
    if (params.branch && params.branch !== "all") books = books.filter((book) => book.branch === params.branch);
    if (params.condition && params.condition !== "all") books = books.filter((book) => book.condition === params.condition);
    if (params.college && params.college !== "all") books = books.filter((book) => book.collegeId === params.college);
    if (params.subject && params.subject !== "all") books = books.filter((book) => book.subject === params.subject);
    books = sortBooks(books, params.sort);
    const page = paginate(books, params.page, params.limit);
    return { ...page, items: page.items.map((book) => serializeBook(state, book, viewer)) };
  },

  async bookFacets() {
    const state = read();
    const academic = state.books.filter((book) => (book.category || "academic") === "academic");
    return {
      subjects: [...new Set(academic.map((book) => book.subject))].sort(),
      genres: [...new Set(state.books.filter((book) => book.genre).map((book) => book.genre))].sort(),
      colleges: state.colleges.map((college) => ({ _id: college.id, ...college }))
    };
  },

  async getBook(bookId) {
    const state = read();
    const viewer = findUser(state, currentUserId());
    const book = state.books.find((entry) => entry.id === bookId);
    if (!book) throw new Error("Book not found");
    book.views += 1;
    write(state);
    const related = state.books
      .filter(
        (entry) =>
          entry.id !== book.id &&
          entry.status === "available" &&
          (entry.subject === book.subject || (entry.semester === book.semester && entry.branch === book.branch))
      )
      .slice(0, 4);
    return {
      book: serializeBook(state, book, viewer),
      related: related.map((entry) => serializeBook(state, entry, viewer))
    };
  },

  async createBook(payload) {
    const state = read();
    const user = guardUser(state);
    const book = {
      id: id("b"),
      ...payload,
      category: payload.category === "general" ? "general" : "academic",
      genre: payload.category === "general" ? payload.genre || null : null,
      highlights: payload.highlights || [],
      sellerId: user.id,
      collegeId: user.collegeId,
      city: user.city,
      status: "available",
      views: 0,
      savedCount: 0,
      reportCount: 0,
      createdAt: new Date().toISOString(),
      soldAt: null
    };
    state.books.unshift(book);
    if (user.role === "student") user.role = "seller";
    write(state);
    return { book: serializeBook(state, book, user) };
  },

  async updateBook(bookId, payload) {
    const state = read();
    const user = guardUser(state);
    const book = state.books.find((entry) => entry.id === bookId);
    if (!book) throw new Error("Book not found");
    if (book.sellerId !== user.id && user.role !== "admin") throw new Error("You do not have access to this");
    Object.assign(book, payload);
    write(state);
    return { book: serializeBook(state, book, user) };
  },

  async markSold(bookId) {
    const state = read();
    const user = guardUser(state);
    const book = state.books.find((entry) => entry.id === bookId);
    if (!book) throw new Error("Book not found");
    book.status = book.status === "sold" ? "available" : "sold";
    book.soldAt = book.status === "sold" ? new Date().toISOString() : null;
    state.bundles.forEach((bundle) => {
      if (bundle.bookIds.includes(book.id)) bundle.status = book.status === "sold" ? "sold" : "available";
    });
    write(state);
    return { book: serializeBook(state, book, user) };
  },

  async removeBook(bookId) {
    const state = read();
    const user = guardUser(state);
    const book = state.books.find((entry) => entry.id === bookId);
    if (!book) throw new Error("Book not found");
    book.status = "removed";
    write(state);
    return { ok: true };
  },

  async toggleWishlist(bookId) {
    const state = read();
    const user = guardUser(state);
    const book = state.books.find((entry) => entry.id === bookId);
    if (!book) throw new Error("Book not found");
    const saved = user.wishlist.includes(bookId);
    if (saved) {
      user.wishlist = user.wishlist.filter((entry) => entry !== bookId);
      book.savedCount = Math.max(0, book.savedCount - 1);
    } else {
      user.wishlist.push(bookId);
      book.savedCount += 1;
    }
    write(state);
    return { saved: !saved, savedCount: book.savedCount, wishlistCount: user.wishlist.length };
  },

  async myBooks() {
    const state = read();
    const user = guardUser(state);
    return {
      items: state.books
        .filter((book) => book.sellerId === user.id && book.status !== "removed")
        .map((book) => serializeBook(state, book, user))
    };
  },

  async wishlist() {
    const state = read();
    const user = guardUser(state);
    return {
      items: user.wishlist
        .map((bookId) => state.books.find((book) => book.id === bookId))
        .filter(Boolean)
        .map((book) => serializeBook(state, book, user))
    };
  },

  // ---------- notes ----------
  async listNotes(params = {}) {
    const state = read();
    let notes = state.notes.filter((note) => note.status === "active");
    if (params.search) {
      const term = String(params.search).toLowerCase();
      notes = notes.filter(
        (note) =>
          matches(note.title, term) || matches(note.subject, term) || matches(note.description, term) || matches(note.branch, term)
      );
    }
    if (params.semester && params.semester !== "all") notes = notes.filter((note) => note.semester === Number(params.semester));
    if (params.branch && params.branch !== "all") notes = notes.filter((note) => note.branch === params.branch);
    if (params.subject && params.subject !== "all") notes = notes.filter((note) => note.subject === params.subject);
    if (params.type && params.type !== "all") notes = notes.filter((note) => note.type === params.type);
    if (params.sort === "popular") notes = [...notes].sort((a, b) => b.downloads - a.downloads);
    else notes = [...notes].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const page = paginate(notes, params.page, params.limit || 30);
    return {
      ...page,
      items: page.items.map((note) => serializeNote(state, note)),
      subjects: [...new Set(state.notes.map((note) => note.subject))].sort()
    };
  },

  async getNote(noteId) {
    const state = read();
    const note = state.notes.find((entry) => entry.id === noteId);
    if (!note) throw new Error("Note not found");
    return { note: serializeNote(state, note) };
  },

  async uploadNote(formData) {
    const state = read();
    const user = guardUser(state);
    const file = formData.get("file");
    const note = {
      id: id("n"),
      title: String(formData.get("title") || ""),
      subject: String(formData.get("subject") || ""),
      semester: Number(formData.get("semester") || 1),
      branch: String(formData.get("branch") || "BCA"),
      type: String(formData.get("type") || "notes"),
      description: String(formData.get("description") || ""),
      examYear: formData.get("examYear") ? Number(formData.get("examYear")) : null,
      fileName: file?.name || "notes.pdf",
      fileSize: file?.size || 0,
      pages: 6,
      uploaderId: user.id,
      collegeId: user.collegeId,
      downloads: 0,
      status: "active",
      bullets: [String(formData.get("description") || "Uploaded from the demo build")],
      createdAt: new Date().toISOString()
    };
    state.notes.unshift(note);
    if (user.role === "student") user.role = "seller";
    write(state);
    return { note: serializeNote(state, note) };
  },

  async removeNote(noteId) {
    const state = read();
    const user = guardUser(state);
    const note = state.notes.find((entry) => entry.id === noteId);
    if (!note) throw new Error("Note not found");
    if (note.uploaderId !== user.id && user.role !== "admin") throw new Error("You do not have access to this");
    note.status = "removed";
    write(state);
    return { ok: true };
  },

  async downloadNote(note) {
    const state = read();
    const stored = state.notes.find((entry) => entry.id === note.id);
    if (stored) stored.downloads += 1;
    write(state);
    const blob = buildNotePdf({
      title: note.title,
      subtitle: `${note.subject} · Semester ${note.semester} · ${note.branch}`,
      lines: [
        note.description || "Shared by a student on KitaabExchange.",
        ...(note.bullets || []),
        "This file was generated by the browser demo. The full server stores the real uploaded PDF."
      ]
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = note.fileName || "kitaabexchange-notes.pdf";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return { ok: true };
  },

  // ---------- bundles ----------
  async listBundles(params = {}) {
    const state = read();
    let bundles = state.bundles.filter((bundle) => bundle.status === "available");
    if (params.semester && params.semester !== "all") bundles = bundles.filter((bundle) => {
      const first = state.books.find((book) => book.id === bundle.bookIds[0]);
      return first?.semester === Number(params.semester);
    });
    return { items: bundles.map((bundle) => serializeBundle(state, bundle)) };
  },

  async myBundles() {
    const state = read();
    const user = guardUser(state);
    return {
      items: state.bundles.filter((bundle) => bundle.sellerId === user.id).map((bundle) => serializeBundle(state, bundle))
    };
  },

  async createBundle(payload) {
    const state = read();
    const user = guardUser(state);
    const books = payload.bookIds
      .map((bookId) => state.books.find((book) => book.id === bookId))
      .filter((book) => book && book.sellerId === user.id);
    if (books.length < 2) throw new Error("Pick at least two of your own books");
    const listTotal = books.reduce((sum, book) => sum + book.price, 0);
    if (Number(payload.price) >= listTotal) throw new Error("Bundle price should be lower than the total");
    const bundle = {
      id: id("bd"),
      title: payload.title,
      description: payload.description || "",
      sellerId: user.id,
      collegeId: user.collegeId,
      bookIds: books.map((book) => book.id),
      price: Number(payload.price),
      status: "available",
      createdAt: new Date().toISOString()
    };
    state.bundles.unshift(bundle);
    write(state);
    return { bundle: serializeBundle(state, bundle) };
  },

  async getBundle(bundleId) {
    const state = read();
    const bundle = state.bundles.find((entry) => entry.id === bundleId);
    if (!bundle) throw new Error("Bundle not found");
    return { bundle: serializeBundle(state, bundle) };
  },

  async removeBundle(bundleId) {
    const state = read();
    guardUser(state);
    const bundle = state.bundles.find((entry) => entry.id === bundleId);
    if (bundle) bundle.status = "removed";
    write(state);
    return { ok: true };
  },

  // ---------- chats ----------
  async listChats() {
    const state = read();
    const user = guardUser(state);
    const threads = state.threads
      .filter((thread) => thread.buyerId === user.id || thread.sellerId === user.id)
      .sort((a, b) => {
        const aLast = a.messages[a.messages.length - 1]?.createdAt || a.createdAt;
        const bLast = b.messages[b.messages.length - 1]?.createdAt || b.createdAt;
        return new Date(bLast) - new Date(aLast);
      });
    const items = threads.map((thread) => threadSummary(state, thread, user.id));
    return { items, unreadTotal: items.reduce((sum, item) => sum + (item.unread || 0), 0) };
  },

  async openChat(bookId) {
    const state = read();
    const user = guardUser(state);
    const book = state.books.find((entry) => entry.id === bookId);
    if (!book) throw new Error("Book not found");
    if (book.sellerId === user.id) throw new Error("This is your own listing");
    let thread = state.threads.find(
      (entry) => entry.bookId === bookId && entry.buyerId === user.id && entry.sellerId === book.sellerId
    );
    if (!thread) {
      thread = {
        id: id("t"),
        bookId,
        buyerId: user.id,
        sellerId: book.sellerId,
        unreadFor: null,
        createdAt: new Date().toISOString(),
        messages: []
      };
      state.threads.push(thread);
      write(state);
    }
    return { thread: threadSummary(state, thread, user.id) };
  },

  async getChat(threadId) {
    const state = read();
    const user = guardUser(state);
    const thread = state.threads.find((entry) => entry.id === threadId);
    if (!thread) throw new Error("Chat not found");
    if (thread.buyerId !== user.id && thread.sellerId !== user.id) throw new Error("This chat is not yours");
    if (thread.unreadFor === user.id) {
      thread.unreadFor = null;
      write(state);
    }
    return {
      thread: threadSummary(state, thread, user.id),
      messages: thread.messages.map((message) => ({
        id: message.id,
        text: message.text,
        kind: "text",
        sender: {
          id: message.senderId,
          name: findUser(state, message.senderId)?.name,
          avatarColor: findUser(state, message.senderId)?.avatarColor
        },
        mine: message.senderId === user.id,
        createdAt: message.createdAt
      }))
    };
  },

  async sendMessage(threadId, text) {
    const state = read();
    const user = guardUser(state);
    const thread = state.threads.find((entry) => entry.id === threadId);
    if (!thread) throw new Error("Chat not found");
    if (thread.buyerId !== user.id && thread.sellerId !== user.id) throw new Error("This chat is not yours");
    const message = {
      id: id("m"),
      senderId: user.id,
      text: String(text).trim(),
      createdAt: new Date().toISOString()
    };
    thread.messages.push(message);
    write(state);
    simulateReply(threadId, user.id);
    return {
      message: {
        id: message.id,
        text: message.text,
        kind: "text",
        sender: { id: user.id, name: user.name, avatarColor: user.avatarColor },
        mine: true,
        createdAt: message.createdAt
      }
    };
  },

  async markChatRead(threadId) {
    const state = read();
    const user = guardUser(state);
    const thread = state.threads.find((entry) => entry.id === threadId);
    if (thread && thread.unreadFor === user.id) {
      thread.unreadFor = null;
      write(state);
    }
    return { ok: true };
  },

  // ---------- reports ----------
  async createReport({ targetType, targetId, reason, details }) {
    const state = read();
    const user = guardUser(state);
    if (state.reports.some((report) => report.reporterId === user.id && report.targetId === targetId && report.status === "open")) {
      throw new Error("You already reported this. The admin team is looking at it.");
    }
    const target =
      targetType === "book"
        ? state.books.find((book) => book.id === targetId)
        : state.notes.find((note) => note.id === targetId);
    if (!target) throw new Error("Listing not found");
    target.reportCount = (target.reportCount || 0) + 1;
    const report = {
      id: id("r"),
      reporterId: user.id,
      targetType,
      targetId,
      targetLabel: target.title,
      reason,
      details: details || "",
      status: "open",
      resolutionNote: "",
      handledBy: null,
      createdAt: new Date().toISOString()
    };
    state.reports.unshift(report);
    write(state);
    return { report: { id: report.id, status: report.status }, message: "Report sent to the admin" };
  },

  // ---------- admin ----------
  async adminOverview() {
    const state = read();
    const user = guardUser(state);
    if (user.role !== "admin") throw new Error("Only admin accounts can do this");
    const byBranchMap = new Map();
    state.books
      .filter((book) => book.status === "available")
      .forEach((book) => byBranchMap.set(book.branch, (byBranchMap.get(book.branch) || 0) + 1));
    const bySemesterMap = new Map();
    state.books
      .filter((book) => book.status === "available")
      .forEach((book) => bySemesterMap.set(book.semester, (bySemesterMap.get(book.semester) || 0) + 1));
    const savingsTotal = state.books
      .filter((book) => book.status !== "removed")
      .reduce((sum, book) => sum + (book.mrp - book.price), 0);
    return {
      counts: {
        books: state.books.filter((book) => book.status !== "removed").length,
        availableBooks: state.books.filter((book) => book.status === "available").length,
        soldBooks: state.books.filter((book) => book.status === "sold").length,
        notes: state.notes.filter((note) => note.status === "active").length,
        students: state.users.filter((entry) => entry.role !== "admin").length,
        openReports: state.reports.filter((report) => report.status === "open").length,
        messages: state.threads.reduce((sum, thread) => sum + thread.messages.length, 0),
        colleges: state.colleges.length,
        chats: state.threads.length
      },
      savingsTotal,
      byBranch: [...byBranchMap.entries()]
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6),
      bySemester: [...bySemesterMap.entries()]
        .map(([semester, count]) => ({ semester, count }))
        .sort((a, b) => a.semester - b.semester),
      recentUsers: state.users
        .filter((entry) => entry.role !== "admin")
        .slice(-5)
        .reverse()
        .map((entry) => ({
          id: entry.id,
          name: entry.name,
          email: entry.email,
          role: entry.role,
          college: findCollege(state, entry.collegeId)?.shortName,
          createdAt: entry.createdAt
        })),
      recentReports: state.reports
        .filter((report) => report.status === "open")
        .slice(0, 5)
        .map((report) => ({
          id: report.id,
          targetType: report.targetType,
          targetLabel: report.targetLabel,
          reason: report.reason,
          reporter: findUser(state, report.reporterId)?.name,
          createdAt: report.createdAt
        }))
    };
  },

  async adminUsers(params = {}) {
    const state = read();
    const user = guardUser(state);
    if (user.role !== "admin") throw new Error("Only admin accounts can do this");
    let users = [...state.users];
    if (params.role && params.role !== "all") users = users.filter((entry) => entry.role === params.role);
    if (params.search) {
      const term = String(params.search).toLowerCase();
      users = users.filter((entry) => matches(entry.name, term) || matches(entry.email, term));
    }
    const page = paginate(users, params.page, params.limit || 50);
    return {
      ...page,
      items: page.items.map((entry) => ({
        ...publicUser(state, entry),
        college: findCollege(state, entry.collegeId)
          ? {
              id: entry.collegeId,
              name: findCollege(state, entry.collegeId).name,
              shortName: findCollege(state, entry.collegeId).shortName
            }
          : null
      }))
    };
  },

  async adminUpdateUser(userId, payload) {
    const state = read();
    const admin = guardUser(state);
    if (admin.role !== "admin") throw new Error("Only admin accounts can do this");
    const user = findUser(state, userId);
    if (!user) throw new Error("Student not found");
    Object.assign(user, payload);
    write(state);
    return { user: publicUser(state, user) };
  },

  async adminBooks(params = {}) {
    const state = read();
    const admin = guardUser(state);
    if (admin.role !== "admin") throw new Error("Only admin accounts can do this");
    let books = [...state.books];
    if (params.status && params.status !== "all") books = books.filter((book) => book.status === params.status);
    const page = paginate(books, params.page, params.limit || 50);
    return { ...page, items: page.items.map((book) => serializeBook(state, book, admin)) };
  },

  async adminUpdateBook(bookId, payload) {
    const state = read();
    const admin = guardUser(state);
    if (admin.role !== "admin") throw new Error("Only admin accounts can do this");
    const book = state.books.find((entry) => entry.id === bookId);
    if (!book) throw new Error("Listing not found");
    Object.assign(book, payload);
    if (book.status === "sold") book.soldAt = new Date().toISOString();
    write(state);
    return { ok: true, status: book.status };
  },

  async adminNotes() {
    const state = read();
    const admin = guardUser(state);
    if (admin.role !== "admin") throw new Error("Only admin accounts can do this");
    return { items: state.notes.map((note) => serializeNote(state, note)) };
  },

  async adminUpdateNote(noteId, payload) {
    const state = read();
    const admin = guardUser(state);
    if (admin.role !== "admin") throw new Error("Only admin accounts can do this");
    const note = state.notes.find((entry) => entry.id === noteId);
    if (!note) throw new Error("Note not found");
    Object.assign(note, payload);
    write(state);
    return { ok: true, status: note.status };
  },

  async adminReports(params = {}) {
    const state = read();
    const admin = guardUser(state);
    if (admin.role !== "admin") throw new Error("Only admin accounts can do this");
    let reports = [...state.reports];
    if (params.status && params.status !== "all") reports = reports.filter((report) => report.status === params.status);
    return {
      items: reports.map((report) => ({
        id: report.id,
        targetType: report.targetType,
        targetId: report.targetId,
        targetLabel: report.targetLabel,
        reason: report.reason,
        details: report.details,
        status: report.status,
        reporter: (() => {
          const reporter = findUser(state, report.reporterId);
          return reporter ? { name: reporter.name, email: reporter.email } : null;
        })(),
        handledBy: findUser(state, report.handledBy)?.name || null,
        resolutionNote: report.resolutionNote,
        createdAt: report.createdAt
      }))
    };
  },

  async adminReportAction(reportId, { action, note }) {
    const state = read();
    const admin = guardUser(state);
    if (admin.role !== "admin") throw new Error("Only admin accounts can do this");
    const report = state.reports.find((entry) => entry.id === reportId);
    if (!report) throw new Error("Report not found");
    if (action === "remove-target") {
      if (report.targetType === "book") {
        const book = state.books.find((entry) => entry.id === report.targetId);
        if (book) book.status = "removed";
      } else {
        const noteEntry = state.notes.find((entry) => entry.id === report.targetId);
        if (noteEntry) noteEntry.status = "removed";
      }
      report.status = "resolved";
    } else {
      report.status = action === "resolve" ? "resolved" : "dismissed";
    }
    report.resolutionNote = note || "";
    report.handledBy = admin.id;
    write(state);
    return { ok: true, status: report.status };
  },

  async adminColleges() {
    const state = read();
    const admin = guardUser(state);
    if (admin.role !== "admin") throw new Error("Only admin accounts can do this");
    return {
      items: state.colleges.map((college) => ({
        ...college,
        students: state.users.filter((user) => user.collegeId === college.id).length
      }))
    };
  }
};

export default demoApi;
