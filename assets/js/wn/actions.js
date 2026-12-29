// Every write in the app funnels through these functions so relationships stay
// consistent (deleting a goal never leaves a dangling roadmap or milestone).

import { commit, getUserData } from "./store.js";
import { getSession } from "./session.js";
import { uid, todayISO, profileCompletion } from "./helpers.js";
import { syncCompletion, goalParts } from "./sync.js";
import { finalize, logActivity, pushNotification } from "./rules.js";

function draftOf() {
  const session = getSession();
  if (!session) return null;
  const current = getUserData(session.userId);
  if (!current) return null;
  return { userId: session.userId, draft: JSON.parse(JSON.stringify(current)) };
}

function persist({ userId, draft }, activity) {
  if (activity) logActivity(draft, activity.type, activity.label);
  syncCompletion(draft);
  const newly = finalize(draft);
  commit(userId, draft);
  return { data: draft, unlocked: newly };
}

/* ---------------------------------- profile --------------------------------- */

export function saveProfile(patch) {
  const ctx = draftOf();
  if (!ctx) return null;
  ctx.draft.profile = { ...ctx.draft.profile, ...patch };
  return persist(ctx);
}

export function saveSettings(patch) {
  const ctx = draftOf();
  if (!ctx) return null;
  ctx.draft.settings = { ...ctx.draft.settings, ...patch };
  return persist(ctx);
}

export function completeOnboarding(patch) {
  const ctx = draftOf();
  if (!ctx) return null;
  ctx.draft.profile = { ...ctx.draft.profile, ...patch, onboardingComplete: true };
  return persist(ctx, { type: "onboarding", label: "Completed onboarding" });
}

/* ----------------------------------- goals ---------------------------------- */

export function addGoal(goal) {
  const ctx = draftOf();
  if (!ctx) return null;
  const record = {
    id: uid("goal"),
    title: goal.title,
    description: goal.description || "",
    category: goal.category || "Career",
    priority: goal.priority || "Medium",
    targetDate: goal.targetDate || "",
    status: goal.status || "Not started",
    opportunityId: goal.opportunityId || null,
    roadmapId: null,
    createdAt: todayISO(),
  };
  ctx.draft.goals.unshift(record);
  const result = persist(ctx, { type: "goal", label: `Created goal “${record.title}”` });
  return { ...result, goal: record };
}

export function updateGoal(id, patch) {
  const ctx = draftOf();
  if (!ctx) return null;
  const goal = ctx.draft.goals.find((g) => g.id === id);
  if (!goal) return null;
  Object.assign(goal, patch);
  if (patch.status === "Completed" && ctx.draft.settings?.notifyApplications !== false) {
    pushNotification(ctx.draft, { title: "Goal completed", message: `“${goal.title}” is marked complete.`, type: "goal", dedupeKey: `goal-done:${goal.id}` });
  }
  return persist(ctx, { type: "goal", label: `Updated goal “${goal.title}”` });
}

export function deleteGoal(id, withTasks = false) {
  const ctx = draftOf();
  if (!ctx) return null;
  const d = ctx.draft;
  const goal = d.goals.find((g) => g.id === id);
  if (!goal) return null;
  const { maps, milestones, tasks, ids } = goalParts(d, id);
  const own = tasks.map((t) => t.id);
  if (withTasks) d.tasks = d.tasks.filter((t) => !own.includes(t.id));
  else d.tasks.forEach((t) => {
    if (!own.includes(t.id)) return;
    // Remember the plan step, so rebuilding the plan reuses this task.
    const step = milestones.find((m) => m.id === t.milestoneId);
    if (step && goal.opportunityId) t.releasedFrom = { opportunityId: goal.opportunityId, step: step.title };
    t.goalId = null;
    t.milestoneId = null;
  });
  d.goals = d.goals.filter((g) => g.id !== id);
  d.roadmaps = d.roadmaps.filter((r) => !maps.includes(r.id));
  d.milestones = d.milestones.filter((m) => !ids.includes(m.id));
  d.applications.forEach((x) => { if (x.goalId === id) x.goalId = null; });
  return persist(ctx, { type: "goal", label: `Deleted goal “${goal.title}”` });
}

