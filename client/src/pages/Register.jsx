import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import Field from "../components/Field.jsx";
import { api } from "../api/index.js";
import { SEMESTERS, STREAMS, STREAM_BRANCHES } from "../lib/constants.js";
import { setSession } from "../app/authSlice.js";

export default function Register() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    collegeId: "",
    stream: "BCA",
    branch: "Computer Science",
    semester: "1",
    phone: ""
  });
  const [errors, setErrors] = useState({});
  const [verification, setVerification] = useState(null);

  const colleges = useQuery({ queryKey: ["colleges"], queryFn: api.colleges });

  const register = useMutation({
    mutationFn: () => api.register({ ...form, semester: Number(form.semester) }),
    onSuccess: (data) => {
      dispatch(setSession({ token: data.token, user: data.user }));
      if (data.verification?.required) setVerification(data.verification);
      else navigate("/", { replace: true });
    },
    onError: (error) => {
      if (error.details) setErrors(error.details);
      else setErrors({ form: error.message });
    }
  });

  const college = (colleges.data?.items || []).find((entry) => entry.id === form.collegeId);
  const domainHint = college?.emailDomains?.[0];

  return (
    <div className="kx-shell pt-6">
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-12 lg:grid-cols-[minmax(0,1fr)_460px]">
        <div className="hidden lg:block">
          <p className="kx-eyebrow">New account</p>
          <h1 className="mt-3 font-display text-[40px] leading-[1.06] text-ink-900">
            Join your campus
            <br />
            <span className="italic">exchange</span>.
          </h1>
          <p className="mt-5 max-w-sm text-[13px] leading-relaxed text-ink-500">
            One account for buying books, selling yours and sharing notes with your batch. Only verified campus emails
            can list.
          </p>
          <ul className="mt-8 space-y-2.5 text-[11.5px] text-ink-500">
            <li>· Free forever for students, no commission</li>
            <li>· Your phone number stays hidden until you reveal it</li>
            <li>· Every listing is tied to a real college</li>
          </ul>
        </div>

        <div className="rounded-panel bg-white p-6 shadow-card sm:p-8">
          {verification ? (
            <div>
              <h2 className="flex items-center gap-2 font-display text-[22px] text-ink-900">
                <Mail size={18} /> Check your college inbox
              </h2>
              <p className="mt-2 text-[12.5px] leading-relaxed text-ink-500">
                We sent a verification link to your campus email. Verify it to start listing books and uploading notes.
              </p>
              {verification.devLink ? (
                <a href={verification.devLink} className="kx-btn-primary mt-4 inline-flex">
                  Open the verification link (dev)
                </a>
              ) : null}
              <button type="button" className="kx-btn-ghost mt-2 w-full" onClick={() => navigate("/")}>
                Continue to the marketplace
              </button>
            </div>
          ) : (
            <>
              <h2 className="font-display text-[26px] leading-tight text-ink-900">Create your account</h2>
              <p className="mt-1 text-[12.5px] text-ink-500">Use your college email so we know you are a real student.</p>

              <form
                className="mt-5 space-y-3.5"
                onSubmit={(event) => {
                  event.preventDefault();
                  setErrors({});
                  register.mutate();
                }}
              >
                <Field label="Full name" error={errors.name} htmlFor="name">
                  <input
                    id="name"
                    className="kx-input"
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    placeholder="Riya Shah"
                  />
                </Field>

                <Field
                  label="College email"
                  error={errors.email}
                  htmlFor="reg-email"
                  hint={domainHint ? `Use your @${domainHint} address` : "Pick your college first"}
                >
                  <input
                    id="reg-email"
                    type="email"
                    className="kx-input"
                    value={form.email}
                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                    placeholder={domainHint ? `yourname@${domainHint}` : "yourname@college.ac.in"}
                  />
                </Field>

                <Field label="Password" error={errors.password} htmlFor="reg-password" hint="At least 8 characters">
                  <input
                    id="reg-password"
                    type="password"
                    className="kx-input"
                    value={form.password}
                    onChange={(event) => setForm({ ...form, password: event.target.value })}
                  />
                </Field>

                <Field label="College" error={errors.collegeId} htmlFor="college">
                  <select
                    id="college"
                    className="kx-input"
                    value={form.collegeId}
                    onChange={(event) => setForm({ ...form, collegeId: event.target.value })}
                  >
                    <option value="">Select your college</option>
                    {(colleges.data?.items || []).map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.shortName} · {entry.city}
                      </option>
                    ))}
                  </select>
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Stream / department" htmlFor="reg-stream">
                    <select
                      id="reg-stream"
                      className="kx-input"
                      value={form.stream}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          stream: event.target.value,
                          branch: (STREAM_BRANCHES[event.target.value] || ["General / Common"])[0]
                        })
                      }
                    >
                      {STREAMS.map((stream) => (
                        <option key={stream} value={stream}>
                          {stream}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Branch" htmlFor="reg-branch">
                    <select
                      id="reg-branch"
                      className="kx-input"
                      value={form.branch}
                      onChange={(event) => setForm({ ...form, branch: event.target.value })}
                    >
                      {(STREAM_BRANCHES[form.stream] || ["General / Common"]).map((branch) => (
                        <option key={branch} value={branch}>
                          {branch}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Semester" htmlFor="reg-semester">
                    <select
                      id="reg-semester"
                      className="kx-input"
                      value={form.semester}
                      onChange={(event) => setForm({ ...form, semester: event.target.value })}
                    >
                      {SEMESTERS.map((semester) => (
                        <option key={semester} value={semester}>
                          Sem {semester}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>

                <Field label="Mobile number" error={errors.phone} htmlFor="phone" hint="Only shared when you choose to reveal it">
                  <input
                    id="phone"
                    className="kx-input"
                    value={form.phone}
                    onChange={(event) => setForm({ ...form, phone: event.target.value })}
                    placeholder="98240 11221"
                  />
                </Field>

                {errors.form ? (
                  <p className="rounded-xl bg-coral-50 px-3 py-2 text-[11px] font-medium text-coral-700">{errors.form}</p>
                ) : null}

                <button type="submit" className="kx-btn-primary w-full" disabled={register.isPending}>
                  {register.isPending ? "Creating account" : "Create account"}
                </button>
              </form>

              <p className="mt-4 text-center text-[11.5px] text-ink-500">
                Already have an account?{" "}
                <Link to="/login" className="kx-link">
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
