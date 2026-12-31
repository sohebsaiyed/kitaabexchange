import { useState } from "react";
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
import { compact, inr } from "../lib/format.js";
import { selectUser } from "../app/authSlice.js";

const quickChips = ["Data Structures", "DBMS", "Novels", "Self-help", "Sem 3"];

function PanelHead({ label, title, caption, to, linkLabel = "See all" }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        {label ? <p className="kx-eyebrow">{label}</p> : null}
        <h2 className={`font-display text-[18px] leading-tight text-ink-900 sm:text-[24px] lg:text-[27px] ${label ? "mt-1" : ""}`}>
          {title}
        </h2>
        {caption ? <p className="mt-1 hidden text-[12.5px] text-ink-500 sm:block">{caption}</p> : null}
      </div>
      {to ? (
        <Link
          to={to}
          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-ink-500 transition hover:text-ink-900"
        >
          {linkLabel}
          <ArrowRight size={12} strokeWidth={1.8} />
        </Link>
      ) : null}
    </div>
  );
}

function PopularItem({ book }) {
  return (
    <Link to={`/books/${book.id}`} className="group block w-[124px] shrink-0 kx-snap-start sm:w-[146px]">
      <BookCover
        book={book}
        className="aspect-[3/4] w-full shadow-cover transition duration-300 group-hover:-translate-y-1 group-hover:shadow-pop"
      />
      <p className="mt-2 line-clamp-2 font-display text-[12.5px] leading-snug text-ink-900">{book.title}</p>
      <p className="mt-0.5 truncate text-[10px] text-ink-400">{book.author}</p>
      <p className="mt-1 text-[11px] font-medium text-ink-700">
        {inr(book.price)}
        <span className="ml-1.5 font-normal text-ink-300 line-through">{inr(book.mrp)}</span>
      </p>
    </Link>
  );
}

