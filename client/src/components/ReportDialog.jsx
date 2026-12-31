import { useState } from "react";
import { useDispatch } from "react-redux";
import { useMutation } from "@tanstack/react-query";
import Modal from "./Modal.jsx";
import Field from "./Field.jsx";
import { api } from "../api/index.js";
import { REPORT_REASONS } from "../lib/constants.js";
import { pushToast } from "../app/uiSlice.js";

export default function ReportDialog({ open, onClose, target }) {
  const dispatch = useDispatch();
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");

  const submit = useMutation({
    mutationFn: () =>
      api.createReport({
        targetType: target?.targetType || "book",
        targetId: target?.id,
        reason,
        details
      }),
    onSuccess: () => {
      dispatch(pushToast({ title: "Report sent", body: "The admin team will review this listing." }));
      setDetails("");
      onClose();
    },
    onError: (error) => dispatch(pushToast({ title: "Could not send report", body: error.message, tone: "error" }))
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Report this listing"
      description={target?.title ? `Reporting: ${target.title}` : undefined}
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit.mutate();
        }}
      >
        <Field label="Why are you reporting this?">
          <select className="kx-input" value={reason} onChange={(event) => setReason(event.target.value)}>
            {REPORT_REASONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Anything else the admin should know?" hint="Optional, up to 800 characters.">
          <textarea
            className="kx-input min-h-[96px] resize-y"
            maxLength={800}
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            placeholder="Explain briefly what looked wrong"
          />
        </Field>
        <div className="flex justify-end gap-2">
          <button type="button" className="kx-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="kx-btn-primary" disabled={submit.isPending}>
            {submit.isPending ? "Sending" : "Send report"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
