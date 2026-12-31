import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDispatch } from "react-redux";
import { Bell, Bookmark, Plus } from "lucide-react";
import BookCard from "../components/BookCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { api } from "../api/index.js";
import { inr, timeAgo } from "../lib/format.js";
import { LANGUAGES, SEMESTERS, STREAMS } from "../lib/constants.js";
import { pushToast } from "../app/uiSlice.js";

const TABS = [
  { value: "saved", label: "Saved books" },
  { value: "wanted", label: "Books I want" }
];

export default function Wishlist() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("saved");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    author: "",
    subject: "",
    semester: "",
    stream: "",
    language: "English",
    maxPrice: "",
    note: ""
  });

  const saved = useQuery({ queryKey: ["wishlist"], queryFn: api.wishlist });
  const requests = useQuery({ queryKey: ["requests", "mine"], queryFn: () => api.listRequests({ mine: "true" }) });
  const campusRequests = useQuery({ queryKey: ["requests", "open"], queryFn: () => api.listRequests({ status: "open" }) });
  const notifications = useQuery({ queryKey: ["notifications"], queryFn: api.notifications });

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const create = useMutation({
    mutationFn: () =>
      api.createRequest({
        title: form.title,
        author: form.author,
        subject: form.subject,
        stream: form.stream,
        semester: form.semester || undefined,
        language: form.language,
        maxPrice: form.maxPrice ? Number(form.maxPrice) : 0,
        note: form.note
      }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["requests"] });
      setFormOpen(false);
      setForm({ title: "", author: "", subject: "", semester: "", stream: "", language: "English", maxPrice: "", note: "" });
      dispatch(
        pushToast({
          title: "Request saved",
          body: result.matches?.length
            ? `${result.matches.length} copy already on campus. Check the matches below.`
            : "We will alert you the moment someone lists it."
        })
      );
    },
    onError: (error) => dispatch(pushToast({ title: "Could not save the request", body: error.message, tone: "error" }))
  });

  const close = useMutation({
    mutationFn: (id) => api.closeRequest(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["requests"] })
  });

  const items = saved.data?.items || [];
  const myRequests = requests.data?.items || [];
  const others = (campusRequests.data?.items || []).filter((entry) => entry.status === "open");
  const alerts = (notifications.data?.items || []).filter((entry) => entry.type === "wish-match").slice(0, 3);

  return (
    <div className="kx-shell pt-4">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kx-eyebrow">Saved and wanted</p>
          <h1 className="kx-page-title mt-1.5">Your shelf</h1>
          <p className="mt-1.5 text-[12.5px] text-ink-500">
            {saved.isLoading
              ? "Loading saved books"
              : `${items.length} book${items.length === 1 ? "" : "s"} saved · ${myRequests.filter((entry) => entry.status === "open").length} request${
                  myRequests.length === 1 ? "" : "s"
                } open`}
          </p>
        </div>
        <button type="button" className="kx-btn-primary" onClick={() => setFormOpen((value) => !value)}>
          <Plus size={14} /> Ask for a book
        </button>
      </header>

      <div className="mt-5 flex gap-1.5">
        {TABS.map((entry) => (
          <button
            key={entry.value}
            type="button"
            onClick={() => setTab(entry.value)}
            className={`kx-chip ${tab === entry.value ? "kx-chip-active" : ""}`}
          >
            {entry.label}
          </button>
        ))}
      </div>

      {formOpen ? (
        <form
          className="mt-5 rounded-panel bg-white p-5 shadow-card"
          onSubmit={(event) => {
            event.preventDefault();
            create.mutate();
          }}
        >
          <p className="font-display text-[17px] text-ink-900">Which book are you looking for?</p>
          <p className="mt-1 text-[11.5px] text-ink-500">
            We match it against every listing on campus now, and alert you when a new one appears.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="kx-label">Book title</span>
              <input className="kx-input" value={form.title} onChange={set("title")} required placeholder="Artificial Intelligence: A Modern Approach" />
            </label>
            <label className="block">
              <span className="kx-label">Author (optional)</span>
              <input className="kx-input" value={form.author} onChange={set("author")} placeholder="Russell and Norvig" />
            </label>
            <label className="block">
              <span className="kx-label">Subject</span>
              <input className="kx-input" value={form.subject} onChange={set("subject")} placeholder="Artificial Intelligence" />
            </label>
            <label className="block">
              <span className="kx-label">Stream</span>
              <select className="kx-input" value={form.stream} onChange={set("stream")}>
                <option value="">Any stream</option>
                {STREAMS.map((stream) => (
                  <option key={stream} value={stream}>
                    {stream}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="kx-label">Semester</span>
              <select className="kx-input" value={form.semester} onChange={set("semester")}>
                <option value="">Any semester</option>
                {SEMESTERS.map((semester) => (
                  <option key={semester} value={semester}>
                    Semester {semester}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="kx-label">Language</span>
              <select className="kx-input" value={form.language} onChange={set("language")}>
                {LANGUAGES.map((language) => (
                  <option key={language} value={language}>
                    {language}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="kx-label">Maximum price (₹)</span>
              <input type="number" min="0" className="kx-input" value={form.maxPrice} onChange={set("maxPrice")} placeholder="400" />
            </label>
            <label className="block sm:col-span-2">
              <span className="kx-label">Note for sellers (optional)</span>
              <input className="kx-input" value={form.note} onChange={set("note")} placeholder="Need it before the internal exam." />
            </label>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="submit" className="kx-btn-primary" disabled={create.isPending}>
              {create.isPending ? "Saving" : "Save request"}
            </button>
            <button type="button" className="kx-btn-ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {tab === "saved" ? (
        <div className="mt-8">
          {saved.isLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index}>
                  <div className="kx-skeleton aspect-[3/4] w-full rounded-cover" />
                  <div className="kx-skeleton mt-3 h-3 w-4/5" />
                  <div className="kx-skeleton mt-1.5 h-2.5 w-1/2" />
                </div>
              ))}
            </div>
          ) : items.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-4">
              {items.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Bookmark}
              title="Nothing saved yet"
              description="Tap the heart on any book to keep it here. You can compare prices before you message the seller."
              action={
                <Link to="/books" className="kx-btn-primary">
                  Browse books
                </Link>
              }
            />
          )}
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            <h2 className="font-display text-[19px] text-ink-900">Your requests</h2>
            {myRequests.length ? (
              <ul className="mt-3 divide-y divide-ink-100 rounded-card border border-ink-100 bg-white">
                {myRequests.map((entry) => (
                  <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-ink-900">{entry.title}</p>
                      <p className="mt-0.5 text-[11px] text-ink-400">
                        {[entry.stream, entry.semester ? `Sem ${entry.semester}` : null, entry.language]
                          .filter(Boolean)
                          .join(" · ")}
                        {entry.maxPrice ? ` · up to ${inr(entry.maxPrice)}` : ""}
                        {` · ${entry.status}`}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-ink-400">
                        {entry.matchCount ? `${entry.matchCount} match${entry.matchCount === 1 ? "" : "es"} on campus` : "No match yet, we will alert you"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Link to={`/books?q=${encodeURIComponent(entry.title.split(":")[0])}`} className="kx-btn-ghost kx-btn-sm">
                        See matches
                      </Link>
                      {entry.status === "open" ? (
                        <button type="button" className="kx-btn-ghost kx-btn-sm" onClick={() => close.mutate(entry.id)}>
                          Close
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Plus}
                title="No requests yet"
                description="Ask for the book you need. We check every new listing against it and alert you the same minute it appears."
                action={
                  <button type="button" className="kx-btn-primary" onClick={() => setFormOpen(true)}>
                    Ask for a book
                  </button>
                }
              />
            )}

            <h2 className="mt-8 font-display text-[19px] text-ink-900">Wanted on campus</h2>
            <p className="mt-1 text-[11.5px] text-ink-500">Students looking for a copy. If you have it, list it and they get an alert.</p>
            <ul className="mt-3 divide-y divide-ink-100 rounded-card border border-ink-100 bg-white">
              {others.slice(0, 8).map((entry) => (
                <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] text-ink-900">{entry.title}</p>
                    <p className="mt-0.5 text-[10.5px] text-ink-400">
                      {entry.requester?.name}
                      {entry.stream ? ` · ${entry.stream}` : ""}
                      {entry.semester ? ` · Sem ${entry.semester}` : ""} · {timeAgo(entry.createdAt)}
                    </p>
                  </div>
                  <Link to="/sell" className="kx-btn-ghost kx-btn-sm">
                    I have this
                  </Link>
                </li>
              ))}
              {others.length ? null : (
                <li className="px-4 py-6 text-center text-[11.5px] text-ink-400">No open requests right now.</li>
              )}
            </ul>
          </div>

          <aside>
            <div className="rounded-panel border border-ink-100 bg-white p-5">
              <div className="flex items-center gap-2">
                <Bell size={14} className="text-ink-300" />
                <p className="kx-eyebrow">Alerts</p>
              </div>
              {alerts.length ? (
                <ul className="mt-3 space-y-3">
                  {alerts.map((alert) => (
                    <li key={alert.id}>
                      <Link to={alert.bookId ? `/books/${alert.bookId}` : "/books"} className="block text-[11.5px] leading-relaxed text-ink-600 hover:text-ink-900">
                        <span className="font-medium text-ink-900">{alert.title}</span>
                        <br />
                        {alert.body}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-[11.5px] leading-relaxed text-ink-500">
                  When someone lists a book you asked for, the alert lands here and in the bell in the header.
                </p>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
