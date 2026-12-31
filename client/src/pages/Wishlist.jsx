import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Bookmark } from "lucide-react";
import BookCard from "../components/BookCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { api } from "../api/index.js";

export default function Wishlist() {
  const query = useQuery({ queryKey: ["wishlist"], queryFn: api.wishlist });
  const items = query.data?.items || [];

  return (
    <div className="kx-shell pt-4">
      <header>
        <p className="kx-eyebrow">Saved</p>
        <h1 className="kx-page-title mt-1.5">Your wishlist</h1>
        <p className="mt-1.5 text-[12.5px] text-ink-500">
          {query.isLoading ? "Loading saved books" : `${items.length} book${items.length === 1 ? "" : "s"} saved`}
        </p>
      </header>

      <div className="mt-8">
        {query.isLoading ? (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index}>
                <div className="kx-skeleton aspect-[3/4] w-full rounded-cover" />
                <div className="kx-skeleton mt-3 h-3 w-4/5" />
                <div className="kx-skeleton mt-1.5 h-2.5 w-1/2" />
              </div>
            ))}
          </div>
        ) : items.length ? (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-4">
            {items.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Bookmark}
            title="Nothing saved yet"
            description="Tap the bookmark on any book to keep it here. You can compare prices before you message the seller."
            action={
              <Link to="/books" className="kx-btn-primary">
                Browse books
              </Link>
            }
          />
        )}
      </div>
    </div>
  );
}
