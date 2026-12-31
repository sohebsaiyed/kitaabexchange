const personBrief = (user) => {
  if (!user) return null;
  if (typeof user === "string") return { id: user };
  return {
    id: user._id || user.id,
    name: user.name,
    avatarColor: user.avatarColor,
    branch: user.branch,
    semester: user.semester,
    ratingAvg: user.ratingAvg,
    ratingCount: user.ratingCount,
    phone: user.phone,
    email: user.email,
    college: user.college && user.college.shortName ? user.college.shortName : undefined
  };
};

export const serializeBook = (book, viewer) => {
  const raw = book.toObject ? book.toObject() : book;
  const wishlist = viewer?.wishlist?.map((id) => String(id)) || [];
  return {
    id: raw._id,
    title: raw.title,
    author: raw.author,
    subject: raw.subject,
    category: raw.category || "academic",
    genre: raw.genre || null,
    semester: raw.semester,
    branch: raw.branch,
    condition: raw.condition,
    edition: raw.edition,
    publisher: raw.publisher,
    mrp: raw.mrp,
    price: raw.price,
    savings: Math.max(0, raw.mrp - raw.price),
    discountPercent: raw.mrp ? Math.round(((raw.mrp - raw.price) / raw.mrp) * 100) : 0,
    description: raw.description,
    highlights: raw.highlights,
    coverColor: raw.coverColor,
    photos: raw.photos,
    status: raw.status,
    city: raw.city,
    pickupSpot: raw.pickupSpot,
    views: raw.views,
    savedCount: raw.savedCount,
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
    category: raw.category || "academic",
    genre: raw.genre || null,
    semester: raw.semester,
    branch: raw.branch,
    type: raw.type,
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
    semester: raw.semester,
    branch: raw.branch,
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
      condition: b.condition
    })),
    createdAt: raw.createdAt
  };
};
