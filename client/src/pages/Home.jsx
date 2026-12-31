import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";
import SearchBar from "../components/SearchBar.jsx";
import BookCard from "../components/BookCard.jsx";
import BookCover from "../components/BookCover.jsx";
import NoteCard from "../components/NoteCard.jsx";
import BundleCard from "../components/BundleCard.jsx";
import Avatar from "../components/Avatar.jsx";
import { api } from "../api/index.js";
import { inr } from "../lib/format.js";
import { CATEGORIES } from "../lib/constants.js";
import { selectUser } from "../app/authSlice.js";

const quickChips = ["Data Structures", "DBMS", "Comics", "Novels", "Sem 3"];

function SectionHead({ label, title, caption, to, linkLabel = "See all" }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        {label ? <p className="kx-eyebrow">{label}</p> : null}
        <h2 className={`font-display text-[21px] leading-tight text-ink-900 sm:text-[28px] ${label ? "mt-1" : ""}`}>
          {title}
        </h2>
        {caption ? <p className="mt-1 hidden text-[12.5px] text-ink-500 sm:block">{caption}</p> : null}
      </div>
      {to ? (
        <Link to={to} className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-ink-500 transition hover:text-coral-600">
          {linkLabel}
          <ArrowRight size={12} strokeWidth={1.8} />
        </Link>
      ) : null}
    </div>
  );
}

