import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import Field from "../components/Field.jsx";
import BookCover from "../components/BookCover.jsx";
import { api } from "../api/index.js";
import { setSession } from "../app/authSlice.js";

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next") || "/";
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const demo = useQuery({ queryKey: ["demo-accounts"], queryFn: api.demoAccounts, retry: false });
  const shelf = useQuery({ queryKey: ["books", "login", "shelf"], queryFn: () => api.listBooks({ limit: 3, sort: "popular" }) });

  const login = useMutation({
    mutationFn: () => api.login(form),
    onSuccess: (data) => {
      dispatch(setSession({ token: data.token, user: data.user }));
      navigate(next, { replace: true });
    },
    onError: (err) => setError(err.message)
  });

  const useAccount = (account) => {
    setForm({
      email: account.email,
      password: account.role === "admin" ? demo.data?.adminPassword || "Admin@123" : demo.data?.password || "Kitaab@123"
    });
    setError("");
  };

  return (
    <div className="kx-shell pt-6">
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-12 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="hidden lg:block">
          <p className="kx-eyebrow">KitaabExchange</p>
          <h1 className="mt-3 font-display text-[42px] leading-[1.05] text-ink-900">
            Every semester,
            <br />
            <span className="italic">every book</span> finds
            <br />a second reader.
          </h1>
          <p className="mt-5 max-w-sm text-[13px] leading-relaxed text-ink-500">
            Sign in to chat with sellers, save books to your wishlist and download notes shared by your own batch.
          </p>

          <div className="mt-9 flex items-end gap-3">
            {(shelf.data?.items || []).map((book, index) => (
              <BookCover
                key={book.id}
                book={book}
                className={`w-[104px] shadow-cover ${index === 1 ? "-mb-4" : ""}`}
                size="md"
              />
            ))}
            <div className="ml-2 pb-1 text-[10.5px] leading-relaxed text-ink-400">
              <p className="font-medium text-ink-700">{(shelf.data?.items || []).length} live listings</p>
              <p>Vivekanand College BCA</p>
              <p>VNSGU Surat</p>
            </div>
          </div>

          <ul className="mt-10 space-y-2.5 text-[11.5px] text-ink-500">
            <li className="flex items-center gap-2">
              <ShieldCheck size={13} className="text-sage-500" /> Campus email keeps the marketplace students only
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck size={13} className="text-sage-500" /> Zero commission, the seller keeps the full amount
            </li>
          </ul>
        </div>

        <div className="rounded-panel bg-white p-6 shadow-card sm:p-8">
          <h2 className="font-display text-[26px] leading-tight text-ink-900">Welcome back</h2>
          <p className="mt-1 text-[12.5px] text-ink-500">Sign in with your college email.</p>

          <form
            className="mt-6 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              setError("");
              login.mutate();
            }}
          >
            <Field label="College email" htmlFor="email">
              <input
                id="email"
                type="email"
                autoComplete="email"
                className="kx-input"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                placeholder="riya.shah@vivekanandcollege.ac.in"
              />
            </Field>

            <Field label="Password" htmlFor="password" error={error}>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className="kx-input pr-11"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  placeholder="Your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-ink-400 hover:text-ink-700"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </Field>

            <button type="submit" className="kx-btn-primary w-full" disabled={login.isPending}>
              {login.isPending ? "Signing in" : "Sign in"}
            </button>
          </form>

          {demo.data?.accounts?.length ? (
            <div className="mt-7 border-t border-ink-100 pt-5">
              <p className="kx-eyebrow">Demo logins, tap to fill</p>
              <div className="mt-3 space-y-1.5">
                {demo.data.accounts.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    onClick={() => useAccount(account)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-ink-100 px-3 py-2 text-left transition hover:border-ink-300 hover:bg-shell"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[11.5px] font-medium text-ink-800">{account.name}</span>
                      <span className="block truncate text-[10px] text-ink-400">{account.email}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-sand px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                      {account.role}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <p className="mt-6 text-center text-[11.5px] text-ink-500">
            New here?{" "}
            <Link to="/register" className="kx-link">
              Create a student account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
