import { useState } from "react";
import { bookMetaLine } from "../lib/constants.js";
import { useDispatch } from "react-redux";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  FileText,
  Flag,
  GraduationCap,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  Trash2,
  Users,
  XCircle
} from "lucide-react";
import Avatar from "../components/Avatar.jsx";
import { api } from "../api/index.js";
import { compact, inr, timeAgo } from "../lib/format.js";
import { pushToast } from "../app/uiSlice.js";

const tabs = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "reports", label: "Reports", icon: Flag },
  { key: "listings", label: "Listings", icon: BookOpen },
  { key: "students", label: "Students", icon: Users }
];

function Stat({ label, value, hint, icon: Icon, accent = "ink" }) {
  const tones = {
    ink: "bg-ink-900 text-paper",
    sage: "bg-sage-500 text-white",
    coral: "bg-coral-500 text-white",
    sand: "bg-sand text-ink-600"
  };
  return (
    <div className="rounded-card border border-ink-100 bg-white p-5">
      <div className="flex items-center justify-between">
        <span className={`flex h-8 w-8 items-center justify-center rounded-full ${tones[accent]}`}>
          <Icon size={14} strokeWidth={1.8} />
        </span>
        <span className="kx-eyebrow">{label}</span>
      </div>
      <p className="mt-4 font-display text-[28px] leading-none text-ink-900">{value}</p>
      <p className="mt-1.5 text-[10.5px] text-ink-400">{hint}</p>
    </div>
  );
}

