import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileText, Download, Flag } from "lucide-react";
import Avatar from "./Avatar.jsx";
import { api } from "../api/index.js";
import { fileSize, timeAgo } from "../lib/format.js";
import { NOTE_TYPES } from "../lib/constants.js";
import { pushToast } from "../app/uiSlice.js";
import { selectIsAuthed } from "../app/authSlice.js";

const typeTones = {
  notes: "bg-sand text-ink-600",
  pyq: "bg-coral-50 text-coral-700",
  lab: "bg-[#E7EEF3] text-[#2E5069]",
  syllabus: "bg-sage-50 text-sage-600"
};

export default function NoteCard({ note, onReport }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isAuthed = useSelector(selectIsAuthed);
  const typeLabel = NOTE_TYPES.find((t) => t.value === note.type)?.label || "Study notes";

  const download = useMutation({
    mutationFn: async () => {
      if (api.downloadNote) return api.downloadNote(note);
      const token = localStorage.getItem("kx_token");
      const response = await fetch(api.noteDownloadUrl(note.id), {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || "Download failed");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = note.fileName || "kitaabexchange-notes.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return { ok: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      dispatch(pushToast({ title: "Download started", body: note.title }));
    },
    onError: (error) => {
      if (!isAuthed) {
        navigate("/login?next=/notes");
        return;
      }
      dispatch(pushToast({ title: "Could not download", body: error.message, tone: "error" }));
    }
  });

  return (
    <article className="group flex flex-col rounded-2xl bg-white p-4 shadow-soft transition hover:shadow-card sm:rounded-card sm:border sm:border-ink-100 sm:p-5 sm:shadow-none sm:hover:border-ink-200">
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sand text-ink-500">
          <FileText size={17} strokeWidth={1.6} />
        </span>
        <span className={`kx-badge ${typeTones[note.type] || typeTones.notes}`}>{typeLabel}</span>
      </div>

      <h3 className="mt-3 line-clamp-2 font-display text-[15px] leading-snug text-ink-900 sm:mt-4 sm:text-[16px]">{note.title}</h3>
      <p className="kx-eyebrow mt-1.5 truncate">
        {note.subject} · Sem {note.semester} · {note.branch}
      </p>

      {note.description ? (
        <p className="mt-2 line-clamp-2 text-[12px] leading-relaxed text-ink-500">{note.description}</p>
      ) : null}

      <div className="mt-auto pt-4">
        <div className="flex items-center gap-2 border-t border-ink-100 pt-3 text-[10.5px] text-ink-400">
          <Avatar name={note.uploader?.name} color={note.uploader?.avatarColor} size="xs" />
          <span className="font-medium text-ink-600">{note.uploader?.name}</span>
          <span className="text-ink-200">/</span>
          <span>{note.pages ? `${note.pages} pages` : "PDF"}</span>
          <span className="text-ink-200">/</span>
          <span>{fileSize(note.fileSize)}</span>
          {onReport ? (
            <button
              type="button"
              onClick={() => onReport(note)}
              className="ml-auto rounded-full p-1 text-ink-300 transition hover:text-coral-600"
              aria-label="Report this note"
            >
              <Flag size={12} />
            </button>
          ) : null}
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-[10.5px] text-ink-400">
            <span className="font-semibold text-ink-700">{note.downloads}</span> downloads
            {note.examYear ? <span> · Exam {note.examYear}</span> : null}
            <span className="hidden sm:inline"> · {timeAgo(note.createdAt)}</span>
          </span>
          <button
            type="button"
            onClick={() => download.mutate()}
            disabled={download.isPending}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-3.5 py-1.5 text-[11px] font-medium text-paper transition hover:bg-ink-800 disabled:opacity-60"
          >
            <Download size={12} strokeWidth={1.8} />
            {download.isPending ? "Preparing" : "Download"}
          </button>
        </div>
      </div>
    </article>
  );
}