function Showcase({ books }) {
  const items = books.slice(0, 3);
  if (!items.length) return null;
  return (
    <div className="mt-8 flex items-end justify-center gap-4 sm:mt-12 sm:gap-8">
      {items.map((book, index) => {
        const tilt = index === 0 ? "-rotate-3" : index === 1 ? "rotate-0 sm:-translate-y-4" : "rotate-3";
        const width = index === 1 ? "w-[38%] max-w-[240px]" : "w-[28%] max-w-[190px]";
        return (
          <Link key={book.id} to={`/books/${book.id}`} className={`group block ${width} ${tilt} transition duration-300 hover:-translate-y-2`}>
            <BookCover book={book} className="aspect-[3/4] w-full shadow-cover" />
            <p className="mt-3 line-clamp-2 font-display text-[12.5px] leading-snug text-ink-900 sm:text-[14px]">
              {book.title}
            </p>
            <p className="mt-0.5 truncate text-[10.5px] text-ink-400">{book.author}</p>
          </Link>
        );
      })}
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const user = useSelector(selectUser);
  const [search, setSearch] = useState("");

  const stats = useQuery({ queryKey: ["stats"], queryFn: api.stats });
  const facets = useQuery({ queryKey: ["facets"], queryFn: api.bookFacets });
  const popular = useQuery({
    queryKey: ["books", "home", "popular"],
    queryFn: () => api.listBooks({ sort: "popular", limit: 8, page: 1 })
  });
  const fresh = useQuery({
    queryKey: ["books", "home", "fresh"],
    queryFn: () => api.listBooks({ limit: 8, sort: "newest", page: 1 })
  });
  const notes = useQuery({
    queryKey: ["notes", "home"],
    queryFn: () => api.listNotes({ limit: 3, sort: "popular", page: 1 })
  });
  const bundles = useQuery({ queryKey: ["bundles", "home"], queryFn: () => api.listBundles({}) });

  const popularItems = popular.data?.items || [];
  const freshItems = fresh.data?.items || [];

  const firstName = user?.name?.split(" ")[0];
  const categoryCounts = new Map((facets.data?.categories || []).map((entry) => [entry.value, entry.count]));

  return (
    <div className="kx-shell pt-4 sm:pt-8">
      <div className="mx-auto max-w-[380px] lg:hidden">
        <SearchBar
          value={search}
          onChange={setSearch}
          onSubmit={(value) => navigate(value.trim() ? `/books?q=${encodeURIComponent(value.trim())}` : "/books")}
          placeholder="Search book name, author, edition ..."
        />
      </div>

      <section className="mt-6 sm:mt-10">
        <div className="max-w-2xl">
          <p className="kx-eyebrow">Campus marketplace · Vivekanand College, Surat</p>
          <h1 className="mt-3 font-display text-[34px] leading-[1.06] tracking-[-0.02em] text-ink-900 sm:text-[52px] lg:text-[62px]">
            {firstName ? (
              <>
                Happy reading,
                <br />
                <span className="italic">{firstName}</span>
              </>
            ) : (
              <>
                Keep the story
                <br />
                <span className="italic">going..</span>
              </>
            )}
          </h1>
          <p className="mt-4 max-w-md text-[13px] leading-relaxed text-ink-500 sm:text-[14px]">
            Textbooks for your semester, comics and novels for the walk home, all from students on your own campus.
            Free PDF notes and previous year papers sit in the same place.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <Link to="/books" className="kx-btn-primary">
              Start browsing
              <ArrowUpRight size={15} strokeWidth={1.9} />
            </Link>
            <Link to="/sell" className="kx-btn-ghost">
              Sell a book
            </Link>
          </div>
          <div className="mt-5 flex flex-wrap gap-1.5">
            {quickChips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => navigate(`/books?q=${encodeURIComponent(chip)}`)}
                className="kx-chip"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        <Showcase books={popularItems.length ? popularItems : freshItems} />
      </section>

      <section className="mt-12 sm:mt-16">
        <SectionHead
          label="Browse"
          title="What are you looking for?"
          caption="Every category has real listings from your campus."
          to="/books"
        />
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORIES.map((category) => (
            <Link
              key={category.value}
              to={`/books?category=${category.value}`}
              className="rounded-card border border-ink-100 bg-white px-4 py-3.5 transition hover:-translate-y-0.5 hover:border-ink-300 hover:shadow-card"
            >
              <span className="block font-display text-[15px] leading-tight text-ink-900">{category.label}</span>
              <span className="mt-1 block text-[10.5px] text-ink-400">
                {categoryCounts.has(category.value) ? `${categoryCounts.get(category.value)} books` : category.caption}
              </span>
            </Link>
          ))}
          <Link
            to="/notes"
            className="rounded-card border border-ink-100 bg-sand/60 px-4 py-3.5 transition hover:-translate-y-0.5 hover:border-ink-300"
          >
            <span className="block font-display text-[15px] leading-tight text-ink-900">Notes and PYQ</span>
            <span className="mt-1 block text-[10.5px] text-ink-400">Free PDFs from your batch</span>
          </Link>
        </div>
      </section>

      <section className="mt-12">
        <SectionHead label="Popular now" title="Most opened this week" to="/books?sort=popular" />
        <div className="kx-hide-scrollbar kx-snap-x mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 sm:gap-x-5">
          {popularItems.slice(0, 8).map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </section>

      <div className="mt-12 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section>
          <SectionHead label="Fresh on campus" title="Newest listings" to="/books?sort=newest" />
          <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5">
            {freshItems.slice(0, 6).map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </section>

        <aside className="space-y-5">
          {stats.data ? (
            <section className="rounded-panel bg-ink-900 p-5 text-paper">
              <p className="text-[10px] font-semibold uppercase tracking-label text-coral-300">On campus</p>
              <p className="mt-2 font-display text-[26px] leading-none">{stats.data.booksAvailable} books</p>
              <p className="mt-1.5 text-[11.5px] text-paper/60">
                {stats.data.students} students · {stats.data.notesCount} free PDFs · {stats.data.colleges} colleges
              </p>
              <p className="mt-3 text-[11px] text-paper/50">
                Students have saved {inr(stats.data.savingsTotal)} against printed prices.
              </p>
            </section>
          ) : null}
        </aside>
      </div>

      <section className="mt-12">
        <SectionHead label="Notes and PYQs" title="Free PDFs from your batch" to="/notes" linkLabel="Open the hub" />
        <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3 sm:gap-4">
          {(notes.data?.items || []).map((note) => (
            <NoteCard key={note.id} note={note} />
          ))}
        </div>
      </section>

      {(bundles.data?.items || []).length ? (
        <section className="mt-12">
          <SectionHead label="Bundles" title="Bundle deals" caption="The whole semester set in one pickup." to="/bundles" />
          <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3 sm:gap-4">
            {(bundles.data?.items || []).slice(0, 3).map((bundle) => (
              <BundleCard key={bundle.id} bundle={bundle} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-12 overflow-hidden rounded-panel bg-ink-900 px-5 py-8 text-paper sm:px-10 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-md">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-label text-coral-300">
              <Sparkles size={12} /> Free listing, zero commission
            </span>
            <h2 className="mt-2 font-display text-[24px] leading-tight text-paper sm:text-[32px]">
              Sitting on books you will never open again?
            </h2>
            <p className="mt-2 text-[12px] leading-relaxed text-paper/60 sm:text-[12.5px]">
              List them in a minute. A first year student saves money, you recover what you spent, and the book stays
              out of the raddiwala's sack.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/sell" className="kx-btn bg-coral-500 text-white hover:bg-coral-600">
              Sell a book
              <ArrowUpRight size={15} strokeWidth={1.9} />
            </Link>
            <Link to="/notes" className="kx-btn border border-white/20 text-paper hover:bg-white/10">
              Upload notes
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