function NumbersPanel({ stats }) {
  return (
    <div className="kx-mpanel lg:rounded-panel lg:border lg:border-ink-100 lg:bg-white/70 lg:p-5 lg:shadow-none">
      <p className="kx-eyebrow">Campus numbers</p>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 divide-ink-100 lg:mt-3 lg:block lg:divide-y">
        {[
          { label: "Books live", value: stats ? stats.booksAvailable : "—" },
          { label: "Free PDFs", value: stats ? stats.notesCount : "—" },
          { label: "Average saving", value: stats ? inr(stats.avgSavings) : "—" },
          { label: "Saved so far", value: stats ? compact(stats.savingsTotal) : "—" }
        ].map((row) => (
          <div key={row.label} className="flex items-baseline justify-between py-2 lg:py-2.5">
            <dt className="text-[11px] text-ink-500">{row.label}</dt>
            <dd className="font-display text-[16px] text-ink-900 lg:text-[17px]">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function SellersPanel({ sellers }) {
  if (!sellers.length) return null;
  return (
    <div className="kx-mpanel lg:rounded-panel lg:border lg:border-ink-100 lg:bg-white/70 lg:p-5 lg:shadow-none">
      <p className="kx-eyebrow">Selling right now</p>
      <ul className="mt-3 space-y-3.5">
        {sellers.map(({ seller, count, sample }) => (
          <li key={seller.id} className="flex items-start gap-3">
            <Avatar name={seller.name} color={seller.avatarColor} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium text-ink-900">{seller.name}</p>
              <p className="text-[10px] text-ink-400">
                {count} book{count === 1 ? "" : "s"} live · {seller.college || "Campus"}
              </p>
              <Link
                to={`/books/${sample.id}`}
                className="mt-0.5 block truncate font-display text-[12px] text-ink-700 hover:text-coral-600"
              >
                {sample.title}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const user = useSelector(selectUser);
  const [query, setQuery] = useState("");

  const stats = useQuery({ queryKey: ["stats"], queryFn: api.stats });
  const popular = useQuery({
    queryKey: ["books", "home", "popular"],
    queryFn: () => api.listBooks({ sort: "popular", limit: 7, page: 1 })
  });
  const fresh = useQuery({
    queryKey: ["books", "home", "fresh"],
    queryFn: () => api.listBooks({ limit: 6, sort: "newest", page: 1 })
  });
  const general = useQuery({
    queryKey: ["books", "home", "general"],
    queryFn: () => api.listBooks({ category: "general", limit: 6, sort: "newest", page: 1 })
  });
  const notes = useQuery({
    queryKey: ["notes", "home"],
    queryFn: () => api.listNotes({ limit: 3, sort: "popular", page: 1 })
  });
  const bundles = useQuery({ queryKey: ["bundles", "home"], queryFn: () => api.listBundles({}) });

  const s = stats.data;
  const featured = (popular.data?.items || [])[0];
  const generalItems = general.data?.items || [];

  const topSellers = (() => {
    const map = new Map();
    [...(fresh.data?.items || []), ...generalItems, ...(popular.data?.items || [])].forEach((book) => {
      if (!book.seller) return;
      const entry = map.get(book.seller.id) || { seller: book.seller, count: 0, sample: book };
      entry.count += 1;
      map.set(book.seller.id, entry);
    });
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 3);
  })();

  const firstName = user?.name?.split(" ")[0];

  return (
    <div className="kx-shell pt-3 sm:pt-5">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_318px] xl:gap-12">
        <div className="min-w-0">
          <div className="lg:hidden">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="kx-eyebrow">Vivekanand College · VNSGU</p>
                <h1 className="mt-1 font-display text-[23px] leading-tight text-ink-900">
                  Happy browsing, <span className="italic">{firstName || "reader"}</span>
                </h1>
              </div>
              <Link to="/sell" className="kx-btn-primary kx-btn-sm mt-0.5 shrink-0">
                Sell
              </Link>
            </div>
            <div className="mt-3">
              <SearchBar
                value={query}
                onChange={setQuery}
                onSubmit={(value) => navigate(value.trim() ? `/books?q=${encodeURIComponent(value.trim())}` : "/books")}
                placeholder="Search book name, author, edition ..."
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link
                to="/books?category=academic"
                className="rounded-2xl bg-white p-3.5 shadow-soft"
              >
                <span className="kx-eyebrow block">Semester</span>
                <span className="mt-1 block font-display text-[14px] text-ink-900">Academic</span>
              </Link>
              <Link to="/books?category=general" className="rounded-2xl bg-white p-3.5 shadow-soft">
                <span className="kx-eyebrow block">Genre</span>
                <span className="mt-1 block font-display text-[14px] text-ink-900">General</span>
              </Link>
            </div>
          </div>

          <div className="hidden lg:block">
            <p className="kx-eyebrow">Pilot campus · Vivekanand College, Surat</p>
            <h1 className="mt-4 font-display text-[48px] leading-[1.03] tracking-[-0.02em] text-ink-900">
              Happy browsing,
              <br />
              <span className="italic">{firstName || "reader"}</span>
            </h1>
            <p className="mt-4 max-w-md text-[13.5px] leading-relaxed text-ink-500">
              Textbooks for your semester and novels for the walk home, all from students on your own campus. Free PDF
              notes and previous year papers sit in the same place.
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
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <Link
                to="/books?category=academic"
                className="group flex items-center justify-between gap-4 rounded-card border border-ink-100 bg-white px-5 py-4 transition hover:border-ink-200 hover:shadow-card"
              >
                <span>
                  <span className="kx-eyebrow">Semester and branch</span>
                  <span className="mt-1 block font-display text-[17px] text-ink-900">Academic books</span>
                </span>
                <ArrowUpRight size={17} className="text-ink-300 transition group-hover:text-coral-500" />
              </Link>
              <Link
                to="/books?category=general"
                className="group flex items-center justify-between gap-4 rounded-card border border-ink-100 bg-white px-5 py-4 transition hover:border-ink-200 hover:shadow-card"
              >
                <span>
                  <span className="kx-eyebrow">Fiction, thriller, self-help</span>
                  <span className="mt-1 block font-display text-[17px] text-ink-900">General books</span>
                </span>
                <ArrowUpRight size={17} className="text-ink-300 transition group-hover:text-coral-500" />
              </Link>
            </div>
          </div>

          <section className="kx-mpanel mt-4 lg:mt-11">
            <PanelHead label="Popular now" title="Most opened this week" caption="What students on campus are opening the most." to="/books?sort=popular" />
            <div className="kx-hide-scrollbar kx-snap-x mt-4 flex gap-3.5 overflow-x-auto pb-1 lg:mt-5 lg:gap-4">
              {popular.isLoading
                ? Array.from({ length: 6 }).map((_, index) => (
                    <div key={index} className="w-[124px] shrink-0 sm:w-[146px]">
                      <div className="kx-skeleton aspect-[3/4] w-full rounded-cover" />
                      <div className="kx-skeleton mt-2.5 h-3 w-4/5" />
                      <div className="kx-skeleton mt-1.5 h-2.5 w-2/3" />
                    </div>
                  ))
                : (popular.data?.items || []).map((book) => <PopularItem key={book.id} book={book} />)}
            </div>
          </section>

          <div className="mt-4 lg:hidden">
            <NumbersPanel stats={s} />
          </div>

          <section className="kx-mpanel mt-4 lg:mt-11">
            <PanelHead label="Fresh on campus" title="Newest listings" caption="Newest listings from students around you." to="/books?sort=newest" />
            <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8">
              {fresh.isLoading
                ? Array.from({ length: 6 }).map((_, index) => (
                    <div key={index} className="flex gap-3 rounded-2xl bg-white p-2.5 shadow-soft sm:block sm:bg-transparent sm:p-0 sm:shadow-none">
                      <div className="kx-skeleton aspect-[3/4] w-[64px] shrink-0 rounded-cover sm:w-full" />
                      <div className="flex-1 space-y-2 py-1">
                        <div className="kx-skeleton h-2.5 w-2/3" />
                        <div className="kx-skeleton h-3 w-4/5" />
                        <div className="kx-skeleton h-2.5 w-1/2" />
                      </div>
                    </div>
                  ))
                : (fresh.data?.items || []).map((book) => <BookCard key={book.id} book={book} />)}
            </div>
          </section>

          {generalItems.length ? (
            <section className="kx-mpanel mt-4 lg:mt-12 lg:rounded-panel lg:bg-white lg:p-8">
              <PanelHead
                label="Beyond the syllabus"
                title="Novels, thrillers and more"
                caption="Novels, thrillers and self-help from the same campus sellers."
                to="/books?category=general"
              />
              <div className="kx-hide-scrollbar mt-4 flex gap-3.5 overflow-x-auto pb-1 lg:mt-5 lg:gap-4">
                {generalItems.slice(0, 6).map((book) => (
                  <PopularItem key={book.id} book={book} />
                ))}
              </div>
            </section>
          ) : null}

          <section className="kx-mpanel mt-4 lg:mt-12">
            <PanelHead label="Notes and PYQs" title="Free PDFs from your batch" to="/notes" linkLabel="Open the hub" />
            <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:mt-5 lg:gap-4 xl:grid-cols-3">
              {(notes.data?.items || []).map((note) => (
                <NoteCard key={note.id} note={note} />
              ))}
            </div>
          </section>

          <div className="mt-4 lg:hidden">
            <SellersPanel sellers={topSellers} />
          </div>

          {(bundles.data?.items || []).length ? (
            <section className="kx-mpanel mt-4 lg:mt-12">
              <PanelHead label="Bundles" title="Bundle deals" caption="The whole semester set in one pickup." to="/bundles" />
              <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:mt-5 lg:gap-4 xl:grid-cols-3">
                {(bundles.data?.items || []).slice(0, 3).map((bundle) => (
                  <BundleCard key={bundle.id} bundle={bundle} />
                ))}
              </div>
            </section>
          ) : null}

          <section className="mt-4 overflow-hidden rounded-panel bg-ink-900 px-5 py-7 text-paper sm:px-10 sm:py-9 lg:mt-12">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-md">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-label text-coral-300">
                  <Sparkles size={12} /> Free listing, zero commission
                </span>
                <h2 className="mt-2 font-display text-[21px] leading-tight text-paper sm:text-[30px]">
                  Sitting on books you will never open again?
                </h2>
                <p className="mt-2 text-[12px] leading-relaxed text-paper/60 sm:text-[12.5px]">
                  List them in a minute. A first year student saves money, you recover what you spent, and the book
                  stays out of the raddiwala's sack.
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

        <aside className="hidden min-w-0 space-y-5 lg:block">
          {featured ? (
            <div className="rounded-panel bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <span className="kx-eyebrow">Most viewed</span>
                <Link to="/books?sort=popular" className="text-[10.5px] font-medium text-ink-400 hover:text-ink-900">
                  See all
                </Link>
              </div>
              <Link to={`/books/${featured.id}`} className="mt-4 block">
                <BookCover book={featured} className="aspect-[4/5] w-full shadow-cover" />
              </Link>
              <p className="mt-4 text-[10.5px] text-ink-400">
                {featured.category === "general"
                  ? featured.genre || "General"
                  : `Semester ${featured.semester} · ${featured.branch}`}
              </p>
              <h3 className="mt-1 font-display text-[21px] leading-tight text-ink-900">
                <Link to={`/books/${featured.id}`}>{featured.title}</Link>
              </h3>
              <p className="mt-1 text-[11.5px] text-ink-400">{featured.author}</p>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-display text-[22px] text-ink-900">{inr(featured.price)}</span>
                <span className="text-[11px] text-ink-300 line-through">{inr(featured.mrp)}</span>
                <span className="kx-tag ml-auto">{featured.discountPercent}% off</span>
              </div>
              <p className="mt-2 line-clamp-3 text-[11.5px] leading-relaxed text-ink-500">{featured.description}</p>
              <Link to={`/books/${featured.id}`} className="kx-btn-primary mt-4 w-full">
                View this book
                <ArrowUpRight size={14} strokeWidth={1.9} />
              </Link>
            </div>
          ) : null}
          <NumbersPanel stats={s} />
          <SellersPanel sellers={topSellers} />
        </aside>
      </div>
    </div>
  );
}
