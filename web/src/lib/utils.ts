import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function hue(name: string) {
  let h = 0;
  for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

export function gradientFor(name: string) {
  const h = hue(name || "?");
  return `linear-gradient(135deg,hsl(${h},58%,48%),hsl(${(h + 42) % 360},58%,36%)`;
}

export function initials(name?: string | null) {
  return String(name || "?")
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function money(n: number) {
  return "$" + Number(n).toLocaleString();
}

export function parseISO(iso?: string | null) {
  if (!iso) return null;
  return new Date(/Z$|[+-]\d{2}:?\d{2}$/.test(iso) ? iso : iso + "Z");
}

export function timeAgo(iso?: string | null) {
  const d = parseISO(iso);
  if (!d) return "";
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 7 * 86400) return d.toLocaleDateString([], { weekday: "short" });
  return d.toLocaleDateString([], { month: "numeric", day: "numeric" });
}

export function fmtDateRange(a: string, b: string) {
  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
  const da = new Date(a + "T00:00:00");
  const db = new Date(b + "T00:00:00");
  return `${da.toLocaleDateString([], opts)} to ${db.toLocaleDateString([], opts)}`;
}

export function dayLabel(iso: string) {
  const d = parseISO(iso);
  if (!d) return "";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const that = new Date(d);
  that.setHours(0, 0, 0, 0);
  const days = Math.round((today.getTime() - that.getTime()) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
}
