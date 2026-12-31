import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Check, Info } from "lucide-react";
import BookCover from "../components/BookCover.jsx";
import Field from "../components/Field.jsx";
import { api } from "../api/index.js";
import {
  CATEGORIES,
  CONDITIONS,
  COVER_KEYS,
  COVER_TONES,
  GENRES,
  LANGUAGES,
  MARK_LEVELS,
  PICKUP_POINTS,
  SEMESTERS,
  STREAMS,
  STREAM_BRANCHES
} from "../lib/constants.js";
import { inr, percent } from "../lib/format.js";
import { pushToast } from "../app/uiSlice.js";
import { selectUser } from "../app/authSlice.js";

const emptyForm = {
  category: "academic",
  title: "",
  author: "",
  subject: "",
  genre: "Fiction",
  semester: 3,
  stream: "BCA",
  branch: "Computer Science",
  subjectCode: "",
  university: "VNSGU",
  language: "English",
  condition: "Good",
  penMarks: "none",
  highlighterMarks: "none",
  tornPages: false,
  isFree: false,
  freeNote: "",
  pickupPoint: "Central Library",
  edition: "",
  publisher: "",
  mrp: "",
  price: "",
  description: "",
  pickupSpot: "Vivekanand College library",
  coverColor: "indigo",
  highlights: ""
};

