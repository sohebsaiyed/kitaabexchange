import { useState } from "react";
import { useSelector } from "react-redux";
import { useMutation } from "@tanstack/react-query";
import { MailWarning, X } from "lucide-react";
import { api } from "../api/index.js";
import { selectUser } from "../app/authSlice.js";

export default function VerificationBanner() {
  const user = useSelector(selectUser);
  const [dismissed, setDismissed] = useState(false);
  const [sent, setSent] = useState(false);

  const resend = useMutation({
    mutationFn: () => api.resendVerification(),
    onSuccess: () => setSent(true)
  });

  if (!user || user.collegeEmailVerified || dismissed) return null;

  return (
    <div className="border-b border-ink-100 bg-sand/70">
      <div className="kx-shell flex items-center gap-3 py-2.5 text-[11.5px]">
        <MailWarning size={15} className="shrink-0 text-coral-600" strokeWidth={1.7} />
        <p className="flex-1 text-ink-600">
          {sent
            ? "Verification mail sent. Check your college inbox to unlock selling and uploads."
            : "Your campus email is not verified yet. Verify it to list books and upload notes."}
          {resend.data?.devLink ? (
            <a className="ml-2 font-medium underline" href={resend.data.devLink}>
              Open the dev verification link
            </a>
          ) : null}
        </p>
        <button
          type="button"
          onClick={() => resend.mutate()}
          disabled={resend.isPending || sent}
          className="shrink-0 rounded-full bg-ink-900 px-3 py-1 text-[11px] font-medium text-paper disabled:opacity-60"
        >
          {sent ? "Sent" : resend.isPending ? "Sending" : "Resend link"}
        </button>
        <button type="button" onClick={() => setDismissed(true)} aria-label="Dismiss" className="text-ink-400">
          <X size={13} />
        </button>
      </div>
    </div>
  );
}