export default function Admin() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("overview");
  const [reportFilter, setReportFilter] = useState("open");

  const overview = useQuery({ queryKey: ["admin", "overview"], queryFn: api.adminOverview });
  const reports = useQuery({
    queryKey: ["admin", "reports", reportFilter],
    queryFn: () => api.adminReports({ status: reportFilter }),
    enabled: tab === "reports"
  });
  const books = useQuery({
    queryKey: ["admin", "books"],
    queryFn: () => api.adminBooks({ status: "all", limit: 50 }),
    enabled: tab === "listings"
  });
  const students = useQuery({
    queryKey: ["admin", "users"],
    queryFn: () => api.adminUsers({ limit: 50 }),
    enabled: tab === "students"
  });

  const reportAction = useMutation({
    mutationFn: ({ id, action }) => api.adminReportAction(id, { action, note: `Handled by admin (${action})` }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      dispatch(pushToast({ title: "Report updated" }));
    },
    onError: (error) => dispatch(pushToast({ title: "Action failed", body: error.message, tone: "error" }))
  });

  const setBookStatus = useMutation({
    mutationFn: ({ id, status }) => api.adminUpdateBook(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      queryClient.invalidateQueries({ queryKey: ["books"] });
      dispatch(pushToast({ title: "Listing updated" }));
    }
  });

  const setUser = useMutation({
    mutationFn: ({ id, payload }) => api.adminUpdateUser(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      dispatch(pushToast({ title: "Student updated" }));
    }
  });

  const data = overview.data;
  const maxBranch = Math.max(1, ...(data?.byBranch || []).map((row) => row.count));

  return (
    <div className="kx-shell pt-4">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kx-eyebrow">Moderation</p>
          <h1 className="kx-page-title mt-1.5">Admin console</h1>
          <p className="mt-1.5 text-[12.5px] text-ink-500">Moderation, campus verification and marketplace health.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-sage-600">
          <ShieldCheck size={11} /> Pilot: Vivekanand College BCA
        </span>
      </header>

      <div className="mt-6 flex gap-5 border-b border-ink-100">
        {tabs.map((entry) => {
          const Icon = entry.icon;
          return (
            <button
              key={entry.key}
              type="button"
              onClick={() => setTab(entry.key)}
              className={`-mb-px flex shrink-0 items-center gap-1.5 border-b-2 pb-2.5 text-[11.5px] font-medium transition ${
                tab === entry.key ? "border-ink-900 text-ink-900" : "border-transparent text-ink-400 hover:text-ink-700"
              }`}
            >
              <Icon size={13} /> {entry.label}
            </button>
          );
        })}
      </div>

      {tab === "overview" ? (
        <div className="mt-7 space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Students" value={data?.counts?.students ?? "—"} hint="verified campus accounts" icon={Users} />
            <Stat
              label="Live books"
              value={data?.counts?.availableBooks ?? "—"}
              hint={`${data?.counts?.soldBooks ?? 0} sold so far`}
              icon={BookOpen}
              accent="sand"
            />
            <Stat
              label="PDF notes"
              value={data?.counts?.notes ?? "—"}
              hint="notes, PYQs and lab manuals"
              icon={FileText}
              accent="sage"
            />
            <Stat
              label="Open reports"
              value={data?.counts?.openReports ?? "—"}
              hint="waiting for a decision"
              icon={Flag}
              accent="coral"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
            <div className="rounded-card border border-ink-100 bg-white p-5">
              <p className="font-display text-[16px] text-ink-900">Listings by course</p>
              <div className="mt-4 space-y-3">
                {(data?.byBranch || []).map((row) => (
                  <div key={row.label} className="flex items-center gap-3">
                    <span className="w-28 shrink-0 truncate text-[10.5px] text-ink-500">{row.label}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-50">
                      <div className="h-full rounded-full bg-coral-400" style={{ width: `${(row.count / maxBranch) * 100}%` }} />
                    </div>
                    <span className="w-6 text-right text-[10.5px] font-medium text-ink-700">{row.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-card border border-ink-100 bg-white p-5">
              <p className="font-display text-[16px] text-ink-900">Semester spread</p>
              <div className="mt-4 flex h-24 items-end gap-2">
                {(data?.bySemester || []).map((row) => {
                  const max = Math.max(1, ...(data.bySemester || []).map((entry) => entry.count));
                  return (
                    <div key={row.semester} className="flex flex-1 flex-col items-center gap-1.5">
                      <div
                        className="w-full rounded-t bg-ink-800"
                        style={{ height: `${Math.max(6, (row.count / max) * 78)}px` }}
                        title={`${row.count} books`}
                      />
                      <span className="text-[8.5px] text-ink-400">S{row.semester}</span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-4 text-[10.5px] text-ink-400">
                {compact(data?.savingsTotal || 0)} saved by students across {data?.counts?.books ?? 0} listings.
              </p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-card border border-ink-100 bg-white p-5">
              <p className="font-display text-[16px] text-ink-900">Newest students</p>
              <ul className="mt-4 space-y-3">
                {(data?.recentUsers || []).map((student) => (
                  <li key={student.id} className="flex items-center gap-3">
                    <Avatar name={student.name} size="xs" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-medium text-ink-800">{student.name}</p>
                      <p className="truncate text-[10px] text-ink-400">
                        {student.college} · {student.role}
                      </p>
                    </div>
                    <span className="text-[9.5px] text-ink-300">{timeAgo(student.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-card border border-ink-100 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="font-display text-[16px] text-ink-900">Reports waiting</p>
                <button
                  type="button"
                  className="text-[10.5px] font-medium text-ink-400 hover:text-ink-900"
                  onClick={() => setTab("reports")}
                >
                  Open queue
                </button>
              </div>
              <ul className="mt-4 space-y-2">
                {(data?.recentReports || []).map((report) => (
                  <li key={report.id} className="rounded-xl bg-shell px-3 py-2">
                    <p className="text-[10.5px] font-medium text-ink-800">{report.reason}</p>
                    <p className="truncate text-[10px] text-ink-400">
                      {report.targetLabel} · by {report.reporter}
                    </p>
                  </li>
                ))}
                {!data?.recentReports?.length ? (
                  <li className="text-[10.5px] text-ink-400">Nothing pending. Good news.</li>
                ) : null}
              </ul>
            </div>
          </div>
        </div>
      ) : null}

      {tab === "reports" ? (
        <div className="mt-7">
          <div className="flex gap-1.5">
            {["open", "resolved", "dismissed", "all"].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setReportFilter(status)}
                className={`kx-chip capitalize ${reportFilter === status ? "kx-chip-active" : ""}`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="mt-5 space-y-3">
            {(reports.data?.items || []).map((report) => (
              <div key={report.id} className="rounded-card border border-ink-100 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="kx-badge bg-coral-50 text-coral-700">
                        <AlertTriangle size={10} /> {report.reason}
                      </span>
                      <span className="kx-badge bg-sand text-ink-600">{report.targetType}</span>
                      <span
                        className={`kx-badge ${
                          report.status === "open"
                            ? "bg-[#F6EBD6] text-[#8A5A22]"
                            : report.status === "resolved"
                            ? "bg-sage-50 text-sage-600"
                            : "bg-sand text-ink-500"
                        }`}
                      >
                        {report.status}
                      </span>
                    </div>
                    <p className="mt-2.5 font-display text-[15px] text-ink-900">{report.targetLabel}</p>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-ink-600">{report.details}</p>
                    <p className="mt-1.5 text-[9.5px] text-ink-400">
                      Reported by {report.reporter?.name} · {timeAgo(report.createdAt)}
                      {report.handledBy ? ` · handled by ${report.handledBy}` : ""}
                    </p>
                  </div>

                  {report.status === "open" ? (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        className="kx-btn-ghost kx-btn-sm"
                        onClick={() => reportAction.mutate({ id: report.id, action: "dismiss" })}
                      >
                        <XCircle size={12} /> Dismiss
                      </button>
                      <button
                        type="button"
                        className="kx-btn-ghost kx-btn-sm"
                        onClick={() => reportAction.mutate({ id: report.id, action: "resolve" })}
                      >
                        <CheckCircle2 size={12} /> Resolve
                      </button>
                      <button
                        type="button"
                        className="kx-btn-primary kx-btn-sm"
                        onClick={() => reportAction.mutate({ id: report.id, action: "remove-target" })}
                      >
                        <Trash2 size={12} /> Remove
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
            {reports.isLoading ? <p className="text-[11px] text-ink-400">Loading reports</p> : null}
            {!reports.isLoading && !reports.data?.items?.length ? (
              <div className="rounded-card border border-dashed border-ink-200 bg-white p-10 text-center">
                <p className="font-display text-[17px] text-ink-800">No reports in this queue</p>
                <p className="mt-1 text-[11.5px] text-ink-500">The marketplace is clean right now.</p>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {tab === "listings" ? (
        <div className="mt-7 overflow-hidden rounded-card border border-ink-100 bg-white">
          <table className="kx-table">
            <thead>
              <tr>
                <th>Book</th>
                <th>Seller</th>
                <th>Price</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {(books.data?.items || []).map((book) => (
                <tr key={book.id}>
                  <td>
                    <p className="font-medium text-ink-900">{book.title}</p>
                    <p className="text-[10px] text-ink-400">
                      {bookMetaLine(book) || book.categoryLabel || "—"}
                    </p>
                  </td>
                  <td className="text-ink-600">{book.seller?.name}</td>
                  <td className="font-medium text-ink-800">{inr(book.price)}</td>
                  <td>
                    <span
                      className={`kx-badge ${
                        book.status === "available"
                          ? "bg-sage-50 text-sage-600"
                          : book.status === "sold"
                          ? "bg-ink-900 text-paper"
                          : "bg-coral-50 text-coral-700"
                      }`}
                    >
                      {book.status}
                    </span>
                  </td>
                  <td className="text-right">
                    <select
                      className="rounded-full border border-ink-200 px-2.5 py-1 text-[10.5px] text-ink-700"
                      value={book.status}
                      onChange={(event) => setBookStatus.mutate({ id: book.id, status: event.target.value })}
                    >
                      <option value="available">available</option>
                      <option value="reserved">reserved</option>
                      <option value="sold">sold</option>
                      <option value="removed">removed</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {books.isLoading ? <p className="p-4 text-[11px] text-ink-400">Loading listings</p> : null}
        </div>
      ) : null}

      {tab === "students" ? (
        <div className="mt-7 overflow-x-auto rounded-card border border-ink-100 bg-white">
          <table className="kx-table min-w-[640px]">
            <thead>
              <tr>
                <th>Student</th>
                <th>College</th>
                <th>Verified</th>
                <th>Role</th>
                <th className="text-right">Account</th>
              </tr>
            </thead>
            <tbody>
              {(students.data?.items || []).map((student) => (
                <tr key={student.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <Avatar name={student.name} color={student.avatarColor} size="xs" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink-900">{student.name}</p>
                        <p className="truncate text-[10px] text-ink-400">{student.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="text-ink-600">{student.college?.shortName || "—"}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() =>
                        setUser.mutate({ id: student.id, payload: { collegeEmailVerified: !student.collegeEmailVerified } })
                      }
                      className={`kx-badge ${
                        student.collegeEmailVerified ? "bg-sage-50 text-sage-600" : "bg-[#F6EBD6] text-[#8A5A22]"
                      }`}
                    >
                      {student.collegeEmailVerified ? "verified" : "pending"}
                    </button>
                  </td>
                  <td>
                    <select
                      className="rounded-full border border-ink-200 px-2.5 py-1 text-[10.5px] text-ink-700"
                      value={student.role}
                      onChange={(event) => setUser.mutate({ id: student.id, payload: { role: event.target.value } })}
                    >
                      <option value="student">student</option>
                      <option value="seller">seller</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="text-right">
                    <button
                      type="button"
                      onClick={() => setUser.mutate({ id: student.id, payload: { suspended: !student.suspended } })}
                      className={`rounded-full px-2.5 py-1 text-[10.5px] font-medium ${
                        student.suspended ? "bg-coral-50 text-coral-700" : "bg-sand text-ink-600"
                      }`}
                    >
                      {student.suspended ? "Suspended" : "Suspend"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {students.isLoading ? <p className="p-4 text-[11px] text-ink-400">Loading students</p> : null}
        </div>
      ) : null}

      <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-ink-100 pt-5 text-[10.5px] text-ink-400">
        <span className="inline-flex items-center gap-1.5">
          <MessageSquare size={12} /> {data?.counts?.chats ?? 0} conversations
        </span>
        <span className="inline-flex items-center gap-1.5">
          <GraduationCap size={12} /> {data?.counts?.colleges ?? 0} colleges on board
        </span>
        <span className="inline-flex items-center gap-1.5">
          <FileText size={12} /> {data?.counts?.messages ?? 0} messages stored
        </span>
      </div>
    </div>
  );
}
