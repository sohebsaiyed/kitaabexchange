export const inr = (value) => {
  const amount = Number(value || 0);
  return "₹" + amount.toLocaleString("en-IN", { maximumFractionDigits: 0 });
};

export const compact = (value) => {
  const amount = Number(value || 0);
  if (amount >= 10000000) return "₹" + (amount / 10000000).toFixed(1).replace(/\.0$/, "") + " Cr";
  if (amount >= 100000) return "₹" + (amount / 100000).toFixed(1).replace(/\.0$/, "") + " L";
  if (amount >= 1000) return "₹" + (amount / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  return "₹" + amount;
};

export const fileSize = (bytes) => {
  const value = Number(bytes || 0);
  if (value >= 1024 * 1024) return (value / (1024 * 1024)).toFixed(1) + " MB";
  if (value >= 1024) return Math.round(value / 1024) + " KB";
  return value + " B";
};

export const timeAgo = (input) => {
  if (!input) return "";
  const then = new Date(input).getTime();
  const diff = Date.now() - then;
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return minutes + "m ago";
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours + "h ago";
  const days = Math.round(hours / 24);
  if (days < 30) return days + "d ago";
  const months = Math.round(days / 30);
  if (months < 12) return months + "mo ago";
  return Math.round(months / 12) + "y ago";
};

export const clockTime = (input) =>
  new Date(input).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

export const dayLabel = (input) => {
  const date = new Date(input);
  const today = new Date();
  const isToday = date.toDateString() === today.toDateString();
  if (isToday) return "Today";
  const yesterday = new Date(today.getTime() - 86400000);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

export const percent = (mrp, price) => {
  if (!mrp) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
};
