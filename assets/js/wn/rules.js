// Rule-based achievements and notification generation. Both run on every commit
// so a user can never receive an achievement they did not actually earn.

import { ACHIEVEMENTS } from "./constants.js";
import { uid, daysUntil, profileCompletion } from "./helpers.js";

export function pushNotification(draft, { title, message, type = "info", dedupeKey }) {
  if (!draft?.notifications) return;
  if (dedupeKey && draft.notifications.some((n) => n.dedupeKey === dedupeKey)) return;
  draft.notifications.unshift({
    id: uid("ntf"),
    title,
    message,
    type,
    isRead: false,
    dedupeKey: dedupeKey || null,
    createdAt: new Date().toISOString(),
  });
  draft.notifications = draft.notifications.slice(0, 60);
}

export function logActivity(draft, type, label) {
  if (!draft?.activity) return;
  draft.activity.unshift({ id: uid("act"), type, label, at: new Date().toISOString() });
  draft.activity = draft.activity.slice(0, 200);
}

const RULES = {
  first_goal: (d) => (d.goals || []).length >= 1,
  first_task: (d) => (d.tasks || []).filter((t) => t.status === "Completed").length >= 1,
  five_tasks: (d) => (d.tasks || []).filter((t) => t.status === "Completed").length >= 5,
  first_roadmap: (d) => (d.roadmaps || []).length >= 1,
  first_application: (d) => (d.applications || []).length >= 1,
  first_assessment: (d) => (d.results || []).length >= 1,
  seven_focus: (d) => (d.focus || []).filter((s) => s.mode === "focus").length >= 7,
  goal_completed: (d) => (d.goals || []).some((g) => g.status === "Completed"),
  profile_complete: (d) => profileCompletion(d.profile) >= 100,
  first_favorite: (d) => (d.favorites || []).length >= 1,
};

export function evaluateAchievements(draft) {
  if (!draft) return [];
  const unlocked = new Set((draft.achievements || []).map((a) => a.achievementType));
  const newly = [];

  ACHIEVEMENTS.forEach((achievement) => {
    if (unlocked.has(achievement.type)) return;
    const rule = RULES[achievement.type];
    if (!rule || !rule(draft)) return;
    const record = {
      id: uid("ach"),
      achievementType: achievement.type,
      label: achievement.label,
      unlockedAt: new Date().toISOString(),
    };
    draft.achievements = [...(draft.achievements || []), record];
    newly.push(record);
    if (draft.settings?.notifyAchievements !== false) {
      pushNotification(draft, {
        title: `Achievement unlocked: ${achievement.label}`,
        message: achievement.description,
        type: "achievement",
        dedupeKey: `ach:${achievement.type}`,
      });
    }
  });

  return newly;
}

export function syncDueNotifications(draft) {
  if (!draft || draft.settings?.notifyDeadlines === false) return;

  (draft.tasks || [])
    .filter((t) => t.status !== "Completed" && t.dueDate)
    .forEach((task) => {
      const days = daysUntil(task.dueDate);
      if (days === null) return;
      if (days < 0) {
        pushNotification(draft, {
          title: "Task overdue",
          message: `“${task.title}” is ${Math.abs(days)} day(s) past its due date.`,
          type: "deadline",
          dedupeKey: `overdue:${task.id}`,
        });
      } else if (days <= 2) {
        pushNotification(draft, {
          title: days === 0 ? "Task due today" : `Task due in ${days} day(s)`,
          message: `“${task.title}” needs attention.`,
          type: "deadline",
          dedupeKey: `due:${task.id}:${task.dueDate}`,
        });
      }
    });

  (draft.applications || [])
    .filter((a) => a.followUpDate && !["Rejected", "Withdrawn"].includes(a.status))
    .forEach((app) => {
      const days = daysUntil(app.followUpDate);
      if (days !== null && days <= 2) {
        pushNotification(draft, {
          title: days < 0 ? "Follow-up overdue" : "Follow-up due soon",
          message: `${app.position} at ${app.organization}${days < 0 ? ` was due ${Math.abs(days)} day(s) ago` : " is due within two days"}.`,
          type: "application",
          dedupeKey: `followup:${app.id}:${app.followUpDate}`,
        });
      }
    });
}

export function finalize(draft) {
  syncDueNotifications(draft);
  const newly = evaluateAchievements(draft);
  return newly;
}