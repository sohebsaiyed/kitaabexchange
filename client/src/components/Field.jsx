export default function Field({ label, error, hint, children, htmlFor, className = "" }) {
  return (
    <div className={className}>
      {label ? (
        <label className="kx-label" htmlFor={htmlFor}>
          {label}
        </label>
      ) : null}
      {children}
      {error ? <p className="mt-1.5 text-[11px] font-medium text-coral-600">{error}</p> : null}
      {!error && hint ? <p className="mt-1.5 text-[11px] text-ink-400">{hint}</p> : null}
    </div>
  );
}
