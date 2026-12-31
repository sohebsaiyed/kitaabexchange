import { COVER_TONES } from "../lib/constants.js";

/**
 * A printed-book cover: solid cloth tone, inset frame, serif title, author rule.
 * Uses inline colours because every cover carries its own palette.
 */
export default function BookCover({ book, size = "md", className = "" }) {
  const tone = COVER_TONES[book?.coverColor] || COVER_TONES.indigo;
  // A real cover image when the listing has one; the printed tone below is the
  // fallback, and stays underneath so a slow or broken image never leaves a gap.
  const coverUrl = book?.coverUrl || "";
  const isLarge = size === "lg";
  const isSmall = size === "sm";
  const kicker =
    book?.category === "general"
      ? book?.genre || "General"
      : book?.semester
      ? `Semester ${book.semester}`
      : book?.genre || "";

  return (
    <div
      className={`relative overflow-hidden rounded-cover ${className}`}
      style={{ backgroundColor: tone.bg, color: tone.ink, boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)" }}
      aria-hidden="true"
    >
      <span
        className="absolute inset-y-0 left-0 w-[6px]"
        style={{ background: `linear-gradient(90deg, ${tone.edge}, rgba(0,0,0,0.18))` }}
      />

      {coverUrl ? (
        <img
          src={coverUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      ) : null}
      <span className="absolute inset-0 opacity-[0.14]" style={{ background: `radial-gradient(120% 90% at 80% 0%, ${tone.ink}, transparent 60%)` }} />

      <div
        className={`relative flex h-full flex-col ${
          isLarge ? "px-6 py-6 pl-8" : isSmall ? "px-3 py-3 pl-4" : "px-4 py-4 pl-5"
        }`}
      >
        {kicker && !isSmall ? (
          <span
            className={`font-semibold uppercase ${
              isLarge ? "text-[10px] tracking-[0.2em]" : isSmall ? "text-[6.5px] tracking-[0.14em]" : "text-[8.5px] tracking-[0.18em]"
            }`}
            style={{ color: tone.accent }}
          >
            {kicker}
          </span>
        ) : null}

        <h3
          className={`mt-2 font-display font-normal leading-[1.15] ${
            isLarge ? "text-[20px] sm:text-[27px]" : isSmall ? "text-[10px]" : "text-[13px] sm:text-[15px]"
          }`}
          style={{ color: tone.ink }}
        >
          <span className={isLarge ? "line-clamp-4" : "line-clamp-3"}>{book?.title || "Book title"}</span>
        </h3>

        <div className="mt-auto pt-2">
          <span className="block h-px w-6" style={{ backgroundColor: tone.accent, opacity: 0.8 }} />
          {isSmall ? null : (
            <p
              className={`mt-1.5 truncate ${isLarge ? "text-[12px]" : "text-[10.5px]"}`}
              style={{ color: tone.ink, opacity: 0.72 }}
            >
              {book?.author || "Author"}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
