import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  Check,
  Copy,
  Eye,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import BookCover from "../components/BookCover.jsx";
import BookCard from "../components/BookCard.jsx";
import Avatar from "../components/Avatar.jsx";
import ReportDialog from "../components/ReportDialog.jsx";
import { api } from "../api/index.js";
import { inr, timeAgo } from "../lib/format.js";
import { CONDITION_STYLES } from "../lib/constants.js";
import { openChat, pushToast } from "../app/uiSlice.js";
import { selectIsAuthed, selectUser } from "../app/authSlice.js";

export default function BookDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const isAuthed = useSelector(selectIsAuthed);
  const user = useSelector(selectUser);
  const [reportOpen, setReportOpen] = useState(false);
  const [phoneVisible, setPhoneVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  const query = useQuery({ queryKey: ["book", id], queryFn: () => api.getBook(id) });
  const book = query.data?.book;

  const save = useMutation({
    mutationFn: () => api.toggleWishlist(id),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["book", id] });
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
      dispatch(pushToast({ title: result.saved ? "Saved to your wishlist" : "Removed from wishlist" }));
    },
    onError: (error) => dispatch(pushToast({ title: "Could not update wishlist", body: error.message, tone: "error" }))
  });

  const copyPhone = async () => {
    try {
      await navigator.clipboard.writeText(book.seller?.phone || "");
      setCopied(true);
      dispatch(pushToast({ title: "Phone number copied" }));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      dispatch(pushToast({ title: "Copy failed", body: "Long press the number to copy it.", tone: "error" }));
    }
  };

  if (query.isLoading) {
    return (
      <div className="kx-shell pt-6">
        <div className="grid gap-10 sm:grid-cols-[240px_1fr]">
          <div className="kx-skeleton aspect-[3/4] w-full max-w-[240px] rounded-cover" />
          <div className="space-y-3">
            <div className="kx-skeleton h-4 w-24" />
            <div className="kx-skeleton h-10 w-3/4" />
            <div className="kx-skeleton h-4 w-1/2" />
            <div className="kx-skeleton h-24 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (query.isError || !book) {
    return (
      <div className="kx-shell py-20 text-center">
        <h1 className="font-display text-[26px] text-ink-900">This listing is not available</h1>
        <p className="mt-2 text-[13px] text-ink-500">It may have been sold or removed by the seller.</p>
        <Link to="/books" className="kx-btn-primary mt-6 inline-flex">
          Back to books
        </Link>
      </div>
    );
  }

  const isOwner = user && book.seller?.id === user.id;
  const openThread = () => {
    if (!isAuthed) return navigate(`/login?next=/books/${book.id}`);
    if (isOwner) return dispatch(pushToast({ title: "This is your own listing", tone: "info" }));
    dispatch(openChat({ bookId: book.id }));
  };

  return (
    <div className="kx-shell pt-4">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-ink-400 transition hover:text-ink-900"
      >
        <ArrowLeft size={13} /> Back to listings
      </button>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="min-w-0">
          <div className="kx-mpanel grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-[230px_minmax(0,1fr)] sm:gap-8">
            <BookCover book={book} size="lg" className="mx-auto aspect-[3/4] w-full max-w-[148px] shadow-cover sm:mx-0 sm:max-w-[230px]" />

            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`kx-badge ${CONDITION_STYLES[book.condition] || "bg-sand text-ink-600"}`}>
                  {book.condition}
                </span>
                {book.category === "general" ? (
                  <span className="kx-badge bg-sand text-ink-600">{book.genre || "General"}</span>
                ) : (
                  <>
                    <span className="kx-badge bg-sand text-ink-600">Sem {book.semester}</span>
                    <span className="kx-badge bg-sand text-ink-600">{book.branch}</span>
                  </>
                )}
                {book.status !== "available" ? (
                  <span className="kx-badge bg-ink-900 text-paper">
                    {book.status === "sold" ? "Sold" : "Reserved"}
                  </span>
                ) : null}
              </div>

              <h1 className="mt-2 font-display text-[22px] leading-[1.2] text-ink-900 sm:mt-3 sm:text-[36px]">{book.title}</h1>
              <p className="mt-1.5 text-[13px] text-ink-500">
                by <span className="font-medium text-ink-700">{book.author}</span>
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10.5px] text-ink-400">
                <span className="inline-flex items-center gap-1">
                  <Eye size={11} /> {book.views} views
                </span>
                <span className="inline-flex items-center gap-1">
                  <Heart size={11} /> {book.savedCount} saved
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin size={11} /> {book.college?.shortName}
                </span>
                <span>Listed {timeAgo(book.createdAt)}</span>
              </div>

              <div className="mt-4 border-y border-ink-100 py-3 sm:mt-5 sm:py-4">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="font-display text-[26px] leading-none text-ink-900 sm:text-[32px]">{inr(book.price)}</span>
                  <span className="text-[12px] text-ink-300 line-through">{inr(book.mrp)}</span>
                  <span className="kx-badge bg-coral-50 text-coral-700">Save {inr(book.savings)}</span>
                </div>
                <p className="mt-1.5 text-[11.5px] text-ink-500">
                  {book.discountPercent}% below the printed price of {inr(book.mrp)}
                </p>
              </div>

              {book.highlights?.length ? (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {book.highlights.map((highlight) => (
                    <span key={highlight} className="kx-chip">
                      <Sparkles size={11} className="text-coral-500" /> {highlight}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <section className="kx-mpanel mt-4 lg:mt-10">
            <h2 className="kx-eyebrow">About this copy</h2>
            <p className="mt-3 max-w-2xl whitespace-pre-line text-[13px] leading-relaxed text-ink-600">
              {book.description || "The seller has not added a description yet. Message them for photos and details."}
            </p>

            <dl className="kx-mpanel mt-3 grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-0 sm:grid-cols-2 lg:mt-6">
              {[
                ["Edition", book.edition || "Not specified"],
                ["Publisher", book.publisher || "Not specified"],
                ["Subject", book.subject],
                ["Condition", book.condition],
                ["Pickup point", book.pickupSpot || "Decide in chat"],
                ["College", book.college?.name]
              ].map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-4 border-b border-ink-100 py-2.5">
                  <dt className="text-[10px] font-semibold uppercase tracking-label text-ink-400">{label}</dt>
                  <dd className="text-right text-[11.5px] font-medium text-ink-800">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="mt-4 rounded-card border border-ink-100 bg-white p-4 shadow-soft sm:p-5 lg:mt-10 lg:shadow-none">
            <div className="flex items-start gap-3">
              <Avatar name={book.seller?.name} color={book.seller?.avatarColor} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13px] font-medium text-ink-900">{book.seller?.name}</p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-sage-50 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-sage-600">
                    <BadgeCheck size={10} /> Campus verified
                  </span>
                </div>
                <p className="mt-0.5 text-[11.5px] text-ink-500">
                  {book.seller?.branch} {book.seller?.semester ? `· Semester ${book.seller.semester}` : ""} ·{" "}
                  {book.college?.shortName}
                </p>
                {book.seller?.ratingCount ? (
                  <p className="mt-1 text-[10.5px] text-ink-400">
                    {Number(book.seller.ratingAvg).toFixed(1)} rating from {book.seller.ratingCount} students
                  </p>
                ) : null}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button type="button" onClick={openThread} className="kx-btn-primary kx-btn-sm">
                    <MessageCircle size={13} /> Chat with seller
                  </button>
                  {isAuthed && book.seller?.phone ? (
                    phoneVisible ? (
                      <button type="button" onClick={copyPhone} className="kx-btn-ghost kx-btn-sm">
                        <Phone size={13} /> {book.seller.phone}
                        {copied ? <Check size={12} className="text-sage-500" /> : <Copy size={12} />}
                      </button>
                    ) : (
                      <button type="button" onClick={() => setPhoneVisible(true)} className="kx-btn-ghost kx-btn-sm">
                        <Phone size={13} /> Show number
                      </button>
                    )
                  ) : (
                    <Link to="/login" className="kx-btn-ghost kx-btn-sm">
                      <Phone size={13} /> Sign in for contact
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </section>

          <div className="mt-5 flex flex-wrap items-center gap-4 text-[10.5px] text-ink-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={12} className="text-sage-500" /> Meet inside campus. Pay only after you see the book.
            </span>
            {!isOwner ? (
              <button
                type="button"
                onClick={() => (isAuthed ? setReportOpen(true) : navigate(`/login?next=/books/${book.id}`))}
                className="inline-flex items-center gap-1 font-medium text-ink-400 transition hover:text-coral-600"
              >
                <Flag size={11} /> Report this listing
              </button>
            ) : null}
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-panel bg-white p-6 shadow-card">
            <p className="kx-eyebrow">Your price</p>
            <div className="mt-2 flex items-end justify-between">
              <p className="font-display text-[34px] leading-none text-ink-900">{inr(book.price)}</p>
              <span className="kx-badge bg-coral-50 text-coral-700">{book.discountPercent}% off</span>
            </div>
            <p className="mt-2 text-[11.5px] text-ink-500">
              MRP <span className="line-through">{inr(book.mrp)}</span> · you save{" "}
              <span className="font-semibold text-ink-800">{inr(book.savings)}</span>
            </p>

            <div className="mt-5 space-y-2">
              <button type="button" onClick={openThread} className="kx-btn-primary w-full">
                <MessageCircle size={14} /> Message seller
                <ArrowUpRight size={14} strokeWidth={1.9} />
              </button>
              <button
                type="button"
                onClick={() => (isAuthed ? save.mutate() : navigate(`/login?next=/books/${book.id}`))}
                className="kx-btn-ghost w-full"
                disabled={save.isPending}
              >
                <Heart
                  size={14}
                  fill={book.isWishlisted ? "currentColor" : "none"}
                  className={book.isWishlisted ? "text-coral-500" : ""}
                />
                {book.isWishlisted ? "Saved" : "Save to wishlist"}
              </button>
            </div>

            <ul className="mt-5 space-y-2.5 border-t border-ink-100 pt-4 text-[11px] leading-relaxed text-ink-500">
              <li className="flex items-start gap-2">
                <Check size={12} className="mt-0.5 shrink-0 text-sage-500" /> Zero commission. The seller keeps the
                full amount.
              </li>
              <li className="flex items-start gap-2">
                <Check size={12} className="mt-0.5 shrink-0 text-sage-500" /> Pickup: {book.pickupSpot || "agree in chat"}
              </li>
              <li className="flex items-start gap-2">
                <Check size={12} className="mt-0.5 shrink-0 text-sage-500" /> Ask for more photos before you pay.
              </li>
            </ul>
          </div>

          {query.data?.related?.length ? (
            <div className="mt-5 rounded-panel border border-ink-100 bg-white/70 p-5">
              <p className="kx-eyebrow">Similar books</p>
              <ul className="mt-4 space-y-4">
                {query.data.related.slice(0, 3).map((item) => (
                  <li key={item.id}>
                    <Link to={`/books/${item.id}`} className="group flex items-center gap-3">
                      <BookCover book={item} size="sm" className="h-16 w-12 shrink-0 shadow-soft" />
                      <span className="min-w-0">
                        <span className="block truncate font-display text-[13px] text-ink-800 group-hover:text-coral-600">
                          {item.title}
                        </span>
                        <span className="block text-[10.5px] text-ink-400">
                          {inr(item.price)}
                          {item.category === "general" ? ` · ${item.genre}` : ` · Sem ${item.semester}`}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>

      {query.data?.related?.length ? (
        <section className="mt-16">
          <h2 className="font-display text-[24px] text-ink-900">More from your campus</h2>
          <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-3 sm:mt-6 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-4">
            {query.data.related.map((item) => (
              <BookCard key={item.id} book={item} />
            ))}
          </div>
        </section>
      ) : null}

      <ReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        target={book ? { ...book, targetType: "book" } : null}
      />
    </div>
  );
}
