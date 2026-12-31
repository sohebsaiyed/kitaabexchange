import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="kx-shell flex flex-col items-center justify-center py-28 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-coral-500 font-display text-[18px] text-white">
        K
      </span>
      <h1 className="mt-6 font-display text-[30px] text-ink-900">This page is not on the shelf</h1>
      <p className="mt-2 max-w-sm text-[12.5px] leading-relaxed text-ink-500">
        The link may be old or the listing was removed. The marketplace is still open.
      </p>
      <div className="mt-7 flex gap-2">
        <Link to="/" className="kx-btn-primary">
          Go home
        </Link>
        <Link to="/books" className="kx-btn-ghost">
          Browse books
        </Link>
      </div>
    </div>
  );
}
