// Dashboard, tasks and applications: everything is edited where it is shown.
import * as C from './core.js';
import * as A from './wn/actions.js';
import * as P from './wn/progress.js';
import * as K from './wn/constants.js';

var esc = C.esc;

function goalOptions(d, chosen) {
  var html = '<option value="">No goal</option>';
  for (var i = 0; i < d.goals.length; i++) {
    html += '<option value="' + d.goals[i].id + '"' + (d.goals[i].id === chosen ? ' selected' : '') + '>' + esc(d.goals[i].title) + '</option>';
  }
  return html;
}
function values(form) {
  var out = {};
  for (var i = 0; i < form.elements.length; i++) {
    if (form.elements[i].name) out[form.elements[i].name] = form.elements[i].value.trim();
  }
  return out;
}
function input(label, name, value, type, extra) {
  return '<label>' + label + '<input name="' + name + '" type="' + (type || 'text') + '" value="' + esc(value || '') + '" ' + (extra || '') + '></label>';
}
function choose(label, name, list, chosen) {
  return '<label>' + label + '<select name="' + name + '">' + C.options(list, chosen) + '</select></label>';
}

function taskFields(d, t) {
  return input('Task', 'title', t.title, 'text', 'required') + input('Due date', 'dueDate', t.dueDate, 'date') +
    choose('Priority', 'priority', K.PRIORITIES, t.priority || 'Medium') + choose('Status', 'status', K.TASK_STATUSES, t.status || 'To Do') +
    '<label>Goal<select name="goalId">' + goalOptions(d, t.goalId) + '</select></label>' + input('Notes', 'description', t.description);
}
export function tasks(host, message) {
  var d = C.data(), rows = '', i, t;
  for (i = 0; i < d.tasks.length; i++) {
    t = d.tasks[i];
    rows += '<details class="item"><summary><strong>' + esc(t.title) + '</strong><span>' + esc(t.status + (t.dueDate ? ' · due ' + t.dueDate : '')) + '</span></summary>' +
      '<form class="form-grid" data-id="' + t.id + '">' + taskFields(d, t) + '<button class="button button-primary">Save changes</button><button type="button" class="button" data-remove="' + t.id + '">Delete</button></form></details>';
  }
  host.innerHTML = '<p role="status">' + (message || '') + '</p>' +
    C.panel('My tasks', rows || '<p class="muted">No tasks yet. Add your first one below.</p>') +
    C.panel('Add a task', '<form class="form-grid" data-id="">' + taskFields(d, {}) + '<button class="button button-primary">Add task</button></form>');
  host.onsubmit = function (e) {
    e.preventDefault();
    var v = values(e.target), id = e.target.dataset.id;
    v.goalId = v.goalId || null;
    if (id) A.updateTask(id, v); else A.addTask(v);
    tasks(host, id ? 'Task saved.' : 'Task added.');
  };
  host.onclick = function (e) {
    var id = e.target.dataset.remove;
    if (id && confirm('Delete this task?')) { A.deleteTask(id); tasks(host, 'Task deleted.'); }
  };
}

function appFields(a) {
  return input('Position', 'position', a.position, 'text', 'required') + input('Organization', 'organization', a.organization, 'text', 'required') +
    choose('Status', 'status', K.APPLICATION_STATUSES, a.status || K.APPLICATION_STATUSES[0]) + input('Applied on', 'appliedAt', a.appliedAt, 'date') +
    input('Follow up on', 'followUpDate', a.followUpDate, 'date') + input('Notes', 'notes', a.notes);
}
export function applications(host, message) {
  var d = C.data(), rows = '', i, a;
  for (i = 0; i < d.applications.length; i++) {
    a = d.applications[i];
    rows += '<details class="item"><summary><strong>' + esc(a.position) + ' · ' + esc(a.organization) + '</strong><span>' + esc(a.status) + '</span></summary>' +
      '<form class="form-grid" data-id="' + a.id + '">' + appFields(a) + '<button class="button button-primary">Save changes</button><button type="button" class="button" data-remove="' + a.id + '">Delete</button></form></details>';
  }
  host.innerHTML = '<p role="status">' + (message || '') + '</p>' +
    C.panel('Application tracker', rows || '<p class="muted">Nothing tracked yet. <a href="discover.html">Find an opportunity</a> or add one below.</p>') +
    C.panel('Add an application', '<form class="form-grid" data-id="">' + appFields({}) + '<button class="button button-primary">Add application</button></form>');
  host.onsubmit = function (e) {
    e.preventDefault();
    var v = values(e.target), id = e.target.dataset.id;
    if (id) A.updateApplication(id, v); else A.addApplication(v);
    applications(host, id ? 'Application saved.' : 'Application added.');
  };
  host.onclick = function (e) {
    var id = e.target.dataset.remove;
    if (id && confirm('Delete this application?')) { A.deleteApplication(id); applications(host, 'Application deleted.'); }
  };
}

function nextStep(d, open) {
  if (!d.profile.skills.length) return ['Add your skills', 'Matching and eligibility depend on them.', 'profile.html'];
  if (!d.favorites.length && !d.applications.length) return ['Find an opportunity', 'Save one that fits you.', 'discover.html'];
  if (!d.goals.length) return ['Build your roadmap', 'Open a saved opportunity and turn it into a plan.', 'saved.html'];
  if (open.length) return ['Continue: ' + open[0].title, 'This is your next open task.', 'tasks.html'];
  if (!d.applications.length) return ['Track an application', 'Record where you have applied.', 'applications.html'];
  return ['Review your progress', 'See what has changed.', 'progress.html'];
}
function card(title, items, none, href, link) {
  var body = items.length ? '<ul class="simple-list">' + items.join('') + '</ul>' : '<p class="muted">' + none + '</p>';
  return C.panel(title, body + '<a class="text-link" href="' + href + '">' + link + '</a>');
}
export function dashboard(host) {
  var d = C.data();
  var open = d.tasks.filter(function (t) { return t.status !== 'Completed'; });
  var step = nextStep(d, open);
  var line = function (a, b) { return '<li><strong>' + esc(a) + '</strong><span>' + esc(b) + '</span></li>'; };
  host.innerHTML = '<section class="panel next-step"><div><p class="eyebrow">Your next step</p><h2>' + esc(step[0]) + '</h2><p>' + step[1] + '</p></div><a class="button button-primary" href="' + step[2] + '">Continue</a></section>' +
    '<div class="content-grid">' +
    card('Goals', d.goals.slice(0, 4).map(function (g) { return line(g.title, P.goalProgress(d, g) + '%'); }), 'No goals yet.', 'goals.html', 'Manage goals') +
    card('Open tasks', open.slice(0, 4).map(function (t) { return line(t.title, t.dueDate || ''); }), 'No open tasks.', 'tasks.html', 'All tasks') +
    card('Skills in progress', (d.profile.learningSkills || []).slice(0, 4).map(function (s) { return line(s, (d.profile.developingSkills || []).indexOf(s) > -1 ? 'Developing' : 'To learn'); }), 'Nothing marked to learn.', 'progress.html', 'Manage skills') +
    card('Applications', d.applications.slice(0, 4).map(function (a) { return line(a.position, a.status); }), 'None yet.', 'applications.html', 'Track applications') +
    '</div>';
}
