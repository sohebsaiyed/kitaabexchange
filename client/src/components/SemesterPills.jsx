import { SEMESTERS } from "../lib/constants.js";

export default function SemesterPills({ value, onChange, className = "", includeAll = true, wrap = false }) {
  const options = includeAll ? ["all", ...SEMESTERS] : SEMESTERS;
  return (
    <div
      className={`${wrap ? "flex flex-wrap" : "kx-hide-scrollbar flex overflow-x-auto"} gap-1.5 ${className}`}
      role="tablist"
      aria-label="Filter by semester"
    >
      {options.map((option) => {
        const active = String(value) === String(option);
        return (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option)}
            className={`kx-chip ${active ? "kx-chip-active" : ""}`}
          >
            {option === "all" ? "All semesters" : `Sem ${option}`}
          </button>
        );
      })}
    </div>
  );
}
