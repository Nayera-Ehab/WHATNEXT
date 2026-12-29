// One rule for completion: tasks drive milestones, and both drive the goal.
import { pushNotification } from "./rules.js";

export function goalParts(data, goalId) {
  const maps = data.roadmaps.filter((r) => r.goalId === goalId).map((r) => r.id);
  const milestones = data.milestones.filter((m) => maps.includes(m.roadmapId));
  const ids = milestones.map((m) => m.id);
  // Each task appears once, even if it is linked to both the goal and a milestone.
  const tasks = data.tasks.filter((t) => t.goalId === goalId || ids.includes(t.milestoneId));
  return { maps, milestones, tasks, ids };
}

export function syncCompletion(d) {
  d.milestones.forEach((m) => {
    const tasks = d.tasks.filter((t) => t.milestoneId === m.id);
    if (!tasks.length) return;
    const done = tasks.filter((t) => t.status === "Completed").length;
    m.status = done === tasks.length ? "Completed" : done ? "In progress" : "Not started";
  });
  d.goals.forEach((g) => {
    const { milestones, tasks } = goalParts(d, g.id);
    const items = [...milestones, ...tasks];
    if (!items.length) return;
    if (items.every((x) => x.status === "Completed")) {
      if (g.status !== "Completed" && d.settings?.notifyApplications !== false) {
        pushNotification(d, { title: "Goal completed", message: `“${g.title}” is complete.`, type: "goal", dedupeKey: `goal-done:${g.id}` });
      }
      g.status = "Completed";
    } else if (g.status === "Completed" || items.some((x) => x.status !== "Not started" && x.status !== "To Do")) {
      g.status = "In progress";
    }
  });
}