// Put a task that was kept after deleting a goal back into the rebuilt plan.
export function relinkTask(opportunityId, step, goalId, milestoneId) {
  const ctx = draftOf();
  if (!ctx) return false;
  const task = ctx.draft.tasks.find((t) => !t.goalId && !t.milestoneId && t.releasedFrom?.opportunityId === opportunityId && t.releasedFrom.step === step);
  if (!task) return false;
  Object.assign(task, { goalId, milestoneId });
  delete task.releasedFrom;
  persist(ctx);
  return true;
}

// Run on page load. Data saved before this rule: a ticked milestone counts as done work.
export function syncWorkspace() {
  const ctx = draftOf();
  if (!ctx) return;
  const d = ctx.draft;
  const before = JSON.stringify(d);
  if (!d.syncVersion) {
    d.tasks.forEach((t) => {
      if (d.milestones.some((m) => m.id === t.milestoneId && m.status === "Completed")) t.status = "Completed";
    });
    d.syncVersion = 1;
  }
  syncCompletion(d);
  if (JSON.stringify(d) !== before) persist(ctx);
}

/* --------------------------------- roadmaps --------------------------------- */

export function addRoadmap(goalId, roadmap) {
  const ctx = draftOf();
  if (!ctx) return null;
  const record = {
    id: uid("rm"),
    goalId,
    title: roadmap.title,
    description: roadmap.description || "",
    durationWeeks: roadmap.durationWeeks || "",
    templateId: roadmap.templateId || null,
    createdAt: todayISO(),
  };
  ctx.draft.roadmaps.unshift(record);
  const goal = ctx.draft.goals.find((g) => g.id === goalId);
  if (goal) {
    goal.roadmapId = record.id;
    if (goal.status === "Not started") goal.status = "In progress";
  }
  (roadmap.milestones || []).forEach((milestone, index) => {
    ctx.draft.milestones.push({
      id: uid("ms"),
      roadmapId: record.id,
      title: milestone.title,
      description: milestone.description || "",
      dueDate: milestone.dueDate || "",
      status: "Not started",
      order: index,
    });
  });
  const result = persist(ctx, { type: "roadmap", label: `Created roadmap “${record.title}”` });
  return { ...result, roadmap: record };
}

export function updateRoadmap(id, patch) {
  const ctx = draftOf();
  if (!ctx) return null;
  const roadmap = ctx.draft.roadmaps.find((r) => r.id === id);
  if (!roadmap) return null;
  Object.assign(roadmap, patch);
  return persist(ctx);
}

export function deleteRoadmap(id) {
  const ctx = draftOf();
  if (!ctx) return null;
  const roadmap = ctx.draft.roadmaps.find((r) => r.id === id);
  const milestoneIds = ctx.draft.milestones.filter((m) => m.roadmapId === id).map((m) => m.id);
  ctx.draft.roadmaps = ctx.draft.roadmaps.filter((r) => r.id !== id);
  ctx.draft.milestones = ctx.draft.milestones.filter((m) => m.roadmapId !== id);
  ctx.draft.tasks = ctx.draft.tasks.map((t) => (milestoneIds.includes(t.milestoneId) ? { ...t, milestoneId: null } : t));
  ctx.draft.goals = ctx.draft.goals.map((g) => (g.roadmapId === id ? { ...g, roadmapId: null } : g));
  return persist(ctx, { type: "roadmap", label: `Deleted roadmap “${roadmap?.title || ""}”` });
}

/* -------------------------------- milestones -------------------------------- */

export function addMilestone(roadmapId, milestone) {
  const ctx = draftOf();
  if (!ctx) return null;
  const siblings = ctx.draft.milestones.filter((m) => m.roadmapId === roadmapId);
  ctx.draft.milestones.push({
    id: uid("ms"),
    roadmapId,
    title: milestone.title,
    description: milestone.description || "",
    dueDate: milestone.dueDate || "",
    status: "Not started",
    order: siblings.length,
  });
  return persist(ctx, { type: "milestone", label: `Added milestone “${milestone.title}”` });
}

