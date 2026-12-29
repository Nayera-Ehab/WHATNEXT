// Demo authentication. Nothing sensitive is stored: there is no password field
// on a demo account at all, and the session is a browser-only simulation.

import { readJSON, writeJSON, removeKey, readSessionJSON, writeSessionJSON, removeSessionKey } from "./storage.js";
import { STORAGE_KEYS, DEMO_EMAIL } from "./constants.js";
import { uid } from "./helpers.js";

export function getUsers() {
  const users = readJSON(STORAGE_KEYS.users, []);
  return Array.isArray(users) ? users.filter((u) => u && typeof u.email === "string") : [];
}

export function findUserByEmail(email) {
  const target = String(email || "").trim().toLowerCase();
  return getUsers().find((u) => u.email.toLowerCase() === target) || null;
}

export function createAccount({ fullName, email }) {
  const users = getUsers();
  const user = {
    id: uid("user"),
    fullName: String(fullName).trim(),
    email: String(email).trim().toLowerCase(),
    createdAt: new Date().toISOString(),
  };
  writeJSON(STORAGE_KEYS.users, [...users, user]);
  return user;
}

export function ensureDemoAccount() {
  const existing = findUserByEmail(DEMO_EMAIL);
  if (existing) return existing;
  const users = getUsers();
  const user = {
    id: "user-demo",
    fullName: "Yara Hassan",
    email: DEMO_EMAIL,
    createdAt: new Date().toISOString(),
    isDemo: true,
  };
  writeJSON(STORAGE_KEYS.users, [...users, user]);
  return user;
}

export function getSession() {
  const session = readSessionJSON(STORAGE_KEYS.session, null);
  if (session && session.userId) return session;

  const rememberedId = readJSON(STORAGE_KEYS.remember, null);
  if (rememberedId) {
    const user = getUsers().find((u) => u.id === rememberedId);
    if (user) {
      const restored = { userId: user.id, email: user.email, startedAt: new Date().toISOString() };
      writeSessionJSON(STORAGE_KEYS.session, restored);
      return restored;
    }
    removeKey(STORAGE_KEYS.remember);
  }
  return null;
}

export function currentUser() {
  const session = getSession();
  if (!session) return null;
  return getUsers().find((u) => u.id === session.userId) || null;
}

export function startSession(user, remember = false) {
  const session = { userId: user.id, email: user.email, startedAt: new Date().toISOString() };
  writeSessionJSON(STORAGE_KEYS.session, session);
  if (remember) writeJSON(STORAGE_KEYS.remember, user.id);
  else removeKey(STORAGE_KEYS.remember);
  return session;
}

export function endSession() {
  removeSessionKey(STORAGE_KEYS.session);
  removeKey(STORAGE_KEYS.remember);
}

export { DEMO_EMAIL };