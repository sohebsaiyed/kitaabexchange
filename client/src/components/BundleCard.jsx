import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import BookCover from "./BookCover.jsx";
import Avatar from "./Avatar.jsx";
import { inr } from "../lib/format.js";
import { openChat } from "../app/uiSlice.js";
import { selectIsAuthed } from "../app/authSlice.js";

export default function BundleCard({ bundle }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isAuthed = useSelector(selectIsAuthed);

  const startChat = () => {
    if (!isAuthed) {
      navigate("/login?next=/bundles");
      return;
    }
    dispatch(openChat({ bookId: bundle.books[0]?.id }));
  };

  return (
    <article className="flex flex-col rounded-card border border-ink-100 bg-white p-5 transition hover:shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex -space-x-3">
          {bundle.books.slice(0, 3).map((book) => (
            <BookCover key={book.id} book={book} size="sm" className="h-20 w-14 shadow-soft ring-2 ring-white" />
          ))}
        </div>
        <span className="kx-badge bg-coral-50 text-coral-700">{bundle.discountPercent}% off MRP</span>
      </div>

      <h3 className="mt-4 font-display text-[17px] leading-snug text-ink-900">{bundle.title}</h3>
      {bundle.description ? <p className="mt-1 line-clamp-2 text-[12px] text-ink-500">{bundle.description}</p> : null}

      <ul className="mt-3 divide-y divide-ink-50 border-y border-ink-100">
        {bundle.books.map((book) => (
          <li key={book.id} className="flex items-center justify-between gap-2 py-2 text-[11.5px]">
            <span className="line-clamp-1 text-ink-600">{book.title}</span>
            <span className="shrink-0 font-medium text-ink-400">{inr(book.price)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex items-end justify-between">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-[20px] text-ink-900">{inr(bundle.price)}</span>
            <span className="text-[11px] text-ink-300 line-through">{inr(bundle.listTotal)}</span>
          </div>
          <p className="kx-tag">You save {inr(bundle.bundleSavings)} against buying separately</p>
        </div>
        <button
          type="button"
          onClick={startChat}
          className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 px-3 py-1.5 text-[11px] font-medium text-ink-700 transition hover:border-ink-900 hover:text-ink-900"
        >
          <MessageCircle size={12} strokeWidth={1.8} />
          Ask seller
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2 text-[10.5px] text-ink-400">
        <Avatar name={bundle.seller?.name} color={bundle.seller?.avatarColor} size="xs" />
        <span className="font-medium text-ink-600">{bundle.seller?.name}</span>
        <span className="text-ink-200">/</span>
        <span>{bundle.college?.shortName}</span>
      </div>
    </article>
  );
}