export function updateMilestone(id, patch) {
  const ctx = draftOf();
  if (!ctx) return null;
  const milestone = ctx.draft.milestones.find((m) => m.id === id);
  if (!milestone) return null;
  Object.assign(milestone, patch);
  if (patch.status) {
    ctx.draft.tasks.forEach((t) => {
      if (t.milestoneId === id) t.status = patch.status === "Completed" ? "Completed" : "To Do";
    });
  }
  if (patch.status === "Completed") {
    pushNotification(ctx.draft, { title: "Milestone completed", message: `“${milestone.title}” is done.`, type: "milestone", dedupeKey: `ms-done:${milestone.id}` });
  }
  return persist(ctx, { type: "milestone", label: patch.status === "Completed" ? `Completed milestone “${milestone.title}”` : `Updated milestone “${milestone.title}”` });
}

export function deleteMilestone(id) {
  const ctx = draftOf();
  if (!ctx) return null;
  const milestone = ctx.draft.milestones.find((m) => m.id === id);
  ctx.draft.milestones = ctx.draft.milestones.filter((m) => m.id !== id);
  ctx.draft.tasks = ctx.draft.tasks.map((t) => (t.milestoneId === id ? { ...t, milestoneId: null } : t));
  return persist(ctx, { type: "milestone", label: `Deleted milestone “${milestone?.title || ""}”` });
}

/* ---------------------------------- tasks ----------------------------------- */

export function addTask(task) {
  const ctx = draftOf();
  if (!ctx) return null;
  const record = {
    id: uid("task"),
    title: task.title,
    description: task.description || "",
    priority: task.priority || "Medium",
    status: task.status || "To Do",
    dueDate: task.dueDate || "",
    goalId: task.goalId || null,
    milestoneId: task.milestoneId || null,
    createdAt: todayISO(),
  };
  ctx.draft.tasks.unshift(record);
  return persist(ctx, { type: "task", label: `Added task “${record.title}”` });
}

export function updateTask(id, patch) {
  const ctx = draftOf();
  if (!ctx) return null;
  const task = ctx.draft.tasks.find((t) => t.id === id);
  if (!task) return null;
  const wasComplete = task.status === "Completed";
  Object.assign(task, patch);
  // Moving a task to another goal takes it out of the old goal's milestone.
  const step = ctx.draft.milestones.find((m) => m.id === task.milestoneId);
  const map = step && ctx.draft.roadmaps.find((r) => r.id === step.roadmapId);
  if ("goalId" in patch && map && map.goalId !== task.goalId) task.milestoneId = null;
  const activity = patch.status === "Completed" && !wasComplete ? { type: "task", label: `Completed task “${task.title}”` } : null;
  return persist(ctx, activity);
}

export function deleteTask(id) {
  const ctx = draftOf();
  if (!ctx) return null;
  const task = ctx.draft.tasks.find((t) => t.id === id);
  ctx.draft.tasks = ctx.draft.tasks.filter((t) => t.id !== id);
  return persist(ctx, { type: "task", label: `Deleted task “${task?.title || ""}”` });
}

/* -------------------------------- favorites --------------------------------- */

export function toggleFavorite(opportunityId) {
  const ctx = draftOf();
  if (!ctx) return null;
  const existing = ctx.draft.favorites.find((f) => f.opportunityId === opportunityId);
  if (existing) {
    ctx.draft.favorites = ctx.draft.favorites.filter((f) => f.opportunityId !== opportunityId);
    const result = persist(ctx);
    return { ...result, saved: false };
  }
  ctx.draft.favorites.unshift({ id: uid("fav"), opportunityId, createdAt: todayISO() });
  const result = persist(ctx, { type: "favorite", label: "Saved an opportunity" });
  return { ...result, saved: true };
}

/* ------------------------------- applications -------------------------------- */

export function addApplication(application) {
  const ctx = draftOf();
  if (!ctx) return null;
  const record = {
    id: uid("app"),
    opportunityId: application.opportunityId || null,
    goalId: application.goalId || null,
    organization: application.organization || "",
    position: application.position || "",
    status: application.status || "Interested",
    appliedAt: application.appliedAt || "",
    followUpDate: application.followUpDate || "",
    notes: application.notes || "",
    history: [{ status: application.status || "Interested", at: todayISO() }],
    createdAt: todayISO(),
  };
  ctx.draft.applications.unshift(record);
  const result = persist(ctx, { type: "application", label: `Added application: ${record.position}` });
  return { ...result, application: record };
}

