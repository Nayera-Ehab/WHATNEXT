// All progress values are derived from stored records. Nothing is decorative.

import { percent } from "./helpers.js";
import { goalParts } from "./sync.js";

export function tasksFor(data, filter) {
  const tasks = data?.tasks || [];
  if (!filter) return tasks;
  return tasks.filter(filter);
}

export function taskStats(data, filter) {
  const tasks = tasksFor(data, filter);
  const done = tasks.filter((t) => t.status === "Completed").length;
  return { total: tasks.length, done, open: tasks.length - done, rate: percent(done, tasks.length) };
}

export function milestoneProgress(data, milestoneId) {
  const milestone = (data?.milestones || []).find((m) => m.id === milestoneId);
  if (!milestone) return 0;
  const tasks = (data?.tasks || []).filter((t) => t.milestoneId === milestoneId);
  if (tasks.length) return percent(tasks.filter((t) => t.status === "Completed").length, tasks.length);
  return milestone.status === "Completed" ? 100 : 0;
}

export function roadmapProgress(data, roadmapId) {
  const roadmap = (data?.roadmaps || []).find((r) => r.id === roadmapId);
  if (!roadmap) return 0;
  const milestones = (data?.milestones || []).filter((m) => m.roadmapId === roadmapId);
  if (!milestones.length) return 0;
  const total = milestones.reduce((sum, m) => sum + milestoneProgress(data, m.id), 0);
  return Math.round(total / milestones.length);
}

export function goalProgress(data, goal) {
  if (!goal) return 0;
  // Every milestone counts once; tasks outside a milestone count once each.
  const { milestones, tasks, ids } = goalParts(data, goal.id);
  const values = milestones.map((m) => milestoneProgress(data, m.id))
    .concat(tasks.filter((t) => !ids.includes(t.milestoneId)).map((t) => (t.status === "Completed" ? 100 : 0)));
  if (!values.length) return goal.status === "Completed" ? 100 : 0;
  return Math.floor(values.reduce((sum, v) => sum + v, 0) / values.length);
}

export function upcomingDeadlines(data, limit = 6) {
  const items = [];
  (data?.tasks || [])
    .filter((t) => t.status !== "Completed" && t.dueDate)
    .forEach((t) => items.push({ id: t.id, kind: "Task", title: t.title, date: t.dueDate, meta: "Task" }));
  (data?.milestones || [])
    .filter((m) => m.status !== "Completed" && m.dueDate)
    .forEach((m) => items.push({ id: m.id, kind: "Milestone", title: m.title, date: m.dueDate, meta: "Milestone" }));
  (data?.applications || [])
    .filter((a) => a.followUpDate && !["Rejected", "Withdrawn", "Accepted"].includes(a.status))
    .forEach((a) => items.push({ id: a.id, kind: "Follow-up", title: `${a.position} · ${a.organization}`, date: a.followUpDate, meta: "Follow-up" }));
  (data?.goals || [])
    .filter((g) => g.status !== "Completed" && g.targetDate)
    .forEach((g) => items.push({ id: g.id, kind: "Goal", title: g.title, date: g.targetDate, meta: "Goal target" }));

  return items.sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, limit);
}

export function weeklyActivity(data) {
  const days = [];
  const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const today = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const next = new Date(d);
    next.setDate(d.getDate() + 1);
    const count = (data?.activity || []).filter((a) => {
      const at = new Date(a.at);
      return at >= d && at < next;
    }).length;
    days.push({ label: labels[d.getDay()], date: d.toISOString(), count });
  }
  return days;
}

export function focusSummary(data) {
  const sessions = (data?.focus || []).filter((s) => s.mode === "focus");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todaySessions = sessions.filter((s) => new Date(s.completedAt) >= today);
  return {
    totalSessions: sessions.length,
    totalMinutes: sessions.reduce((sum, s) => sum + (s.minutes || 0), 0),
    todaySessions: todaySessions.length,
    todayMinutes: todaySessions.reduce((sum, s) => sum + (s.minutes || 0), 0),
  };
}

export function applicationSummary(data) {
  const apps = data?.applications || [];
  const submitted = apps.filter((a) => !["Interested", "Preparing"].includes(a.status)).length;
  const active = apps.filter((a) => !["Rejected", "Withdrawn"].includes(a.status)).length;
  const accepted = apps.filter((a) => a.status === "Accepted").length;
  return { total: apps.length, submitted, active, accepted };
}

export function dashboardStats(data) {
  const goals = data?.goals || [];
  const tasks = taskStats(data);
  const milestones = data?.milestones || [];
  const completedMilestones = milestones.filter((m) => m.status === "Completed").length;
  return {
    activeGoals: goals.filter((g) => g.status === "In progress" || g.status === "Not started").length,
    completedGoals: goals.filter((g) => g.status === "Completed").length,
    totalGoals: goals.length,
    tasks,
    milestones: { total: milestones.length, completed: completedMilestones },
    applications: applicationSummary(data),
    focus: focusSummary(data),
    achievements: (data?.achievements || []).length,
    unread: (data?.notifications || []).filter((n) => !n.isRead).length,
  };
}