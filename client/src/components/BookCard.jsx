import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Heart } from "lucide-react";
import BookCover from "./BookCover.jsx";
import { api } from "../api/index.js";
import { inr } from "../lib/format.js";
import { categoryOf } from "../lib/constants.js";
import { openChat, pushToast } from "../app/uiSlice.js";
import { selectIsAuthed } from "../app/authSlice.js";

/**
 * Cover-forward card, the way the reference lays books out: the art is the
 * card, the title and price sit under it, and nothing else competes.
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
          body: result.saved ? "You will find it under Saved." : undefined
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
      : [book.stream, book.semester ? `Sem ${book.semester}` : null].filter(Boolean).join(" · ");

  return (
    <article className={`group relative ${className}`}>
      <Link to={`/books/${book.id}`} className="block" aria-label={book.title}>
        <div className="relative">
          <BookCover
            book={book}
            className="aspect-[3/4] w-full shadow-cover transition duration-300 group-hover:-translate-y-1.5 group-hover:rotate-[-1.2deg] group-hover:shadow-pop"
          />
          {book.status !== "available" ? (
            <span className="kx-badge absolute left-2 top-2 bg-white/92 text-ink-700">
              {book.status === "sold" ? "Sold" : "Reserved"}
            </span>
          ) : null}
          {book.isFree ? (
            <span className="kx-badge absolute bottom-2 left-2 bg-sage-500 text-white">Free</span>
          ) : null}
        </div>
      </Link>

      <button
        type="button"
        onClick={toggleSave}
        aria-label={book.isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
        aria-pressed={book.isWishlisted}
        className={`absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full shadow-soft backdrop-blur transition ${
          book.isWishlisted ? "bg-white text-coral-500" : "bg-white/85 text-ink-400 hover:text-ink-800"
        }`}
      >
        <Heart size={13} strokeWidth={1.9} fill={book.isWishlisted ? "currentColor" : "none"} />
      </button>

      <div className="mt-3">
        <p className="kx-eyebrow truncate">{meta}</p>
        <Link to={`/books/${book.id}`} className="mt-1 block">
          <h3 className="line-clamp-2 font-display text-[14.5px] leading-snug text-ink-900 group-hover:text-coral-600">
            {book.title}
          </h3>
        </Link>
        <p className="mt-0.5 line-clamp-1 text-[11px] text-ink-400">{book.author}</p>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          {book.isFree ? (
            <span className="text-[13px] font-semibold text-sage-600">Free</span>
          ) : (
            <>
              <span className="text-[13px] font-semibold text-ink-900">{inr(book.price)}</span>
              <span className="text-[10.5px] text-ink-300 line-through">{inr(book.mrp)}</span>
            </>
          )}
          {book.seller?.verified ? (
            <span className="ml-auto inline-flex items-center gap-0.5 text-[9.5px] font-medium text-sage-600">
              <BadgeCheck size={11} strokeWidth={2} /> Verified
            </span>
          ) : null}
        </div>
        <p className="mt-1 truncate text-[10.5px] text-ink-400">
          {book.seller?.name}
          {book.pickupPoint ? ` · ${book.pickupPoint}` : ""}
        </p>
      </div>
    </article>
  );
}
