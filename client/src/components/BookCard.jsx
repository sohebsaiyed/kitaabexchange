import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Heart, MessageCircle } from "lucide-react";
import BookCover from "./BookCover.jsx";
import Avatar from "./Avatar.jsx";
import { api } from "../api/index.js";
import { inr } from "../lib/format.js";
import { categoryOf } from "../lib/constants.js";
import { openChat, pushToast } from "../app/uiSlice.js";
import { selectIsAuthed } from "../app/authSlice.js";

/**
 * Compact horizontal card on phones, cover-forward card from tablet up.
 */
export default function BookCard({ book, className = "" }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const isAuthed = useSelector(selectIsAuthed);

  const save = useMutation({
    mutationFn: () => api.toggleWishlist(book.id),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
      dispatch(
        pushToast({
          title: result.saved ? "Saved to your wishlist" : "Removed from wishlist",
          body: result.saved ? "You will find it under Wishlist." : undefined
        })
      );
    },
    onError: (error) => {
      if (!isAuthed) {
        navigate(`/login?next=/books/${book.id}`);
        return;
      }
      dispatch(pushToast({ title: "Could not save this book", body: error.message, tone: "error" }));
    }
  });

  const startChat = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isAuthed) {
      navigate(`/login?next=/books/${book.id}`);
      return;
    }
    dispatch(openChat({ bookId: book.id }));
  };

  const toggleSave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isAuthed) {
      navigate(`/login?next=/books/${book.id}`);
      return;
    }
    save.mutate();
  };

  const meta =
    categoryOf(book) === "general"
      ? book.genre || "General"
      : [book.semester ? `Sem ${book.semester}` : null, book.branch].filter(Boolean).join(" · ");

  return (
    <article
      className={`group relative flex gap-3 rounded-2xl bg-white p-2.5 shadow-soft transition sm:flex-col sm:gap-0 sm:rounded-none sm:bg-transparent sm:p-0 sm:shadow-none ${className}`}
    >
      <div className="relative w-[58px] shrink-0 sm:w-full">
        <Link to={`/books/${book.id}`} className="block" aria-label={book.title}>
          <BookCover book={book} size="sm" className="aspect-[3/4] w-full shadow-cover sm:hidden" />
          <BookCover
            book={book}
            className="hidden aspect-[3/4] w-full shadow-cover transition duration-300 sm:block sm:group-hover:-translate-y-1 sm:group-hover:shadow-pop"
          />
        </Link>
        <button
          type="button"
          onClick={toggleSave}
          aria-label={book.isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
          aria-pressed={book.isWishlisted}
          className={`absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full shadow-soft transition sm:right-2.5 sm:top-2.5 sm:h-8 sm:w-8 sm:shadow-none sm:backdrop-blur ${
            book.isWishlisted
              ? "bg-white text-coral-500"
              : "bg-white/90 text-ink-400 sm:bg-white/25 sm:text-white sm:opacity-100 sm:hover:bg-white/90 sm:hover:text-ink-700"
          }`}
        >
          <Heart size={12} strokeWidth={1.9} fill={book.isWishlisted ? "currentColor" : "none"} />
        </button>
        {book.status !== "available" ? (
          <span className="kx-badge absolute left-1 top-1 bg-white/92 text-ink-700 sm:left-2.5 sm:top-2.5">
            {book.status === "sold" ? "Sold" : "Rsvd"}
          </span>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center sm:mt-3 sm:block">
        <p className="kx-eyebrow truncate">
          {meta}
          {book.condition ? <span className="text-ink-300"> · {book.condition}</span> : null}
          {book.language && book.language !== "English" ? <span className="text-ink-300"> · {book.language}</span> : null}
        </p>
        <Link to={`/books/${book.id}`} className="mt-0.5 block sm:mt-1">
          <h3 className="line-clamp-2 font-display text-[13.5px] leading-snug text-ink-900 group-hover:text-ink-700 sm:text-[15px]">
            {book.title}
          </h3>
          <p className="mt-0.5 line-clamp-1 text-[11px] text-ink-400 sm:text-[11.5px]">{book.author}</p>
        </Link>

        <div className="mt-1 flex flex-wrap items-baseline gap-x-2 sm:mt-2">
          {book.isFree ? (
            <>
              <span className="text-[13px] font-semibold text-sage-600 sm:text-[14px]">Free</span>
              <span className="kx-badge bg-sage-50 text-sage-600 text-[9px]">Donate</span>
            </>
          ) : (
            <>
              <span className="text-[13px] font-semibold text-ink-900 sm:text-[14px]">{inr(book.price)}</span>
              <span className="text-[10.5px] text-ink-300 line-through sm:text-[11px]">{inr(book.mrp)}</span>
              <span className="kx-tag ml-auto text-[10px] sm:text-[11px]">{book.discountPercent}% off</span>
            </>
          )}
          <button
            type="button"
            onClick={startChat}
            aria-label={`Chat about ${book.title}`}
            className="rounded-full p-1 text-ink-400 transition hover:text-ink-900 sm:hidden"
          >
            <MessageCircle size={14} strokeWidth={1.8} />
          </button>
        </div>

        <div className="mt-2 hidden items-center gap-1.5 border-t border-ink-100 pt-2 sm:flex">
          <Avatar name={book.seller?.name} color={book.seller?.avatarColor} size="xs" />
          <span className="min-w-0 flex-1 truncate text-[10.5px] text-ink-500">
            {book.seller?.name}
            {book.seller?.verified ? <BadgeCheck size={11} className="ml-0.5 inline text-sage-500" strokeWidth={2} /> : null}
            {book.college?.shortName ? <span className="text-ink-300"> · {book.college.shortName}</span> : null}
          </span>
          <button
            type="button"
            onClick={startChat}
            aria-label={`Chat about ${book.title}`}
            className="rounded-full p-1.5 text-ink-400 transition hover:bg-ink-50 hover:text-ink-900"
          >
            <MessageCircle size={14} strokeWidth={1.7} />
          </button>
        </div>
      </div>
    </article>
  );
}