export default function Sell() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const user = useSelector(selectUser);
  const [form, setForm] = useState({
    ...emptyForm,
    stream: STREAMS.includes(user?.stream) ? user.stream : "BCA",
    semester: user?.semester || 3
  });
  const [errors, setErrors] = useState({});

  const setBool = (key) => (event) => {
    const value = event.target.checked;
    setForm((current) => ({ ...current, [key]: value }));
  };

  const setStream = (event) => {
    const stream = event.target.value;
    const branches = STREAM_BRANCHES[stream] || ["General / Common"];
    setForm((current) => ({ ...current, stream, branch: branches[0] }));
  };

  const set = (key) => (event) => {
    const value = event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const discount = useMemo(() => {
    const mrp = Number(form.mrp || 0);
    const price = Number(form.price || 0);
    if (!mrp || !price || price >= mrp) return 0;
    return percent(mrp, price);
  }, [form.mrp, form.price]);

  const isGeneral = form.category !== "academic";

  const preview = {
    title: form.title || "Your book title",
    author: form.author || "Author name",
    semester: Number(form.semester) || 1,
    category: form.category,
    genre: form.genre,
    coverColor: form.coverColor
  };

  const create = useMutation({
    mutationFn: (payload) => api.createBook(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      dispatch(pushToast({ title: "Listing is live", body: "Students can see your book right away." }));
      navigate(`/books/${data.book.id}`);
    },
    onError: (error) => {
      if (error.details) setErrors(error.details);
      dispatch(pushToast({ title: "Could not publish", body: error.message, tone: "error" }));
    }
  });

  const submit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = "Book title is required";
    if (!form.author.trim()) nextErrors.author = "Author is required";
    if (!isGeneral && !form.subject.trim()) nextErrors.subject = "Subject helps students find it";
    if (isGeneral && !form.genre) nextErrors.genre = "Pick a genre";
    if (!form.mrp) nextErrors.mrp = "Enter the printed price";
    if (!form.isFree) {
      if (!form.price) nextErrors.price = "Enter your selling price";
      if (Number(form.price) >= Number(form.mrp) && form.mrp) {
        nextErrors.price = "Selling price must be lower than MRP";
      }
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    create.mutate({
      ...form,
      category: form.category,
      genre: isGeneral ? form.genre : null,
      subject: isGeneral ? form.genre : form.subject,
      semester: isGeneral ? 1 : Number(form.semester),
      stream: isGeneral ? "Common / First Year" : form.stream,
      branch: isGeneral ? "General / Common" : form.branch,
      subjectCode: isGeneral ? "" : form.subjectCode,
      university: form.university,
      language: form.language,
      penMarks: form.penMarks,
      highlighterMarks: form.highlighterMarks,
      tornPages: form.tornPages,
      isFree: form.isFree,
      freeNote: form.isFree ? form.freeNote : "",
      pickupPoint: form.pickupPoint,
      mrp: Number(form.mrp),
      price: form.isFree ? 0 : Number(form.price),
      highlights: form.highlights
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 6)
    });
  };

  const savings = Math.max(0, Number(form.mrp || 0) - Number(form.price || 0));

  return (
    <div className="kx-shell pt-4">
      <header>
        <p className="kx-eyebrow">Sell</p>
        <h1 className="kx-page-title mt-1.5">List a book</h1>
        <p className="mt-1.5 max-w-lg text-[12.5px] leading-relaxed text-ink-500">
          Under a minute. You keep the full amount, we charge no commission. Academic textbooks and general books both
          go here.
        </p>
      </header>

      <div className="mt-7 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <form className="rounded-panel bg-white p-6 shadow-card" onSubmit={submit} noValidate>
          <div>
            <p className="kx-label">Which shelf does it belong to?</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {CATEGORIES.map((entry) => (
                <button
                  key={entry.value}
                  type="button"
                  onClick={() => setForm((current) => ({ ...current, category: entry.value }))}
                  aria-pressed={form.category === entry.value}
                  className={`rounded-2xl border px-4 py-3 text-left transition ${
                    form.category === entry.value
                      ? "border-ink-900 bg-ink-900 text-paper"
                      : "border-ink-200 text-ink-700 hover:border-ink-400"
                  }`}
                >
                  <span className="block text-[12.5px] font-medium">{entry.label}</span>
                  <span
                    className={`mt-0.5 block text-[10.5px] ${
                      form.category === entry.value ? "text-paper/60" : "text-ink-400"
                    }`}
                  >
                    {entry.value === "academic" ? "Semester and course filters" : "Genre filters"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
            <Field label="Book title" error={errors.title} className="sm:col-span-2" htmlFor="title">
              <input
                id="title"
                className="kx-input"
                value={form.title}
                onChange={set("title")}
                placeholder={isGeneral ? "The Palace of Illusions" : "Database System Concepts"}
              />
            </Field>

            <Field label="Author" error={errors.author} htmlFor="author">
              <input
                id="author"
                className="kx-input"
                value={form.author}
                onChange={set("author")}
                placeholder={isGeneral ? "Chitra Banerjee Divakaruni" : "Silberschatz, Korth"}
              />
            </Field>

            {isGeneral ? (
              <Field label="Genre" error={errors.genre} htmlFor="genre">
                <select id="genre" className="kx-input" value={form.genre} onChange={set("genre")}>
                  {GENRES.map((genre) => (
                    <option key={genre} value={genre}>
                      {genre}
                    </option>
                  ))}
                </select>
              </Field>
            ) : (
              <Field label="Subject" error={errors.subject} htmlFor="subject">
                <input
                  id="subject"
                  className="kx-input"
                  value={form.subject}
                  onChange={set("subject")}
                  placeholder="DBMS"
                />
              </Field>
            )}

            {!isGeneral ? (
              <>
                <Field label="Semester" htmlFor="semester">
                  <select id="semester" className="kx-input" value={form.semester} onChange={set("semester")}>
                    {SEMESTERS.map((semester) => (
                      <option key={semester} value={semester}>
                        Semester {semester}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Stream / department" htmlFor="stream">
                  <select id="stream" className="kx-input" value={form.stream} onChange={setStream}>
                    {STREAMS.map((stream) => (
                      <option key={stream} value={stream}>
                        {stream}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Branch" htmlFor="branch">
                  <select id="branch" className="kx-input" value={form.branch} onChange={set("branch")}>
                    {(STREAM_BRANCHES[form.stream] || ["General / Common"]).map((branch) => (
                      <option key={branch} value={branch}>
                        {branch}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Subject code" htmlFor="subjectCode" hint="From your syllabus">
                  <input
                    id="subjectCode"
                    className="kx-input"
                    value={form.subjectCode}
                    onChange={set("subjectCode")}
                    placeholder="CA-401"
                  />
                </Field>

                <Field label="University" htmlFor="university">
                  <select id="university" className="kx-input" value={form.university} onChange={set("university")}>
                    {["VNSGU", "GTU", "Other"].map((university) => (
                      <option key={university} value={university}>
                        {university}
                      </option>
                    ))}
                  </select>
                </Field>
              </>
            ) : null}

            <Field label="Condition" htmlFor="condition">
              <select id="condition" className="kx-input" value={form.condition} onChange={set("condition")}>
                {CONDITIONS.map((condition) => (
                  <option key={condition} value={condition}>
                    {condition}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Language" htmlFor="language">
              <select id="language" className="kx-input" value={form.language} onChange={set("language")}>
                {LANGUAGES.map((language) => (
                  <option key={language} value={language}>
                    {language}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Pen or pencil marks" htmlFor="penMarks">
              <select id="penMarks" className="kx-input" value={form.penMarks} onChange={set("penMarks")}>
                {MARK_LEVELS.map((level) => (
                  <option key={level.value} value={level.value}>
                    {level.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Highlighter marks" htmlFor="highlighterMarks">
              <select
                id="highlighterMarks"
                className="kx-input"
                value={form.highlighterMarks}
                onChange={set("highlighterMarks")}
              >
                {MARK_LEVELS.map((level) => (
                  <option key={level.value} value={level.value}>
                    {level.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Torn pages" htmlFor="tornPages">
              <select
                id="tornPages"
                className="kx-input"
                value={form.tornPages ? "yes" : "no"}
                onChange={(event) =>
                  setForm((current) => ({ ...current, tornPages: event.target.value === "yes" }))
                }
              >
                <option value="no">No torn pages</option>
                <option value="yes">Some pages torn</option>
              </select>
            </Field>

            <Field label="Edition" htmlFor="edition" hint="Optional">
              <input id="edition" className="kx-input" value={form.edition} onChange={set("edition")} placeholder="6th edition" />
            </Field>

            <Field label="Publisher" htmlFor="publisher" hint="Optional">
              <input
                id="publisher"
                className="kx-input"
                value={form.publisher}
                onChange={set("publisher")}
                placeholder={isGeneral ? "Penguin" : "McGraw Hill"}
              />
            </Field>

            <Field label="Giving it away?" htmlFor="isFree" className="sm:col-span-2" hint="Free or donate listings skip the price.">
              <label className="flex items-center gap-2.5 rounded-xl border border-ink-200 px-3 py-2.5">
                <input
                  id="isFree"
                  type="checkbox"
                  className="h-4 w-4 accent-coral-500"
                  checked={form.isFree}
                  onChange={setBool("isFree")}
                />
                <span className="text-[12.5px] text-ink-700">
                  List it as free / donate instead of selling it
                </span>
              </label>
            </Field>

            {form.isFree ? (
              <Field label="Note for the taker" htmlFor="freeNote" className="sm:col-span-2" hint="Optional">
                <input
                  id="freeNote"
                  className="kx-input"
                  value={form.freeNote}
                  onChange={set("freeNote")}
                  placeholder="Free for a first year student, collect it from the canteen."
                />
              </Field>
            ) : null}

            <Field label="Original MRP (₹)" error={errors.mrp} htmlFor="mrp">
              <input
                id="mrp"
                type="number"
                min="1"
                className="kx-input"
                value={form.mrp}
                onChange={set("mrp")}
                placeholder="895"
              />
            </Field>

            {form.isFree ? null : (
            <Field label="Your price (₹)" error={errors.price} htmlFor="price">
              <input
                id="price"
                type="number"
                min="1"
                className="kx-input"
                value={form.price}
                onChange={set("price")}
                placeholder="380"
              />
            </Field>
            )}

            <Field label="Campus pickup point" htmlFor="pickupPoint" className="sm:col-span-2" hint="Where should the buyer meet you?">
              <select id="pickupPoint" className="kx-input" value={form.pickupPoint} onChange={set("pickupPoint")}>
                {PICKUP_POINTS.map((point) => (
                  <option key={point} value={point}>
                    {point}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="Description"
              htmlFor="description"
              className="sm:col-span-2"
              hint="Mention markings, torn pages, missing inserts. Honest listings sell faster."
            >
              <textarea
                id="description"
                className="kx-input min-h-[96px] resize-y"
                value={form.description}
                onChange={set("description")}
                maxLength={1200}
                placeholder="Used for one semester, no torn pages, cover slightly worn."
              />
            </Field>

            <Field
              label="Highlights"
              htmlFor="highlights"
              className="sm:col-span-2"
              hint="Comma separated, up to six, for example: No torn pages, Index intact"
            >
              <input
                id="highlights"
                className="kx-input"
                value={form.highlights}
                onChange={set("highlights")}
                placeholder="No torn pages, Pencil marks in 2 pages"
              />
            </Field>

            <Field label="Cover colour" className="sm:col-span-2" hint="Used on the card until you upload real photos.">
              <div className="flex flex-wrap gap-2">
                {COVER_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setForm((current) => ({ ...current, coverColor: key }))}
                    aria-label={`Use ${key} cover`}
                    aria-pressed={form.coverColor === key}
                    className={`h-9 w-9 rounded-lg transition ${
                      form.coverColor === key ? "ring-2 ring-ink-900 ring-offset-2 ring-offset-white" : ""
                    }`}
                    style={{ backgroundColor: COVER_TONES[key].bg }}
                  />
                ))}
              </div>
            </Field>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-5">
            <p className="inline-flex items-center gap-1.5 text-[10.5px] text-ink-400">
              <Info size={12} /> Listings go live instantly. You can mark the book sold from your profile.
            </p>
            <button type="submit" className="kx-btn-primary" disabled={create.isPending}>
              {create.isPending ? "Publishing" : "Publish listing"}
            </button>
          </div>
        </form>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="kx-eyebrow">Live preview</p>
          <div className="mt-3 rounded-panel bg-white p-4 shadow-card">
            <div className="relative">
              <BookCover book={preview} className="aspect-[3/4] w-full shadow-cover" />
              {discount ? (
                <span className="kx-badge absolute bottom-2.5 left-2.5 bg-white/92 text-ink-800">{discount}% off</span>
              ) : null}
            </div>
            <p className="kx-eyebrow mt-4">
              {isGeneral ? form.genre : `Sem ${form.semester} · ${form.branch}`}
            </p>
            <p className="mt-1 line-clamp-2 font-display text-[15px] leading-snug text-ink-900">
              {form.title || "Your book title"}
            </p>
            <p className="text-[11.5px] text-ink-400">{form.author || "Author name"}</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-[15px] font-semibold text-ink-900">{inr(form.price || 0)}</span>
              <span className="text-[11px] text-ink-300 line-through">{inr(form.mrp || 0)}</span>
            </div>
            <p className="kx-tag">Buyer saves {inr(savings)}</p>
          </div>

          <div className="mt-4 rounded-card bg-sand/70 p-4">
            <p className="text-[12px] font-medium text-ink-800">Price it right</p>
            <ul className="mt-2 space-y-1.5 text-[10.5px] leading-relaxed text-ink-500">
              <li className="flex gap-1.5">
                <Check size={11} className="mt-0.5 shrink-0 text-sage-500" /> 50 to 70% below MRP sells within a week.
              </li>
              <li className="flex gap-1.5">
                <Check size={11} className="mt-0.5 shrink-0 text-sage-500" /> Like new copies can ask a little more.
              </li>
              <li className="flex gap-1.5">
                <Check size={11} className="mt-0.5 shrink-0 text-sage-500" /> Bundle two or three books for a faster
                pickup.
              </li>
            </ul>
          </div>

          {Number(form.price) >= Number(form.mrp) && form.mrp ? (
            <p className="mt-3 flex items-start gap-1.5 text-[10.5px] font-medium text-coral-600">
              <AlertCircle size={12} className="mt-0.5" /> Selling price should be lower than the printed price.
            </p>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
