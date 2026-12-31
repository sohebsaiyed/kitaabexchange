import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { BadgeCheck, MailWarning } from "lucide-react";
import { api } from "../api/index.js";
import { setUser } from "../app/authSlice.js";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const dispatch = useDispatch();
  const [state, setState] = useState({ status: "working", message: "" });

  useEffect(() => {
    const token = params.get("token");
    if (!token) {
      setState({ status: "error", message: "This link is missing its verification token." });
      return;
    }
    api
      .verifyEmail(token)
      .then((data) => {
        dispatch(setUser(data.user));
        setState({ status: "done", message: data.message || "Campus email verified" });
      })
      .catch((error) => setState({ status: "error", message: error.message }));
  }, [params, dispatch]);

  return (
    <div className="kx-shell py-20">
      <div className="mx-auto max-w-md rounded-panel bg-white p-8 text-center shadow-card">
        {state.status === "working" ? (
          <>
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-ink-100 border-t-ink-900" />
            <p className="mt-4 text-[12.5px] font-medium text-ink-700">Verifying your campus email</p>
          </>
        ) : state.status === "done" ? (
          <>
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sage-50 text-sage-600">
              <BadgeCheck size={22} />
            </span>
            <h1 className="mt-4 font-display text-[22px] text-ink-900">Campus email verified</h1>
            <p className="mt-2 text-[12.5px] text-ink-500">You can now list books and upload notes.</p>
            <Link to="/books" className="kx-btn-primary mt-6 inline-flex">
              Start browsing
            </Link>
          </>
        ) : (
          <>
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-coral-50 text-coral-600">
              <MailWarning size={22} />
            </span>
            <h1 className="mt-4 font-display text-[22px] text-ink-900">Verification failed</h1>
            <p className="mt-2 text-[12.5px] text-ink-500">{state.message}</p>
            <Link to="/profile" className="kx-btn-ghost mt-6 inline-flex">
              Request a new link
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
