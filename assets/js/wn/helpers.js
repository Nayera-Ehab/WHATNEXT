// Small shared helpers: ids, dates, text and profile completion maths.

export function uid(prefix = "id") {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export function percent(part, total) {
  if (!total || total <= 0) return 0;
  return clamp(Math.round((part / total) * 100), 0, 100);
}

export function formatDate(iso, opts) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", opts || { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function todayISO() {
  return new Date().toISOString();
}

export function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function daysUntil(iso) {
  if (!iso) return null;
  const target = startOfDay(new Date(iso));
  if (Number.isNaN(target.getTime())) return null;
  const diff = target.getTime() - startOfDay().getTime();
  return Math.round(diff / 86400000);
}

export function isOverdue(iso) {
  const d = daysUntil(iso);
  return d !== null && d < 0;
}

export function dueLabel(iso) {
  const d = daysUntil(iso);
  if (d === null) return "No due date";
  if (d < -1) return `${Math.abs(d)} days overdue`;
  if (d === -1) return "1 day overdue";
  if (d === 0) return "Due today";
  if (d === 1) return "Due tomorrow";
  return `Due in ${d} days`;
}

export function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "W";
}

export function toArray(value) {
  if (Array.isArray(value)) return value.filter((v) => v !== null && v !== undefined && v !== "");
  if (typeof value === "string" && value.trim()) return value.split(",").map((v) => v.trim()).filter(Boolean);
  return [];
}

export function normalise(text = "") {
  return String(text).trim().toLowerCase();
}

export function uniqBy(list, keyFn) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).filter((item) => {
    const key = keyFn(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function sortByDate(list, field, direction = "asc") {
  return [...list].sort((a, b) => {
    const av = a?.[field] ? new Date(a[field]).getTime() : Number.MAX_SAFE_INTEGER;
    const bv = b?.[field] ? new Date(b[field]).getTime() : Number.MAX_SAFE_INTEGER;
    return direction === "asc" ? av - bv : bv - av;
  });
}

const PROFILE_FIELDS = [
  { key: "fullName", weight: 8 },
  { key: "university", weight: 8 },
  { key: "major", weight: 8 },
  { key: "educationLevel", weight: 8 },
  { key: "graduationYear", weight: 8 },
  { key: "status", weight: 6 },
  { key: "location", weight: 6 },
  { key: "skills", weight: 18, min: 3 },
  { key: "interests", weight: 12, min: 2 },
  { key: "careerFields", weight: 12, min: 1 },
  { key: "preferredTypes", weight: 6, min: 1 },
];

export function profileCompletion(profile) {
  const p = profile || {};
  let earned = 0;
  let total = 0;
  PROFILE_FIELDS.forEach((f) => {
    total += f.weight;
    const value = p[f.key];
    if (Array.isArray(value)) {
      if (value.length >= (f.min || 1)) earned += f.weight;
    } else if (value !== undefined && value !== null && String(value).trim() !== "") {
      earned += f.weight;
    }
  });
  return percent(earned, total);
}

export function missingProfileFields(profile) {
  const p = profile || {};
  return PROFILE_FIELDS.filter((f) => {
    const value = p[f.key];
    if (Array.isArray(value)) return value.length < (f.min || 1);
    return value === undefined || value === null || String(value).trim() === "";
  }).map((f) => f.key);
}