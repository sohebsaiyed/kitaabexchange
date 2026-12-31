import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Upload, FileUp, X } from "lucide-react";
import NoteCard from "../components/NoteCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Modal from "../components/Modal.jsx";
import Field from "../components/Field.jsx";
import ReportDialog from "../components/ReportDialog.jsx";
import SearchBar from "../components/SearchBar.jsx";
import SemesterPills from "../components/SemesterPills.jsx";
import { api, isDemo } from "../api/index.js";
import { BRANCHES, NOTE_TYPES, SEMESTERS } from "../lib/constants.js";
import { fileSize } from "../lib/format.js";
import { pushToast } from "../app/uiSlice.js";
import { selectIsAuthed, selectUser } from "../app/authSlice.js";

export default function Notes() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const isAuthed = useSelector(selectIsAuthed);
  const user = useSelector(selectUser);

  const [search, setSearch] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState(null);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({
    title: "",
    subject: "",
    semester: user?.semester || 3,
    branch: user?.branch || "BCA",
    type: "notes",
    examYear: "",
    description: ""
  });
  const [errors, setErrors] = useState({});

  const type = params.get("type") || "all";
  const semester = params.get("semester") || "all";
  const subject = params.get("subject") || "all";

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([key, value]) => {
      if (!value || value === "all") next.delete(key);
      else next.set(key, value);
    });
    setParams(next, { replace: true });
  };

  const notesQuery = useQuery({
    queryKey: ["notes", { type, semester, subject, search }],
    queryFn: () => api.listNotes({ type, semester, subject, search, limit: 30, sort: "newest" })
  });

  const upload = useMutation({
    mutationFn: (formData) => api.uploadNote(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      dispatch(pushToast({ title: "Notes published", body: "Every student on campus can download them now." }));
      setUploadOpen(false);
      setFile(null);
      setForm((current) => ({ ...current, title: "", subject: "", description: "", examYear: "" }));
    },
    onError: (error) => {
      if (error.details) setErrors(error.details);
      dispatch(pushToast({ title: "Upload failed", body: error.message, tone: "error" }));
    }
  });

  const items = notesQuery.data?.items || [];
  const totalDownloads = useMemo(() => items.reduce((sum, note) => sum + note.downloads, 0), [items]);

  const submitUpload = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.title.trim() || form.title.trim().length < 4) nextErrors.title = "Give the notes a clear title";
    if (!form.subject.trim()) nextErrors.subject = "Subject is required";
    if (!file) nextErrors.file = "Attach a PDF file";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const data = new FormData();
    data.append("title", form.title);
    data.append("subject", form.subject);
    data.append("semester", String(form.semester));
    data.append("branch", form.branch);
    data.append("type", form.type);
    data.append("description", form.description);
    if (form.examYear) data.append("examYear", String(form.examYear));
    data.append("file", file);
    upload.mutate(data);
  };

  return (
    <div className="kx-shell pt-4">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kx-eyebrow">Study hub</p>
          <h1 className="kx-page-title mt-1.5">Notes and PYQ papers</h1>
          <p className="mt-1.5 text-[12.5px] text-ink-500">
            {notesQuery.isLoading
              ? "Loading the hub"
              : `${notesQuery.data?.total || 0} free PDFs · ${totalDownloads} downloads on this page`}
          </p>
        </div>
        <button
          type="button"
          className="kx-btn-primary"
          onClick={() => {
            if (!isAuthed) return navigate("/login?next=/notes");
            setUploadOpen(true);
          }}
        >
          <Upload size={14} /> Upload notes
        </button>
      </header>

      <div className="kx-mpanel mt-4 flex flex-wrap items-center gap-3 lg:mt-6 lg:border-y lg:border-ink-100 lg:py-4">
        <div className="kx-hide-scrollbar flex gap-1.5 overflow-x-auto">
          {[{ value: "all", label: "Everything" }, ...NOTE_TYPES].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => update({ type: option.value })}
              className={`kx-chip ${type === option.value ? "kx-chip-active" : ""}`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div className="ml-auto flex w-full items-center gap-3 sm:w-auto">
          <SearchBar value={search} onChange={setSearch} placeholder="Search notes" className="w-full sm:w-52" />
          <select
            className="kx-input w-40"
            value={subject}
            onChange={(event) => update({ subject: event.target.value })}
            aria-label="Filter by subject"
          >
            <option value="all">All subjects</option>
            {(notesQuery.data?.subjects || []).map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
        </div>
      </div>

      <SemesterPills value={semester} onChange={(value) => update({ semester: value })} className="mt-4" />

      <div className="mt-7">
        {notesQuery.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="rounded-card border border-ink-100 bg-white p-5">
                <div className="kx-skeleton h-10 w-10 rounded-full" />
                <div className="mt-4 space-y-2">
                  <div className="kx-skeleton h-3.5 w-3/4" />
                  <div className="kx-skeleton h-2.5 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((note) => (
              <NoteCard key={note.id} note={note} onReport={(target) => setReportTarget(target)} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={FileText}
            title="No notes for this filter yet"
            description="Be the first to upload for this subject. Your batch will thank you before the exam."
            action={
              <button type="button" className="kx-btn-primary" onClick={() => setUploadOpen(true)}>
                <FileUp size={14} /> Upload a PDF
              </button>
            }
          />
        )}
      </div>

      <div className="mt-4 rounded-panel bg-sand/60 px-5 py-4 lg:mt-10 lg:rounded-card lg:px-6 lg:py-5">
        <p className="font-display text-[16px] text-ink-900">Sharing rules</p>
        <p className="mt-1.5 max-w-2xl text-[11.5px] leading-relaxed text-ink-500">
          Upload only your own notes or papers you are allowed to share. Never upload a publisher's paid book as a PDF.
          Reported files go to the admin queue and are removed if they break these rules.
        </p>
      </div>

      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload study notes"
        description="PDF only, up to 15 MB. Free for every student."
        size="lg"
      >
        <form className="space-y-4" onSubmit={submitUpload}>
          <Field label="Title" error={errors.title} htmlFor="note-title">
            <input
              id="note-title"
              className="kx-input"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="DBMS Unit 3 normalization notes"
            />
          </Field>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
            <Field label="Subject" error={errors.subject} htmlFor="note-subject">
              <input
                id="note-subject"
                className="kx-input"
                value={form.subject}
                onChange={(event) => setForm({ ...form, subject: event.target.value })}
                placeholder="DBMS"
              />
            </Field>
            <Field label="Type" htmlFor="note-type">
              <select
                id="note-type"
                className="kx-input"
                value={form.type}
                onChange={(event) => setForm({ ...form, type: event.target.value })}
              >
                {NOTE_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Semester" htmlFor="note-semester">
              <select
                id="note-semester"
                className="kx-input"
                value={form.semester}
                onChange={(event) => setForm({ ...form, semester: event.target.value })}
              >
                {SEMESTERS.map((entry) => (
                  <option key={entry} value={entry}>
                    Semester {entry}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Course" htmlFor="note-branch">
              <select
                id="note-branch"
                className="kx-input"
                value={form.branch}
                onChange={(event) => setForm({ ...form, branch: event.target.value })}
              >
                {BRANCHES.map((entry) => (
                  <option key={entry} value={entry}>
                    {entry}
                  </option>
                ))}
              </select>
            </Field>
            {form.type === "pyq" ? (
              <Field label="Exam year" htmlFor="note-year">
                <input
                  id="note-year"
                  type="number"
                  className="kx-input"
                  value={form.examYear}
                  onChange={(event) => setForm({ ...form, examYear: event.target.value })}
                  placeholder="2024"
                />
              </Field>
            ) : null}
          </div>
          <Field label="Short description" htmlFor="note-description">
            <textarea
              id="note-description"
              className="kx-input min-h-[80px] resize-y"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="What does this cover, and which units are most useful?"
            />
          </Field>

          <Field label="PDF file" error={errors.file}>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-ink-300 bg-shell px-4 py-3 text-[12.5px] hover:border-ink-400">
              <span className="inline-flex items-center gap-2 text-ink-600">
                <FileUp size={15} />
                {file ? file.name : "Choose a PDF file"}
              </span>
              <span className="text-[10.5px] text-ink-400">{file ? fileSize(file.size) : "max 15 MB"}</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(event) => {
                  setFile(event.target.files?.[0] || null);
                  setErrors((current) => ({ ...current, file: undefined }));
                }}
              />
            </label>
          </Field>

          {isDemo ? (
            <p className="rounded-xl bg-sand px-3 py-2 text-[10.5px] leading-relaxed text-ink-600">
              Demo build: your PDF stays in this browser only. The real server stores uploads on disk.
            </p>
          ) : null}

          <div className="flex justify-end gap-2">
            <button type="button" className="kx-btn-ghost" onClick={() => setUploadOpen(false)}>
              <X size={13} /> Cancel
            </button>
            <button type="submit" className="kx-btn-primary" disabled={upload.isPending}>
              {upload.isPending ? "Publishing" : "Publish notes"}
            </button>
          </div>
        </form>
      </Modal>

      <ReportDialog
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        target={reportTarget ? { ...reportTarget, targetType: "note" } : null}
      />
    </div>
  );
}
