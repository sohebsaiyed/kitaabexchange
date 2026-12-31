import { AVATAR_COLORS } from "../lib/constants.js";
import { initials } from "../lib/format.js";

export default function Avatar({ name = "", color = "indigo", size = "md", className = "" }) {
  const sizes = {
    xs: "h-6 w-6 text-[9px]",
    sm: "h-9 w-9 text-[11px]",
    md: "h-11 w-11 text-xs",
    lg: "h-16 w-16 text-base"
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide ${
        AVATAR_COLORS[color] || AVATAR_COLORS.indigo
      } ${sizes[size]} ${className}`}
      aria-hidden="true"
    >
      {initials(name) || "K"}
    </span>
  );
}
