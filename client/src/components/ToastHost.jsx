import { useEffect } from "react";
import { Check, AlertTriangle, Info, X } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { dismissToast } from "../app/uiSlice.js";

const tones = {
  success: { icon: Check, iconClass: "bg-sage-100 text-sage-600" },
  error: { icon: AlertTriangle, iconClass: "bg-coral-100 text-coral-600" },
  info: { icon: Info, iconClass: "bg-sand text-ink-500" }
};

function Toast({ toast }) {
  const dispatch = useDispatch();
  const tone = tones[toast.tone] || tones.success;
  const Icon = tone.icon;

  useEffect(() => {
    const timer = setTimeout(() => dispatch(dismissToast(toast.id)), toast.tone === "error" ? 5200 : 3600);
    return () => clearTimeout(timer);
  }, [dispatch, toast.id, toast.tone]);

  return (
    <div
      className="pointer-events-auto flex w-full items-start gap-3 rounded-2xl border border-ink-100 bg-white px-4 py-3 shadow-card"
      role="status"
    >
      <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${tone.iconClass}`}>
        <Icon size={13} strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-ink-900">{toast.title}</p>
        {toast.body ? <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-500">{toast.body}</p> : null}
      </div>
      <button
        type="button"
        onClick={() => dispatch(dismissToast(toast.id))}
        className="text-ink-300 transition hover:text-ink-600"
        aria-label="Dismiss"
      >
        <X size={14} />
      </button>
    </div>
  );
}

export default function ToastHost() {
  const toasts = useSelector((state) => state.ui.toasts);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:items-end">
      {toasts.map((toast) => (
        <div key={toast.id} className="w-full max-w-sm">
          <Toast toast={toast} />
        </div>
      ))}
    </div>
  );
}
