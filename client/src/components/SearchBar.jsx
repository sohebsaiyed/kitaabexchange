import { Search, X } from "lucide-react";

/**
 * The reference uses a bare search line: magnifier plus placeholder, no box.
 * `variant="line"` gives that; `variant="box"` is the rounded field for forms.
 */
export default function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = "Search book name, author, subject ...",
  autoFocus = false,
  className = "",
  variant = "line",
  tone = "light"
}) {
  const isDark = tone === "dark";
  const isLine = variant === "line";

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.(value);
      }}
      className={`relative flex items-center ${className}`}
      role="search"
    >
      <Search
        size={17}
        strokeWidth={1.6}
        className={`pointer-events-none absolute left-0 ${
          isDark ? "text-white/55" : isLine ? "text-ink-400" : "text-ink-400 left-3.5"
        }`}
      />
      <input
        type="search"
        value={value}
        autoFocus={autoFocus}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label="Search books"
        className={`w-full bg-transparent text-[13px] transition focus:outline-none ${
          isLine
            ? `border-0 border-b py-2.5 pl-7 pr-7 ${
                isDark
                  ? "border-white/25 text-white placeholder:text-white/45 focus:border-white/60"
                  : "border-ink-200 text-ink-900 placeholder:text-ink-400 focus:border-ink-500"
              }`
            : `rounded-full border py-2.5 pl-9 pr-8 ${
                isDark
                  ? "border-white/20 bg-white/10 text-white placeholder:text-white/50 focus:border-white/50"
                  : "border-ink-200 bg-white text-ink-900 placeholder:text-ink-300 focus:border-ink-400"
              }`
        }`}
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          className={`absolute right-0 rounded-full p-1 transition ${
            isDark ? "text-white/60 hover:text-white" : "text-ink-400 hover:text-ink-700"
          }`}
          aria-label="Clear search"
        >
          <X size={13} />
        </button>
      ) : null}
    </form>
  );
}
