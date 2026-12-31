import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BadgeCheck,
  Check,
  Copy,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
  ShieldCheck
} from "lucide-react";
import BookCover from "../components/BookCover.jsx";
import BookCard from "../components/BookCard.jsx";
import Avatar from "../components/Avatar.jsx";
import Modal from "../components/Modal.jsx";
import ReportDialog from "../components/ReportDialog.jsx";
import { api } from "../api/index.js";
import { inr, timeAgo } from "../lib/format.js";
import { CONDITION_STYLES, MARK_LEVELS, isAcademic } from "../lib/constants.js";
import { openChat, pushToast } from "../app/uiSlice.js";
import { selectIsAuthed, selectUser } from "../app/authSlice.js";

const levelLabel = (value) => (MARK_LEVELS.find((entry) => entry.value === value) || MARK_LEVELS[0]).label;

function Fact({ label, value }) {
  if (!value) return null;
  return (
    <div className="border-b border-ink-100 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-label text-ink-400">{label}</p>
      <p className="mt-1 text-[12.5px] leading-relaxed text-ink-800">{value}</p>
    </div>
  );
}

export default function BookDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const isAuthed = useSelector(selectIsAuthed);
  const user = useSelector(selectUser);
  const [reportOpen, setReportOpen] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const [offerAmount, setOfferAmount] = useState("");
  const [offerNote, setOfferNote] = useState("");
  const [phoneVisible, setPhoneVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  const query = useQuery({ queryKey: ["book", id], queryFn: () => api.getBook(id) });
  const book = query.data?.book;
  const isOwner = query.data?.isOwner || (user && book && book.seller?.id === user.id);

  const save = useMutation({
    mutationFn: () => api.toggleWishlist(id),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["book", id] });
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
      dispatch(pushToast({ title: result.saved ? "Saved to your wishlist" : "Removed from wishlist" }));
    },
    onError: (error) => dispatch(pushToast({ title: "Could not update wishlist", body: error.message, tone: "error" }))
  });

  const offer = useMutation({
    mutationFn: () => api.makeOffer({ bookId: id, amount: Number(offerAmount), message: offerNote }),
    onSuccess: () => {
      setOfferOpen(false);
      setOfferAmount("");
      setOfferNote("");
      queryClient.invalidateQueries({ queryKey: ["book", id] });
      dispatch(pushToast({ title: "Offer sent", body: "The seller can accept, counter or decline it from the chat." }));
    },
    onError: (error) => dispatch(pushToast({ title: "Offer not sent", body: error.message, tone: "error" }))
  });

  const openThread = () => {
    if (!isAuthed) return navigate(`/login?next=/books/${id}`);
    dispatch(openChat({ bookId: id }));
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      dispatch(pushToast({ title: "Link copied" }));
    } catch {
      dispatch(pushToast({ title: "Copy failed", body: "Long press the address bar to copy the link.", tone: "error" }));
    }
  };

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
      <div className="kx-shell pt-8">
        <div className="grid gap-10 lg:grid-cols-[320px_minmax(0,1fr)]">
          <div className="kx-skeleton mx-auto aspect-[3/4] w-full max-w-[240px] rounded-cover" />
          <div className="space-y-3">
            <div className="kx-skeleton h-8 w-2/3" />
            <div className="kx-skeleton h-4 w-1/3" />
            <div className="kx-skeleton h-24 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (query.isError || !book) {
    return (
      <div className="kx-shell py-20 text-center">
        <h1 className="font-display text-[26px]">This listing is not available</h1>
        <p className="mt-2 text-[13px] text-ink-500">It may have been removed by the seller.</p>
        <Link to="/books" className="kx-btn-primary mt-6">
          Back to browse
        </Link>
      </div>
    );
  }

  const meter = book.conditionMeter || {};

  return (
    <div className="kx-shell pt-6 sm:pt-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-16">
        <div className="relative flex items-start justify-center gap-4 lg:justify-start">
          <div className="hidden flex-col items-center gap-3 pt-6 lg:flex">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="flex h-9 w-9 items-center justify-center rounded-full text-ink-400 transition hover:bg-ink-50 hover:text-ink-900"
              aria-label="Back to top"
            >
              <ArrowUp size={15} strokeWidth={1.7} />
            </button>
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-ink-200 text-ink-300">
              <ArrowDown size={15} strokeWidth={1.7} />
            </span>
          </div>

          <BookCover book={book} size="lg" className="aspect-[3/4] w-[68%] max-w-[300px] shadow-cover lg:w-full" />
        </div>

        <div className="min-w-0 lg:pt-4">
          <p className="kx-eyebrow">
            {book.categoryLabel || "Academic"}
            {book.language && book.language !== "English" ? ` · ${book.language}` : ""}
            {book.subjectCode ? ` · ${book.subjectCode}` : ""}
          </p>
          <h1 className="mt-3 font-display text-[30px] leading-[1.1] tracking-[-0.01em] text-ink-900 sm:text-[42px]">
            {book.title}
          </h1>
          <p className="mt-3 text-[13.5px] font-medium text-ink-700">{book.author}</p>
          <p className="mt-3 max-w-xl text-[12.5px] italic leading-relaxed text-ink-500">
            {book.description
              ? book.description.split(". ")[0]
              : "A copy from your own campus, ready to be picked up between classes."}
          </p>

          <div className="mt-5 flex flex-wrap items-baseline gap-2.5">
            {book.isFree ? (
              <span className="font-display text-[26px] leading-none text-sage-600 sm:text-[32px]">Free</span>
            ) : (
              <>
                <span className="font-display text-[26px] leading-none text-ink-900 sm:text-[32px]">{inr(book.price)}</span>
                <span className="text-[12px] text-ink-300 line-through">{inr(book.mrp)}</span>
                <span className="kx-tag">{book.discountPercent}% off</span>
              </>
            )}
            <span className={`kx-badge ${CONDITION_STYLES[book.condition] || "bg-sand text-ink-600"}`}>{book.condition}</span>
          </div>
          {book.isFree && book.freeNote ? (
            <p className="mt-2 text-[11.5px] text-sage-600">{book.freeNote}</p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-2">
            {isOwner ? (
              <Link to="/profile" className="kx-btn-primary">
                Manage this listing
                <ArrowUpRight size={14} strokeWidth={1.9} />
              </Link>
            ) : (
              <>
                <button type="button" onClick={openThread} className="kx-btn-primary">
                  Message seller
                  <ArrowUpRight size={14} strokeWidth={1.9} />
                </button>
                {!book.isFree ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (!isAuthed) return navigate(`/login?next=/books/${id}`);
                      setOfferAmount(String(Math.max(1, Math.round(book.price * 0.85))));
                      setOfferOpen(true);
                    }}
                    className="kx-btn-ghost"
                  >
                    Make an offer
                  </button>
                ) : null}
              </>
            )}
            <button
              type="button"
              onClick={() => (isAuthed ? save.mutate() : navigate(`/login?next=/books/${id}`))}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-ink-200 text-ink-500 transition hover:border-ink-400 hover:text-ink-900"
              aria-label="Save to wishlist"
              aria-pressed={book.isWishlisted}
            >
              <Heart size={15} fill={book.isWishlisted ? "currentColor" : "none"} className={book.isWishlisted ? "text-coral-500" : ""} />
            </button>
            <button
              type="button"
              onClick={share}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-ink-200 text-ink-500 transition hover:border-ink-400 hover:text-ink-900"
              aria-label="Copy link"
            >
              <Share2 size={15} />
            </button>
          </div>

          {query.data?.myOffer && !isOwner ? (
            <p className="mt-3 text-[11.5px] text-ink-500">
              Your offer of <span className="font-semibold text-ink-800">{inr(query.data.myOffer.amount)}</span> is{" "}
              {query.data.myOffer.status}
              {query.data.myOffer.counterAmount
                ? ` · seller countered at ${inr(query.data.myOffer.counterAmount)}`
                : ""}
              .
            </p>
          ) : null}

          <div className="mt-8 grid gap-x-12 gap-y-1 border-t border-ink-100 pt-6 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-[17px] text-ink-900">Description</h2>
              <p className="mt-2 whitespace-pre-line text-[12.5px] leading-relaxed text-ink-600">
                {book.description || "The seller has not added a description yet. Message them for photos and details."}
              </p>
              {book.highlights?.length ? (
                <ul className="mt-3 space-y-1.5">
                  {book.highlights.map((highlight) => (
                    <li key={highlight} className="flex items-start gap-2 text-[11.5px] text-ink-500">
                      <Check size={12} className="mt-0.5 shrink-0 text-sage-500" /> {highlight}
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="mt-6 rounded-card border border-ink-100 bg-white p-4">
                <p className="kx-eyebrow">Condition meter</p>
                <div className="mt-2 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((step) => (
                    <span
                      key={step}
                      className={`h-1.5 flex-1 rounded-full ${step <= (meter.score || 3) ? "bg-ink-900" : "bg-ink-100"}`}
                    />
                  ))}
                  <span className="ml-2 shrink-0 text-[11px] font-medium text-ink-700">{meter.label || book.condition}</span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-400">Pen marks</dt>
                    <dd className="text-ink-700">{levelLabel(meter.penMarks)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-400">Highlighter</dt>
                    <dd className="text-ink-700">{levelLabel(meter.highlighterMarks)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-400">Torn pages</dt>
                    <dd className="text-ink-700">{meter.tornPages ? "Yes" : "No"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-400">Edition</dt>
                    <dd className="text-ink-700">{book.edition || "Not stated"}</dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="mt-8 lg:mt-0">
              <h2 className="font-display text-[17px] text-ink-900">Details</h2>
              <div className="mt-2">
                <Fact label="Subject" value={[book.subject, book.subjectCode].filter(Boolean).join(" · ")} />
                {isAcademic(book) ? (
                  <Fact label="Course" value={[book.stream, book.branch].filter(Boolean).join(" · ")} />
                ) : null}
                {isAcademic(book) ? (
                  <Fact label="Semester" value={book.semester ? `Semester ${book.semester}` : ""} />
                ) : (
                  <Fact label="Genre" value={book.genre || book.categoryLabel} />
                )}
                <Fact label="University" value={book.university} />
                <Fact label="Publisher" value={book.publisher} />
                <Fact label="Language" value={book.language} />
                <Fact label="Format" value={book.edition ? `Paperback · ${book.edition}` : "Paperback"} />
                <Fact label="Pickup point" value={book.pickupPoint || book.pickupSpot || "Agree in chat"} />
                <Fact label="Listed" value={timeAgo(book.createdAt)} />
              </div>

              <div className="mt-5 rounded-card border border-ink-100 bg-white p-4">
                <div className="flex items-start gap-3">
                  <Avatar name={book.seller?.name} color={book.seller?.avatarColor} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[13px] font-medium text-ink-900">{book.seller?.name}</p>
                      {book.seller?.verified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sage-50 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-sage-600">
                          <BadgeCheck size={10} />
                          {book.seller.verificationLevel === "student_id" ? "ID verified" : "Campus verified"}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-ink-500">
                      {book.seller?.branch}
                      {book.seller?.semester ? ` · Semester ${book.seller.semester}` : ""} · {book.college?.shortName}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {isAuthed && book.seller?.phone ? (
                        phoneVisible ? (
                          <button type="button" onClick={copyPhone} className="kx-btn-ghost kx-btn-sm">
                            <Phone size={12} /> {book.seller.phone}
                            {copied ? <Check size={11} className="text-sage-500" /> : <Copy size={11} />}
                          </button>
                        ) : (
                          <button type="button" onClick={() => setPhoneVisible(true)} className="kx-btn-ghost kx-btn-sm">
                            <Phone size={12} /> Show number
                          </button>
                        )
                      ) : null}
                      {book.pickupPoint ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-ink-500">
                          <MapPin size={11} /> {book.pickupPoint}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>

              <p className="mt-3 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-ink-400">
                <ShieldCheck size={12} className="mt-0.5 shrink-0 text-sage-500" /> Meet inside campus. Pay only after
                you see the book.
              </p>
              {!isOwner ? (
                <button
                  type="button"
                  onClick={() => (isAuthed ? setReportOpen(true) : navigate(`/login?next=/books/${id}`))}
                  className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-medium text-ink-400 transition hover:text-coral-600"
                >
                  <Flag size={11} /> Report this listing
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {query.data?.offers?.length ? (
        <section className="mt-14">
          <h2 className="font-display text-[20px] text-ink-900">Offers on this book</h2>
          <ul className="mt-4 divide-y divide-ink-100 rounded-card border border-ink-100 bg-white">
            {query.data.offers.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium text-ink-900">
                    {entry.buyer?.name} offered {inr(entry.amount)}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-ink-400">
                    {entry.message || "No message"} · {entry.status}
                    {entry.counterAmount ? ` · countered at ${inr(entry.counterAmount)}` : ""}
                  </p>
                </div>
                {isOwner && ["pending", "countered"].includes(entry.status) ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="kx-btn-primary kx-btn-sm"
                      onClick={async () => {
                        await api.respondOffer(entry.id, { action: "accept" });
                        queryClient.invalidateQueries({ queryKey: ["book", id] });
                        dispatch(pushToast({ title: "Offer accepted", body: "The book is now reserved for them." }));
                      }}
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      className="kx-btn-ghost kx-btn-sm"
                      onClick={async () => {
                        await api.respondOffer(entry.id, { action: "decline" });
                        queryClient.invalidateQueries({ queryKey: ["book", id] });
                      }}
                    >
                      Decline
                    </button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {query.data?.related?.length ? (
        <section className="mt-14">
          <h2 className="font-display text-[24px] text-ink-900">More from your campus</h2>
          <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 sm:gap-x-5">
            {query.data.related.map((item) => (
              <BookCard key={item.id} book={item} />
            ))}
          </div>
        </section>
      ) : null}

      <Modal
        open={offerOpen}
        onClose={() => setOfferOpen(false)}
        title="Make an offer"
        description={`Listed at ${inr(book.price)}. The seller can accept, counter or decline.`}
        size="sm"
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            offer.mutate();
          }}
        >
          <div>
            <label className="kx-label" htmlFor="offer-amount">
              Your offer (₹)
            </label>
            <input
              id="offer-amount"
              type="number"
              min="1"
              max={Math.max(1, book.price - 1)}
              className="kx-input"
              value={offerAmount}
              onChange={(event) => setOfferAmount(event.target.value)}
              required
            />
          </div>
          <div>
            <label className="kx-label" htmlFor="offer-note">
              Message (optional)
            </label>
            <textarea
              id="offer-note"
              rows={3}
              className="kx-input"
              placeholder="I can pick it up from the canteen tomorrow."
              value={offerNote}
              onChange={(event) => setOfferNote(event.target.value)}
            />
          </div>
          <button type="submit" className="kx-btn-primary w-full" disabled={offer.isPending}>
            <MessageCircle size={14} /> {offer.isPending ? "Sending" : "Send offer"}
          </button>
        </form>
      </Modal>

      <ReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        target={book ? { ...book, targetType: "book" } : null}
      />
    </div>
  );
}
