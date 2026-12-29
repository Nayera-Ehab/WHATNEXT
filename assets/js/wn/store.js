// The single source of truth for a user's local workspace data.
// Every module reads through getUserData() and writes through commit().

import { readJSON, writeJSON } from "./storage.js";
import { getSession } from "./session.js";
import { STORAGE_KEYS } from "./constants.js";

const listeners = new Set();
let cache = null;

export function subscribeStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      /* a broken listener must not break a save */
    }
  });
}

export function emptyData() {
  return {
    profile: {
      fullName: "",
      email: "",
      university: "",
      major: "",
      educationLevel: "",
      graduationYear: "",
      status: "",
      location: "",
      bio: "",
      skills: [],
      interests: [],
      careerFields: [],
      preferredTypes: [],
      onboardingComplete: false,
      onboardingStep: 0,
    },
    settings: {
      theme: "light",
      language: "en",
      notifyDeadlines: true,
      notifyAchievements: true,
      notifyApplications: true,
      pomodoro: { focus: 25, short: 5, long: 15, roundsBeforeLong: 4 },
    },
    goals: [],
    roadmaps: [],
    milestones: [],
    tasks: [],
    applications: [],
    favorites: [],
    results: [],
    notifications: [],
    achievements: [],
    focus: [],
    learning: { completed: [] },
    activity: [],
  };
}

const ARRAY_KEYS = ["goals", "roadmaps", "milestones", "tasks", "applications", "favorites", "results", "notifications", "achievements", "focus", "activity"];

export function loadData(userId) {
  const base = emptyData();
  const raw = readJSON(STORAGE_KEYS.dataPrefix + userId, null);
  if (!raw || typeof raw !== "object") return base;

  const merged = {
    ...base,
    ...raw,
    profile: { ...base.profile, ...(raw.profile && typeof raw.profile === "object" ? raw.profile : {}) },
    settings: {
      ...base.settings,
      ...(raw.settings && typeof raw.settings === "object" ? raw.settings : {}),
      pomodoro: { ...base.settings.pomodoro, ...(raw.settings?.pomodoro || {}) },
    },
    learning: {
      ...base.learning,
      ...(raw.learning && typeof raw.learning === "object" ? raw.learning : {}),
    },
  };

  ARRAY_KEYS.forEach((key) => {
    merged[key] = Array.isArray(raw[key]) ? raw[key] : [];
  });
  merged.learning.completed = Array.isArray(merged.learning.completed) ? merged.learning.completed : [];
  ["skills", "interests", "careerFields", "preferredTypes"].forEach((key) => {
    merged.profile[key] = Array.isArray(merged.profile[key]) ? merged.profile[key] : [];
  });

  return merged;
}

export function getUserData(userId) {
  if (!userId) return null;
  if (cache && cache.userId === userId) return cache.data;
  const data = loadData(userId);
  cache = { userId, data };
  return data;
}

export function commit(userId, data) {
  cache = { userId, data };
  writeJSON(STORAGE_KEYS.dataPrefix + userId, data);
  notify();
}

export function invalidateCache() {
  cache = null;
  notify();
}

