// Dashboard, tasks, applications, assessments, focus, progress, notifications and settings.
import * as C from './core.js';
import * as A from './wn/actions.js';
import * as P from './wn/progress.js';
import * as K from './wn/constants.js';
import { scoreAssessment } from './wn/assessment.js';
import { focus } from './focus.js';
import { skills } from './skills.js';
import { dashboard, tasks, applications } from './flow.js';

var $ = C.$, esc = C.esc;
function stat(label, value) { return '<article class="stat-card"><p>' + label + '</p><strong>' + value + '</strong></article>'; }
function list(items, none) { return items.length ? '<ul class="simple-list">' + items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : '<p class="muted">' + none + '</p>'; }
function stats(d) {
  var s = P.dashboardStats(d), t = P.taskStats(d);
  return '<div class="stats-grid">' + stat('Saved', d.favorites.length) + stat('Active goals', s.activeGoals) + stat('Tasks completed', t.done + ' / ' + t.total) + stat('Applications', d.applications.length) + '</div>';
}

function progress(host) {
  var d = C.data();
  host.innerHTML = stats(d) + '<div class="content-grid">' +
    C.panel('Goals', list(d.goals.map(function (g) { var v = P.goalProgress(d, g); return '<div><strong>' + esc(g.title) + ' · ' + v + '%</strong>' + C.bar(v) + '</div>'; }), 'No goals yet.')) +
    C.panel('My skills', '<div id="my-skills"></div>') +
    C.panel('Achievements', list((d.achievements || []).map(function (a) { return esc(a.label); }), 'Complete actions to unlock them.')) + '</div>';
  skills($('#my-skills'));
}
async function assessments(host) {
  var all = await C.json('assessment-questions'), d = C.data();
  host.innerHTML = '<div class="assessment-grid">' + all.map(function (a) { return '<article class="assessment-card"><h3>' + esc(a.title) + '</h3><p>' + esc(a.description) + '</p><small>' + a.questions.length + ' questions · ' + a.minutes + ' min</small><a class="text-link" href="assessment-details.html?id=' + a.id + '">Start</a></article>'; }).join('') + '</div>' +
    C.panel('Previous results', list(d.results.map(function (r) { return '<strong>' + esc(r.title) + ' · ' + r.percentage + '%</strong><span>To improve: ' + esc((r.improvements || []).join(', ') || 'none') + '</span>'; }), 'No results yet.'));
}
async function assessment(host) {
  var all = await C.json('assessment-questions');
  var a = all.find(function (x) { return x.id === new URLSearchParams(location.search).get('id'); }) || all[0];
  host.innerHTML = '<form id="quiz" class="question-card"><h2>' + esc(a.title) + '</h2><p><small>' + esc(a.disclaimer) + '</small></p>' + a.questions.map(function (q, i) { return '<fieldset><legend>' + (i + 1) + '. ' + esc(q.text) + '</legend>' + q.options.map(function (o, n) { return '<label class="answer-option"><input type="radio" name="' + q.id + '" value="' + n + '" required> ' + esc(o.text) + '</label>'; }).join('') + '</fieldset>'; }).join('') + '<button class="button button-primary">See my result</button></form>';
  $('#quiz').onsubmit = function (e) {
    e.preventDefault();
    var answers = {};
    new FormData(e.target).forEach(function (v, k) { answers[k] = Number(v); });
    var r = scoreAssessment(a, answers);
    A.saveAssessmentResult(Object.assign({ assessmentId: a.id, title: a.title }, r));
    host.innerHTML = C.panel('Result: ' + r.percentage + '%', '<p>Strengths: ' + esc(r.strengths.join(', ') || 'keep practising') + '</p><p>To improve: ' + esc(r.improvements.join(', ') || 'none') + '</p><a class="button button-primary" href="learning.html">Find courses</a> <a class="text-link" href="assessments.html">All assessments</a>');
  };
}
function notifications(host) {
  var d = C.data();
  host.innerHTML = C.panel('Notifications', '<button class="text-button" data-all="1">Mark all as read</button>' + list(d.notifications.map(function (n) { return '<div><strong>' + (n.isRead ? '' : '● ') + esc(n.title) + '</strong><small>' + esc(n.message) + '</small></div><button class="text-button" data-read="' + n.id + '">Read</button><button class="text-button" data-remove="' + n.id + '">Delete</button>'; }), 'You are all caught up.'));
  host.onclick = function (e) {
    var t = e.target.dataset;
    if (t.all) A.markAllNotificationsRead(); else if (t.read) A.markNotificationRead(t.read); else if (t.remove) A.deleteNotification(t.remove); else return;
    notifications(host);
  };
}
function settings(host) {
  var s = C.data().settings, box = function (name, label) { return '<label class="check-line"><input type="checkbox" name="' + name + '"' + (s[name] ? ' checked' : '') + '> ' + label + '</label>'; };
  host.innerHTML = C.panel('Preferences', '<form id="settings-form" class="onboarding-form">' + box('notifyDeadlines', 'Deadline reminders') + box('notifyAchievements', 'Achievement alerts') + box('notifyApplications', 'Activity alerts') + C.field('Focus minutes', 'focus', s.pomodoro.focus, 'number', 'min="1" max="90"') + '<button class="button button-primary">Save</button><p class="form-status" role="status"></p></form>') +
    C.panel('Account', '<div class="welcome-actions"><button id="logout" class="button button-secondary">Log out</button><button id="wipe" class="text-button">Reset my workspace</button></div>');
  $('#settings-form').onsubmit = function (e) {
    e.preventDefault();
    var f = e.target.elements;
    A.saveSettings({ notifyDeadlines: f.notifyDeadlines.checked, notifyAchievements: f.notifyAchievements.checked, notifyApplications: f.notifyApplications.checked, pomodoro: Object.assign({}, s.pomodoro, { focus: Number(f.focus.value) || 25 }) });
    $('.form-status').textContent = 'Saved.';
  };
  $('#logout').onclick = C.logout;
  $('#wipe').onclick = function () { if (confirm('Delete all your goals, tasks and applications?')) { A.resetWorkspace(); location.reload(); } };
}
export var pages = { dashboard: dashboard, progress: progress, tasks: tasks, applications: applications, assessments: assessments, 'assessment-details': assessment, 'focus-center': focus, notifications: notifications, settings: settings };
