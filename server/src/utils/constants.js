export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

/**
 * Stream / department: the course a student is enrolled in.
 * This is what used to sit in `branch` before the catalogue was split into a
 * stream + branch pair, so the old course names stay valid here.
 */
export const STREAMS = [
  "B.Tech",
  "BCA",
  "BBA",
  "B.Com",
  "B.Sc",
  "B.Sc IT",
  "Medical",
  "Arts",
  "Common / First Year"
];

/** Branch: the specialisation inside a stream. */
export const BRANCHES = [
  "Computer Science",
  "Information Technology",
  "AI & ML",
  "Mechanical",
  "Civil",
  "Electrical",
  "Electronics",
  "Pharmacy",
  "Nursing",
  "Physiotherapy",
  "General / Common"
];

export const STREAM_BRANCHES = {
  "B.Tech": [
    "Computer Science",
    "Information Technology",
    "AI & ML",
    "Mechanical",
    "Civil",
    "Electrical",
    "Electronics"
  ],
  BCA: ["Computer Science", "Information Technology", "AI & ML"],
  BBA: ["General / Common"],
  "B.Com": ["General / Common"],
  "B.Sc": ["Computer Science", "General / Common"],
  "B.Sc IT": ["Information Technology"],
  Medical: ["Pharmacy", "Nursing", "Physiotherapy"],
  Arts: ["General / Common"],
  "Common / First Year": ["General / Common"]
};

/**
 * Listings created before the stream/branch split (and the older client build)
 * send the course name in `branch`. These map onto the new pair so nothing
 * already in the database or on a student's laptop stops working.
 */
export const LEGACY_COURSE_MAP = {
  BCA: { stream: "BCA", branch: "Computer Science" },
  BBA: { stream: "BBA", branch: "General / Common" },
  "B.Com": { stream: "B.Com", branch: "General / Common" },
  "B.Sc": { stream: "B.Sc", branch: "General / Common" },
  "B.Sc IT": { stream: "B.Sc IT", branch: "Information Technology" },
  "Computer Engineering": { stream: "B.Tech", branch: "Computer Science" },
  "IT Engineering": { stream: "B.Tech", branch: "Information Technology" },
  "Mechanical Engineering": { stream: "B.Tech", branch: "Mechanical" },
  "Electrical Engineering": { stream: "B.Tech", branch: "Electrical" },
  "Civil Engineering": { stream: "B.Tech", branch: "Civil" },
  "Common / First Year": { stream: "Common / First Year", branch: "General / Common" }
};

export const LEGACY_COURSES = Object.keys(LEGACY_COURSE_MAP);

/**
 * Turns whatever the form sent into a valid stream + branch pair.
 * Accepts a legacy course name in `branch`, a stream + branch pair, or a
 * stream on its own (branch then defaults to the stream's first branch).
 */
export const normalizeStreamBranch = (rawBranch, rawStream) => {
  const branch = String(rawBranch || "").trim();
  const stream = String(rawStream || "").trim();

  if (LEGACY_COURSE_MAP[branch] && !stream) return { ...LEGACY_COURSE_MAP[branch] };
  if (LEGACY_COURSE_MAP[branch] && stream && !BRANCHES.includes(branch)) {
    const mapped = LEGACY_COURSE_MAP[branch];
    return { stream: STREAMS.includes(stream) ? stream : mapped.stream, branch: mapped.branch };
  }
  if (STREAMS.includes(stream)) {
    if (BRANCHES.includes(branch) && (STREAM_BRANCHES[stream] || []).includes(branch)) {
      return { stream, branch };
    }
    if (BRANCHES.includes(branch)) return { stream, branch };
    return { stream, branch: (STREAM_BRANCHES[stream] || ["General / Common"])[0] };
  }
  if (BRANCHES.includes(branch)) return { stream: "Common / First Year", branch };
  return { stream: "Common / First Year", branch: "General / Common" };
};

export const CONDITIONS = ["Like New", "Good", "Fair"];

