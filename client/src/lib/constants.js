/** Stream / department: the course a student is enrolled in. */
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
  "B.Tech": ["Computer Science", "Information Technology", "AI & ML", "Mechanical", "Civil", "Electrical", "Electronics"],
  BCA: ["Computer Science", "Information Technology", "AI & ML"],
  BBA: ["General / Common"],
  "B.Com": ["General / Common"],
  "B.Sc": ["Computer Science", "General / Common"],
  "B.Sc IT": ["Information Technology"],
  Medical: ["Pharmacy", "Nursing", "Physiotherapy"],
  Arts: ["General / Common"],
  "Common / First Year": ["General / Common"]
};

export const LANGUAGES = ["English", "Hindi", "Gujarati"];

export const PICKUP_POINTS = [
  "Main Canteen",
  "Central Library",
  "Hostel Gate",
  "Main Gate",
  "Parking Lot",
  "Auditorium Steps",
  "Sports Ground"
];

export const MARK_LEVELS = [
  { value: "none", label: "None" },
  { value: "light", label: "A few pages" },
  { value: "heavy", label: "All through" }
];

export const CONDITION_SCORE_LABELS = {
  5: "Almost new",
  4: "Well kept",
  3: "Read once",
  2: "Heavily used",
  1: "Study copy"
};

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export const CONDITIONS = ["Like New", "Good", "Fair"];

export const CATEGORIES = [
  { value: "academic", label: "Academic", short: "Academic", caption: "Semester textbooks and reference books" },
  { value: "comics", label: "Comics", short: "Comics", caption: "Marvel, Raj Comics, Chacha Chaudhary" },
  { value: "fiction", label: "Novels and Fiction", short: "Fiction", caption: "Novels, thrillers and short stories" },
  { value: "nonfiction", label: "Non-fiction", short: "Non-fiction", caption: "Real stories, essays and big ideas" },
  { value: "self_help", label: "Self-help", short: "Self-help", caption: "Habits, money and mindset" },
  { value: "biography", label: "Biography", short: "Biography", caption: "Life stories worth reading" },
  { value: "children", label: "Children and Young Readers", short: "Children", caption: "Comics and stories for younger readers" },
  { value: "language", label: "Language Learning", short: "Language", caption: "Hindi, Gujarati and English practice" }
];

export const GENRES = [
  "Fiction",
  "Thriller",
  "Romance",
  "Self-help",
  "Biography",
  "Comics",
  "Children",
  "Language learning",
  "Non-fiction"
];

export const NOTE_TYPES = [
  { value: "notes", label: "Study notes" },
  { value: "pyq", label: "PYQ papers" },
  { value: "lab", label: "Lab manuals" },
  { value: "syllabus", label: "Syllabus" }
];

export const REPORT_REASONS = [
  "Wrong or misleading details",
  "Book is already sold",
  "Price is not genuine",
  "Spam or duplicate listing",
  "Abusive behaviour",
  "Copyright issue in notes",
  "Other"
];

/**
 * Book cover tones. Keys match the seeded coverColor values so old listings
 * keep working; the palette is the warm, printed-book look of the redesign.
 */
export const COVER_TONES = {
  indigo: { bg: "#2B2C48", edge: "#1D1E33", ink: "#F3EAD6", accent: "#D8B45B" },
  amber: { bg: "#8A5A22", edge: "#5F3C14", ink: "#FBF0D9", accent: "#F2C879" },
  emerald: { bg: "#2C4A3B", edge: "#1C3227", ink: "#EDF1E4", accent: "#B7C99A" },
  rose: { bg: "#7C3239", edge: "#552126", ink: "#FBE9E4", accent: "#E8A89B" },
  sky: { bg: "#28465B", edge: "#1A303F", ink: "#EAF1F4", accent: "#A9C6D6" },
  violet: { bg: "#4A3A62", edge: "#322745", ink: "#F1E9F3", accent: "#C8B0D9" },
  teal: { bg: "#1F4A48", edge: "#143331", ink: "#E8F1EC", accent: "#9CC7BC" },
  orange: { bg: "#8A4526", edge: "#5E2E18", ink: "#FBEDE2", accent: "#EFB183" }
};

export const COVER_KEYS = Object.keys(COVER_TONES);

/** Kept for backwards compatibility with older imports. */
export const COVER_GRADIENTS = Object.fromEntries(
  Object.entries(COVER_TONES).map(([key, tone]) => [key, tone.bg])
);

export const AVATAR_COLORS = {
  indigo: "bg-[#E4E6F0] text-[#3B3F63]",
  amber: "bg-[#F6EBD6] text-[#8A5A22]",
  emerald: "bg-[#E2ECE0] text-[#3C5C43]",
  rose: "bg-[#F8E3E1] text-[#8C3B3B]",
  sky: "bg-[#E1EBF1] text-[#2E5069]",
  violet: "bg-[#EBE3F0] text-[#513F66]",
  teal: "bg-[#DEEBE7] text-[#255651]",
  orange: "bg-[#F7E6D9] text-[#8A4526]"
};

export const CONDITION_STYLES = {
  "Like New": "bg-sage-50 text-sage-600",
  Good: "bg-sand text-ink-600",
  Fair: "bg-coral-50 text-coral-700"
};

export const QUICK_REPLIES = [
  "Is it still available?",
  "Can we meet at the canteen?",
  "Is the price negotiable?",
  "Which edition is this?"
];

/** Academic listings carry a stream, branch and semester; everything else does not. */
export const isAcademic = (book) => (book?.category || "academic") === "academic";

/** Kept for older callers: "academic" or "other". */
export const categoryOf = (book) => (isAcademic(book) ? "academic" : "other");

/** The small line printed on a cover: a semester for textbooks, the genre for the rest. */
export const bookKicker = (book) => {
  if (!isAcademic(book)) return book?.genre || book?.categoryLabel || "Book";
  if (book?.semester) return `Semester ${book.semester}`;
  return book?.subject || "";
};

/** The meta line under a title: course and semester, or just the genre. */
export const bookMetaLine = (book) => {
  if (!isAcademic(book)) return book?.genre || book?.categoryLabel || "";
  return [book?.stream, book?.semester ? `Sem ${book.semester}` : null].filter(Boolean).join(" · ");
};
