export const BRANCHES = [
  "BCA",
  "BBA",
  "B.Com",
  "B.Sc IT",
  "Computer Engineering",
  "IT Engineering",
  "Mechanical Engineering",
  "Electrical Engineering",
  "Civil Engineering",
  "Common / First Year"
];

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export const CONDITIONS = ["Like New", "Good", "Fair"];

export const BOOK_CATEGORIES = ["academic", "general"];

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

export const discountPercent = (mrp, price) => {
  if (!mrp || mrp <= 0) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
};
