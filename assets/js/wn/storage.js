// Centralised storage utility: every read/write in the app goes through here,
// so malformed or missing browser data can never crash a page.

const PREFIX = "whatnext:";
const canUse = () => typeof window !== "undefined";

function safeParse(raw, fallback) {
  if (raw === null || raw === undefined) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch {
    return fallback;
  }
}

export function readJSON(key, fallback = null) {
  if (!canUse()) return fallback;
  try {
    return safeParse(window.localStorage.getItem(PREFIX + key), fallback);
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value) {
  if (!canUse()) return false;
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key) {
  if (!canUse()) return;
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}

export function readSessionJSON(key, fallback = null) {
  if (!canUse()) return fallback;
  try {
    return safeParse(window.sessionStorage.getItem(PREFIX + key), fallback);
  } catch {
    return fallback;
  }
}

export function writeSessionJSON(key, value) {
  if (!canUse()) return false;
  try {
    window.sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeSessionKey(key) {
  if (!canUse()) return;
  try {
    window.sessionStorage.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}

export function clearAllAppData() {
  if (!canUse()) return;
  try {
    Object.keys(window.localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => window.localStorage.removeItem(k));
    Object.keys(window.sessionStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => window.sessionStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}