export function updateApplication(id, patch) {
  const ctx = draftOf();
  if (!ctx) return null;
  const app = ctx.draft.applications.find((a) => a.id === id);
  if (!app) return null;
  if (patch.status && patch.status !== app.status) {
    app.history = [...(app.history || []), { status: patch.status, at: todayISO() }];
    if (ctx.draft.settings?.notifyApplications !== false) {
      pushNotification(ctx.draft, {
        title: "Application status changed",
        message: `${app.position} at ${app.organization} is now “${patch.status}”.`,
        type: "application",
        dedupeKey: `app-status:${app.id}:${patch.status}:${Date.now()}`,
      });
    }
  }
  Object.assign(app, patch);
  return persist(ctx, { type: "application", label: `Updated application: ${app.position}` });
}

export function deleteApplication(id) {
  const ctx = draftOf();
  if (!ctx) return null;
  const app = ctx.draft.applications.find((a) => a.id === id);
  ctx.draft.applications = ctx.draft.applications.filter((a) => a.id !== id);
  return persist(ctx, { type: "application", label: `Deleted application: ${app?.position || ""}` });
}

/* ------------------------------- assessments -------------------------------- */

export function saveAssessmentResult(result) {
  const ctx = draftOf();
  if (!ctx) return null;
  const record = { id: uid("res"), ...result, completedAt: todayISO() };
  ctx.draft.results.unshift(record);
  if (ctx.draft.settings?.notifyApplications !== false) {
    pushNotification(ctx.draft, {
      title: "Assessment completed",
      message: `${record.title} scored ${record.percentage}%.`,
      type: "assessment",
      dedupeKey: `res:${record.id}`,
    });
  }
  const saved = persist(ctx, { type: "assessment", label: `Completed ${record.title}` });
  return { ...saved, result: record };
}

/* ---------------------------------- focus ----------------------------------- */

export function addFocusSession(session) {
  const ctx = draftOf();
  if (!ctx) return null;
  const record = { id: uid("focus"), ...session, completedAt: todayISO() };
  ctx.draft.focus.unshift(record);
  if (record.mode === "focus" && ctx.draft.settings?.notifyApplications !== false) {
    pushNotification(ctx.draft, {
      title: "Focus session complete",
      message: `${record.minutes} minutes of deep work recorded.`,
      type: "focus",
      dedupeKey: `focus:${record.id}`,
    });
  }
  const saved = persist(ctx, { type: "focus", label: `Focus session: ${record.minutes} min` });
  return { ...saved, session: record };
}

/* -------------------------------- learning ---------------------------------- */

export function toggleLearningResource(resourceId) {
  const ctx = draftOf();
  if (!ctx) return null;
  const completed = ctx.draft.learning.completed || [];
  const has = completed.includes(resourceId);
  ctx.draft.learning.completed = has ? completed.filter((id) => id !== resourceId) : [...completed, resourceId];
  return persist(ctx, has ? null : { type: "learning", label: "Completed a learning resource" });
}

/* ------------------------------ notifications ------------------------------- */

export function markNotificationRead(id) {
  const ctx = draftOf();
  if (!ctx) return null;
  ctx.draft.notifications = ctx.draft.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n));
  return persist(ctx);
}

export function markAllNotificationsRead() {
  const ctx = draftOf();
  if (!ctx) return null;
  ctx.draft.notifications = ctx.draft.notifications.map((n) => ({ ...n, isRead: true }));
  return persist(ctx);
}

export function deleteNotification(id) {
  const ctx = draftOf();
  if (!ctx) return null;
  ctx.draft.notifications = ctx.draft.notifications.filter((n) => n.id !== id);
  return persist(ctx);
}

/* ---------------------------------- reset ----------------------------------- */

export function resetWorkspace() {
  const ctx = draftOf();
  if (!ctx) return null;
  const profile = { ...ctx.draft.profile };
  const empty = {
    profile,
    settings: ctx.draft.settings,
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
  commit(ctx.userId, empty);
  return empty;
}

export { profileCompletion };