/** How heavily the previous owner marked the book up. */
export const MARK_LEVELS = ["none", "light", "heavy"];

export const MARK_LEVEL_LABELS = {
  none: "None",
  light: "A few pages",
  heavy: "All through"
};

export const CONDITION_SCORE_LABELS = {
  5: "Almost new",
  4: "Well kept",
  3: "Read once",
  2: "Heavily used",
  1: "Study copy"
};

export const PICKUP_POINTS = [
  "Main Canteen",
  "Central Library",
  "Hostel Gate",
  "Main Gate",
  "Parking Lot",
  "Auditorium Steps",
  "Sports Ground"
];

/** Where a listing can be picked up, mapped from the older free-text spot. */
export const legacyPickupPoint = (text) => {
  const value = String(text || "").toLowerCase();
  if (!value) return "";
  if (value.includes("canteen") || value.includes("cafeteria")) return "Main Canteen";
  if (value.includes("library")) return "Central Library";
  if (value.includes("hostel")) return "Hostel Gate";
  if (value.includes("gate")) return "Main Gate";
  if (value.includes("parking") || value.includes("bike")) return "Parking Lot";
  if (value.includes("auditorium") || value.includes("seminar")) return "Auditorium Steps";
  if (value.includes("ground") || value.includes("court")) return "Sports Ground";
  return "";
};

/** Top level categories of the catalogue. */
export const BOOK_CATEGORIES = [
  "academic",
  "comics",
  "fiction",
  "nonfiction",
  "self_help",
  "biography",
  "children",
  "language"
];

export const CATEGORY_LABELS = {
  academic: "Academic",
  comics: "Comics",
  fiction: "Novels and Fiction",
  nonfiction: "Non-fiction",
  self_help: "Self-help",
  biography: "Biography",
  children: "Children and Young Readers",
  language: "Language Learning"
};

export const CATEGORY_CAPTIONS = {
  academic: "Semester textbooks and reference books",
  comics: "Marvel, Raj Comics, Chacha Chaudhary and more",
  fiction: "Novels, thrillers and short stories",
  nonfiction: "Real stories, essays and big ideas",
  self_help: "Habits, money and mindset",
  biography: "Life stories of people worth reading",
  children: "Comics and stories for younger readers",
  language: "Hindi, Gujarati and English practice"
};

/** `general` was the old catch-all category; it now resolves by genre. */
export const LEGACY_GENRE_CATEGORY = {
  Fiction: "fiction",
  Thriller: "fiction",
  Romance: "fiction",
  "Self-help": "self_help",
  Biography: "biography",
  Comics: "comics",
  Children: "children",
  "Language learning": "language",
  "Non-fiction": "nonfiction"
};

export const LANGUAGES = ["English", "Hindi", "Gujarati"];

export const GENRES = [
  "Fiction",
  "Thriller",
  "Romance",
  "Self-help",
  "Biography",
  "Comics",
  "Children",
  "Language learning",
  "Non-fiction",
  "Superhero",
  "Humour",
  "Mythology",
  "Horror"
];

export const NOTE_TYPES = ["notes", "pyq", "lab", "syllabus"];

export const NOTE_TYPE_LABELS = {
  notes: "Study notes",
  pyq: "Previous year paper",
  lab: "Lab manual",
  syllabus: "Syllabus"
};

export const REPORT_REASONS = [
  "Wrong or misleading details",
  "Book is already sold",
  "Price is not genuine",
  "Spam or duplicate listing",
  "Abusive behaviour",
  "Copyright issue in notes",
  "Other"
];

export const BOOK_STATUS = ["available", "reserved", "sold", "removed"];

export const OFFER_STATUS = ["pending", "countered", "accepted", "declined", "withdrawn", "expired"];

export const REQUEST_STATUS = ["open", "fulfilled", "closed"];

export const VERIFICATION_LEVELS = {
  none: "Not verified",
  email: "Campus email verified",
  student_id: "Student ID verified"
};

export const discountPercent = (mrp, price) => {
  if (!mrp || mrp <= 0) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
};
