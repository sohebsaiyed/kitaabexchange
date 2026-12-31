import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { BookOpen, ChevronDown, FileText, SlidersHorizontal, X } from "lucide-react";
import BookCard from "../components/BookCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Modal from "../components/Modal.jsx";
import SearchBar from "../components/SearchBar.jsx";
import SemesterPills from "../components/SemesterPills.jsx";
import { api } from "../api/index.js";
import { BRANCHES, CATEGORIES, CONDITIONS, GENRES, LANGUAGES, STREAMS, STREAM_BRANCHES } from "../lib/constants.js";

const sortOptions = [
  { value: "newest", label: "Newest first" },
  { value: "price_low", label: "Price: low to high" },
  { value: "price_high", label: "Price: high to low" },
  { value: "savings", label: "Biggest discount" },
  { value: "popular", label: "Most viewed" }
];

const PAGE_SIZE = 24;

export default function Browse() {
  const [params, setParams] = useSearchParams();
  const [filterSheet, setFilterSheet] = useState(false);
  const [search, setSearch] = useState(params.get("q") || "");

  const filters = {
    q: params.get("q") || "",
    category: params.get("category") || "all",
    genre: params.get("genre") || "all",
    stream: params.get("stream") || "all",
    branch: params.get("branch") || "all",
    semester: params.get("semester") || "all",
    language: params.get("language") || "all",
    condition: params.get("condition") || "all",
    college: params.get("college") || "all",
    subject: params.get("subject") || "all",
    free: params.get("free") || "",
    sort: params.get("sort") || "newest"
  };

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([key, value]) => {
      if (!value || value === "all") next.delete(key);
      else next.set(key, value);
    });
    setParams(next, { replace: true });
  };

  const setCategory = (category) => {
    const next = new URLSearchParams(params);
    ["category", "genre", "stream", "branch", "semester", "subject", "page"].forEach((key) => next.delete(key));
    if (category !== "all") next.set("category", category);
    setParams(next, { replace: true });
  };

  const booksQuery = useInfiniteQuery({
    queryKey: ["books", filters],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api.listBooks({
        search: filters.q,
        category: filters.category,
        genre: filters.genre,
        stream: filters.stream,
        branch: filters.branch,
        semester: filters.semester,
        language: filters.language,
        condition: filters.condition,
        college: filters.college,
        subject: filters.subject,
        free: filters.free || undefined,
        sort: filters.sort,
        page: pageParam,
        limit: PAGE_SIZE
      }),
    getNextPageParam: (lastPage) => (lastPage?.hasMore ? (lastPage.page || 1) + 1 : undefined)
  });

  const facets = useQuery({ queryKey: ["facets"], queryFn: api.bookFacets });

  const books = useMemo(
    () => (booksQuery.data?.pages || []).flatMap((page) => page.items || []),
    [booksQuery.data]
  );

  const total = booksQuery.data?.pages?.[0]?.total ?? 0;
  const isAcademic = filters.category === "academic";
  const showAcademicFilters = filters.category === "all" || isAcademic;
  const branchOptions = filters.stream === "all" ? BRANCHES : STREAM_BRANCHES[filters.stream] || BRANCHES;

  const activeCount = useMemo(
    () =>
      ["category", "genre", "stream", "branch", "semester", "language", "condition", "college", "subject", "free"].filter(
        (key) => filters[key] !== "all" && filters[key] !== ""
      ).length + (filters.q ? 1 : 0),
    [filters]
  );

  const categoryCounts = useMemo(() => {
    const map = new Map();
    (facets.data?.categories || []).forEach((entry) => map.set(entry.value, entry.count));
    return map;
  }, [facets.data]);

  const filterBody = (
    <div className="space-y-6">
      <div>
        <p className="kx-eyebrow">Language</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => update({ language: "all" })}
            className={`kx-chip ${filters.language === "all" ? "kx-chip-active" : ""}`}
          >
            All languages
          </button>
          {LANGUAGES.map((language) => (
            <button
              key={language}
              type="button"
              onClick={() => update({ language })}
              className={`kx-chip ${filters.language === language ? "kx-chip-active" : ""}`}
            >
              {language}
            </button>
          ))}
        </div>
      </div>

      {filters.category === "all" || filters.category === "academic" ? (
        <>
          <div>
            <p className="kx-eyebrow">Stream / department</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => update({ stream: "all", branch: "all" })}
                className={`kx-chip ${filters.stream === "all" ? "kx-chip-active" : ""}`}
              >
                Any stream
              </button>
              {STREAMS.map((stream) => (
                <button
                  key={stream}
                  type="button"
                  onClick={() => update({ stream, branch: "all" })}
                  className={`kx-chip ${filters.stream === stream ? "kx-chip-active" : ""}`}
                >
                  {stream}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="kx-eyebrow">Branch</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => update({ branch: "all" })}
                className={`kx-chip ${filters.branch === "all" ? "kx-chip-active" : ""}`}
              >
                Any branch
              </button>
              {branchOptions.map((branch) => (
                <button
                  key={branch}
                  type="button"
                  onClick={() => update({ branch })}
                  className={`kx-chip ${filters.branch === branch ? "kx-chip-active" : ""}`}
                >
                  {branch}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="kx-eyebrow">Semester</p>
            <SemesterPills value={filters.semester} onChange={(value) => update({ semester: value })} wrap className="mt-3" />
          </div>
        </>
      ) : (
        <div>
          <p className="kx-eyebrow">Genre</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => update({ genre: "all" })}
              className={`kx-chip ${filters.genre === "all" ? "kx-chip-active" : ""}`}
            >
              Any genre
            </button>
            {GENRES.map((genre) => (
              <button
                key={genre}
                type="button"
                onClick={() => update({ genre })}
                className={`kx-chip ${filters.genre === genre ? "kx-chip-active" : ""}`}
              >
                {genre}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="kx-eyebrow">Condition</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => update({ condition: "all" })}
            className={`kx-chip ${filters.condition === "all" ? "kx-chip-active" : ""}`}
          >
            Any condition
          </button>
          {CONDITIONS.map((condition) => (
            <button
              key={condition}
              type="button"
              onClick={() => update({ condition })}
              className={`kx-chip ${filters.condition === condition ? "kx-chip-active" : ""}`}
            >
              {condition}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="kx-eyebrow">Price</p>
        <button
          type="button"
          onClick={() => update({ free: filters.free ? "" : "true" })}
          className={`kx-chip mt-3 ${filters.free ? "kx-chip-active" : ""}`}
        >
          Free / donate only
        </button>
      </div>
    </div>
  );

  return (
    <div className="kx-shell pt-4">
      <header>
        <p className="kx-eyebrow">Marketplace</p>
        <h1 className="kx-page-title mt-1.5">Books on campus</h1>
        <p className="mt-1.5 text-[12.5px] text-ink-500">
          {booksQuery.isLoading
            ? "Loading listings"
            : total
            ? `Showing ${books.length} of ${total} listing${total === 1 ? "" : "s"}`
            : "No listings matched"}
          {filters.category !== "all" ? ` · ${CATEGORIES.find((entry) => entry.value === filters.category)?.label || filters.category}` : ""}
          {filters.stream !== "all" ? ` · ${filters.stream}` : ""}
          {filters.branch !== "all" ? ` · ${filters.branch}` : ""}
          {filters.semester !== "all" ? ` · Semester ${filters.semester}` : ""}
          {filters.language !== "all" ? ` · ${filters.language}` : ""}
        </p>
      </header>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <button
          type="button"
          onClick={() => setCategory("all")}
          className={`rounded-card border px-3.5 py-3 text-left transition ${
            filters.category === "all" ? "border-ink-900 bg-ink-900 text-paper" : "border-ink-100 bg-white hover:border-ink-300"
          }`}
        >
          <span className="block font-display text-[14px]">All books</span>
          <span className={`mt-0.5 block text-[10.5px] ${filters.category === "all" ? "text-paper/60" : "text-ink-400"}`}>
            {facets.data?.totalBooks ? `${facets.data.totalBooks} listings` : "Everything"}
          </span>
        </button>
        {CATEGORIES.map((category) => {
          const active = filters.category === category.value;
          return (
            <button
              key={category.value}
              type="button"
              onClick={() => setCategory(category.value)}
              className={`rounded-card border px-3.5 py-3 text-left transition ${
                active ? "border-ink-900 bg-ink-900 text-paper" : "border-ink-100 bg-white hover:border-ink-300"
              }`}
            >
              <span className="block font-display text-[14px] leading-tight">{category.label}</span>
              <span className={`mt-0.5 block text-[10.5px] ${active ? "text-paper/60" : "text-ink-400"}`}>
                {categoryCounts.has(category.value) ? `${categoryCounts.get(category.value)} books` : category.caption}
              </span>
            </button>
          );
        })}
        <Link
          to="/notes"
          className="rounded-card border border-ink-100 bg-sand/60 px-3.5 py-3 text-left transition hover:border-ink-300"
        >
          <span className="flex items-center gap-1.5 font-display text-[14px] leading-tight">
            <FileText size={13} strokeWidth={1.8} /> Notes and PYQ
          </span>
          <span className="mt-0.5 block text-[10.5px] text-ink-400">Free PDFs from your batch</span>
        </Link>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3 border-b border-ink-100 pb-4">
        <div className="min-w-0 flex-1 sm:w-64 sm:flex-none">
          <SearchBar
            value={search}
            onChange={setSearch}
            onSubmit={(value) => update({ q: value })}
            placeholder="Title, author or subject code"
          />
        </div>
        <select
          className="kx-input hidden w-48 sm:block"
          value={filters.sort}
          onChange={(event) => update({ sort: event.target.value })}
          aria-label="Sort listings"
        >
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <button type="button" className="kx-btn-ghost kx-btn-sm ml-auto lg:hidden" onClick={() => setFilterSheet(true)}>
          <SlidersHorizontal size={14} />
          Filters{activeCount ? ` (${activeCount})` : ""}
        </button>
      </div>

      {filters.q ? (
        <div className="mt-3 flex items-center gap-2">
          <span className="kx-badge bg-ink-900 text-paper">Search: {filters.q}</span>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              update({ q: "" });
            }}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-500 hover:text-ink-900"
          >
            <X size={11} /> clear
          </button>
        </div>
      ) : null}

      <div className="mt-7 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[212px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-24">{filterBody}</div>
        </aside>

        <div className="min-w-0">
          <div className="mb-5 sm:hidden">
            <select
              className="kx-input"
              value={filters.sort}
              onChange={(event) => update({ sort: event.target.value })}
              aria-label="Sort listings"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {booksQuery.isLoading ? (
            <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-9">
              {Array.from({ length: 9 }).map((_, index) => (
                <div key={index} className="flex gap-3 rounded-2xl bg-white p-2.5 shadow-soft sm:block sm:bg-transparent sm:p-0 sm:shadow-none">
                  <div className="kx-skeleton aspect-[3/4] w-[64px] shrink-0 rounded-cover sm:w-full" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="kx-skeleton h-2.5 w-2/3" />
                    <div className="kx-skeleton h-3 w-4/5" />
                    <div className="kx-skeleton h-2.5 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : books.length ? (
            <>
              <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-9">
                {books.map((book) => (
                  <BookCard key={book.id} book={book} />
                ))}
              </div>

              <div className="mt-10 flex flex-col items-center gap-3 border-t border-ink-100 pt-6">
                <p className="text-[11.5px] text-ink-400">
                  Showing {books.length} of {total} listings
                </p>
                {booksQuery.hasNextPage ? (
                  <button
                    type="button"
                    onClick={() => booksQuery.fetchNextPage()}
                    disabled={booksQuery.isFetchingNextPage}
                    className="kx-btn-ghost"
                  >
                    <ChevronDown size={14} />
                    {booksQuery.isFetchingNextPage ? "Loading" : `Load ${Math.min(PAGE_SIZE, total - books.length)} more`}
                  </button>
                ) : (
                  <p className="text-[11px] text-ink-300">That is every listing for these filters.</p>
                )}
              </div>
            </>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="No books matched these filters"
              description="Try clearing the stream, branch, language or semester filter, or search a different subject. New listings appear every week."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    className="kx-btn-ghost"
                    onClick={() => {
                      setSearch("");
                      setParams(new URLSearchParams());
                    }}
                  >
                    Clear filters
                  </button>
                  <Link to="/sell" className="kx-btn-primary">
                    Sell a book
                  </Link>
                </div>
              }
            />
          )}
        </div>
      </div>

      <Modal open={filterSheet} onClose={() => setFilterSheet(false)} title="Filters" size="md">
        {filterBody}
        <button type="button" className="kx-btn-primary mt-5 w-full" onClick={() => setFilterSheet(false)}>
          Show {total} results
        </button>
      </Modal>
    </div>
  );
}
