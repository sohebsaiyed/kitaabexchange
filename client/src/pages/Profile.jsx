import { useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, BookOpen, Check, Layers, MailWarning, ShieldCheck } from "lucide-react";
import Avatar from "../components/Avatar.jsx";
import BookCover from "../components/BookCover.jsx";
import Field from "../components/Field.jsx";
import { api } from "../api/index.js";
import { inr, timeAgo } from "../lib/format.js";
import { SEMESTERS } from "../lib/constants.js";
import { pushToast } from "../app/uiSlice.js";
import { selectUser, setUser } from "../app/authSlice.js";

export default function Profile() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const user = useSelector(selectUser);
  const [tab, setTab] = useState("listings");
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    city: user?.city || "Surat",
    semester: user?.semester || "",
    bio: user?.bio || ""
  });

  const studentId = useMutation({
    mutationFn: (payload) => api.submitStudentId(payload),
    onSuccess: () => queryClient.invalidateQueries()
  });

  const listings = useQuery({ queryKey: ["my-books"], queryFn: api.myBooks });
  const bundles = useQuery({ queryKey: ["my-bundles"], queryFn: api.myBundles });

  const saveProfile = useMutation({
    mutationFn: () => api.updateMe({ ...form, semester: form.semester ? Number(form.semester) : null }),
    onSuccess: (data) => {
      dispatch(setUser(data.user));
      dispatch(pushToast({ title: "Profile updated" }));
    },
    onError: (error) => dispatch(pushToast({ title: "Could not save", body: error.message, tone: "error" }))
  });

  const toggleSold = useMutation({
    mutationFn: (id) => api.markSold(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-books"] });
      queryClient.invalidateQueries({ queryKey: ["books"] });
      dispatch(pushToast({ title: "Listing updated" }));
    }
  });

  const remove = useMutation({
    mutationFn: (id) => api.removeBook(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-books"] });
      queryClient.invalidateQueries({ queryKey: ["books"] });
      dispatch(pushToast({ title: "Listing removed" }));
    }
  });

  const resend = useMutation({
    mutationFn: () => api.resendVerification(),
    onSuccess: (data) =>
      dispatch(
        pushToast({
          title: "Verification mail sent",
          body: data.devLink ? "Dev link is printed in the server console." : "Check your college inbox."
        })
      )
  });

  if (!user) return null;
  const items = listings.data?.items || [];
  const available = items.filter((book) => book.status === "available").length;
  const sold = items.filter((book) => book.status === "sold").length;

  return (
    <div className="kx-shell pt-4">
      <header className="rounded-panel bg-white p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <Avatar name={user.name} color={user.avatarColor} size="lg" />
            <div>
              <h1 className="font-display text-[26px] leading-tight text-ink-900">{user.name}</h1>
              <p className="text-[11.5px] text-ink-400">{user.email}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="kx-badge bg-ink-900 text-paper">
                  {user.role === "admin" ? "Admin" : user.role === "seller" ? "Student seller" : "Student buyer"}
                </span>
                <span className="kx-badge bg-sand text-ink-600">
                  {user.college?.shortName || "Campus"} · {user.branch}
                </span>
                {user.collegeEmailVerified || user.studentIdVerified ? (
                  <span className="kx-badge bg-sage-50 text-sage-600">
                    <BadgeCheck size={10} />
                    {user.studentIdVerified ? "ID verified" : "Verified"}
                  </span>
                ) : (
                  <span className="kx-badge bg-coral-50 text-coral-700">
                    <MailWarning size={10} /> Not verified
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex gap-7 text-center">
            {[
              { value: available, label: "Live" },
              { value: sold, label: "Sold" },
              { value: user.wishlistCount || 0, label: "Saved" }
            ].map((stat) => (
              <div key={stat.label}>
                <p className="font-display text-[22px] leading-none text-ink-900">{stat.value}</p>
                <p className="mt-1 text-[9px] font-semibold uppercase tracking-label text-ink-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-ink-100 bg-white px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="kx-eyebrow">Student ID</p>
              <p className="mt-1 text-[11px] text-ink-600">
                {user.studentIdVerified
                  ? `Verified${user.studentIdNumber ? ` · ${user.studentIdNumber}` : ""}`
                  : user.studentIdStatus === "pending"
                  ? "Sent for review. The campus admin checks it within a day."
                  : user.studentIdStatus === "rejected"
                  ? "The last card was not accepted. Send a clearer photo."
                  : "No campus email? Send your ID card number and the admin will verify you."}
              </p>
            </div>
          </div>
          {user.studentIdVerified ? null : (
            <form
              className="mt-3 flex flex-wrap items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                studentId.mutate({
                  studentIdNumber: String(data.get("studentIdNumber") || ""),
                  studentIdProof: String(data.get("studentIdProof") || "")
                });
              }}
            >
              <label className="min-w-[150px] flex-1">
                <span className="kx-label">ID card number</span>
                <input name="studentIdNumber" className="kx-input" defaultValue={user.studentIdNumber || ""} required placeholder="VNC-BCA-2024-118" />
              </label>
              <label className="min-w-[150px] flex-1">
                <span className="kx-label">Photo link (optional)</span>
                <input name="studentIdProof" className="kx-input" defaultValue={user.studentIdProof || ""} placeholder="Drive or photo link" />
              </label>
              <button type="submit" className="kx-btn-primary kx-btn-sm" disabled={studentId.isPending}>
                {studentId.isPending ? "Sending" : "Send for review"}
              </button>
            </form>
          )}
        </div>

        {!user.collegeEmailVerified ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sand px-4 py-2.5">
            <p className="text-[11px] text-ink-600">Verify your campus email to list books and upload notes.</p>
            <button type="button" onClick={() => resend.mutate()} className="kx-btn-primary kx-btn-sm">
              Send link
            </button>
          </div>
        ) : null}
      </header>

      <div className="mt-6 flex gap-5 border-b border-ink-100">
        {[
          { key: "listings", label: `My listings (${items.length})`, icon: BookOpen },
          { key: "bundles", label: `Bundles (${bundles.data?.items?.length || 0})`, icon: Layers },
          { key: "account", label: "Account settings", icon: ShieldCheck }
        ].map((entry) => {
          const Icon = entry.icon;
          return (
            <button
              key={entry.key}
              type="button"
              onClick={() => setTab(entry.key)}
              className={`-mb-px flex items-center gap-1.5 border-b-2 pb-2.5 text-[11.5px] font-medium transition ${
                tab === entry.key ? "border-ink-900 text-ink-900" : "border-transparent text-ink-400 hover:text-ink-700"
              }`}
            >
              <Icon size={13} /> {entry.label}
            </button>
          );
        })}
      </div>

      {tab === "listings" ? (
        <div className="mt-6 space-y-3">
          {listings.isLoading ? <p className="text-[11px] text-ink-400">Loading your listings</p> : null}
          {!listings.isLoading && !items.length ? (
            <div className="rounded-card border border-dashed border-ink-200 bg-white p-10 text-center">
              <p className="font-display text-[17px] text-ink-800">You have not listed a book yet</p>
              <p className="mt-1 text-[11.5px] text-ink-500">Books you list will appear here with a sold toggle.</p>
              <Link to="/sell" className="kx-btn-primary mt-5 inline-flex">
                Sell a book
              </Link>
            </div>
          ) : null}
          {items.map((book) => (
            <div key={book.id} className="flex flex-wrap items-center gap-4 rounded-card border border-ink-100 bg-white p-4">
              <BookCover book={book} size="sm" className="h-20 w-14 shrink-0 shadow-soft" />
              <div className="min-w-0 flex-1">
                <Link to={`/books/${book.id}`} className="font-display text-[15px] text-ink-900 hover:text-coral-600">
                  {book.title}
                </Link>
                <p className="text-[11px] text-ink-500">
                  {inr(book.price)}
                  {book.category === "general" ? ` · ${book.genre}` : ` · Sem ${book.semester}`} · {book.views} views ·
                  listed {timeAgo(book.createdAt)}
                </p>
                <span
                  className={`kx-badge mt-1.5 ${
                    book.status === "available"
                      ? "bg-sage-50 text-sage-600"
                      : book.status === "sold"
                      ? "bg-ink-900 text-paper"
                      : "bg-sand text-ink-500"
                  }`}
                >
                  {book.status}
                </span>
              </div>
              <div className="flex gap-2">
                <button type="button" className="kx-btn-ghost kx-btn-sm" onClick={() => toggleSold.mutate(book.id)}>
                  {book.status === "sold" ? "Mark available" : "Mark sold"}
                </button>
                <button
                  type="button"
                  className="kx-btn-ghost kx-btn-sm text-coral-600"
                  onClick={() => remove.mutate(book.id)}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {tab === "bundles" ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {(bundles.data?.items || []).map((bundle) => (
            <div key={bundle.id} className="rounded-card border border-ink-100 bg-white p-5">
              <p className="font-display text-[15px] text-ink-900">{bundle.title}</p>
              <p className="mt-1 text-[11px] text-ink-500">
                {bundle.books.length} books · {inr(bundle.price)}
              </p>
              <p className="kx-tag mt-2">Buyer saves {inr(bundle.bundleSavings)} against separate prices</p>
            </div>
          ))}
          {!bundles.data?.items?.length ? (
            <div className="rounded-card border border-dashed border-ink-200 bg-white p-10 text-center sm:col-span-2">
              <p className="font-display text-[17px] text-ink-800">No bundles yet</p>
              <Link to="/bundles" className="kx-btn-ghost mt-4 inline-flex">
                Create a bundle
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "account" ? (
        <form
          className="mt-6 max-w-xl rounded-panel bg-white p-6 shadow-card"
          onSubmit={(event) => {
            event.preventDefault();
            saveProfile.mutate();
          }}
        >
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
            <Field label="Name" htmlFor="p-name">
              <input
                id="p-name"
                className="kx-input"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </Field>
            <Field label="Mobile" htmlFor="p-phone">
              <input
                id="p-phone"
                className="kx-input"
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
              />
            </Field>
            <Field label="City" htmlFor="p-city">
              <input
                id="p-city"
                className="kx-input"
                value={form.city}
                onChange={(event) => setForm({ ...form, city: event.target.value })}
              />
            </Field>
            <Field label="Semester" htmlFor="p-semester">
              <select
                id="p-semester"
                className="kx-input"
                value={form.semester}
                onChange={(event) => setForm({ ...form, semester: event.target.value })}
              >
                <option value="">Not set</option>
                {SEMESTERS.map((semester) => (
                  <option key={semester} value={semester}>
                    Semester {semester}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Short bio" htmlFor="p-bio" className="mt-3">
            <textarea
              id="p-bio"
              className="kx-input min-h-[80px] resize-y"
              value={form.bio}
              onChange={(event) => setForm({ ...form, bio: event.target.value })}
              placeholder="BCA Sem 3. Sells books right after exams."
            />
          </Field>
          <button type="submit" className="kx-btn-primary mt-4" disabled={saveProfile.isPending}>
            <Check size={14} /> {saveProfile.isPending ? "Saving" : "Save changes"}
          </button>
        </form>
      ) : null}
    </div>
  );
}
