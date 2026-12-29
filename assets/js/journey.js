// Profile, skills, discovery, eligibility, learning, goals and roadmaps.
import * as C from './core.js';
import * as A from './wn/actions.js';
import { computeMatch, matchLabel } from './wn/matching.js';
import { checkEligibility } from './wn/eligibility.js';
import { goalProgress } from './wn/progress.js';
import * as K from './wn/constants.js';

var $ = C.$, $$ = C.$$, esc = C.esc;
var LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
var SITES = { YouTube: 'https://www.youtube.com/results?search_query=', Coursera: 'https://www.coursera.org/search?query=', Udemy: 'https://www.udemy.com/courses/search/?q=', edX: 'https://www.edx.org/search?q=', freeCodeCamp: 'https://www.freecodecamp.org/news/search?query=', 'Khan Academy': 'https://www.khanacademy.org/search?page_search_query=', 'MDN Web Docs': 'https://developer.mozilla.org/en-US/search?q=' };

function low(list) { return (list || []).map(function (s) { return s.toLowerCase(); }); }
function unique(list) { return Array.from(new Set(list)).sort(); }

function skillPicker(profile, all) {
  var names = unique(all.concat(profile.skills));
  return '<p class="muted">Tick what you can already show, pick your level, or mark it to learn.</p><div class="skill-list">' + names.map(function (name) {
    var has = profile.skills.includes(name);
    var level = (profile.skillLevels || {})[name] || 'Beginner';
    var want = (profile.learningSkills || []).includes(name);
    return '<div class="skill-row" data-name="' + esc(name) + '"><label><input type="checkbox" class="has"' + (has ? ' checked' : '') + '> ' + esc(name) + '</label><select class="level" aria-label="' + esc(name) + ' level">' + C.options(LEVELS, level) + '</select><label><input type="checkbox" class="want"' + (want ? ' checked' : '') + '> To learn</label></div>';
  }).join('') + '</div>' + C.field('Add another skill', 'newSkill', '');
}
function readSkills(form) {
  var out = { skills: [], skillLevels: {}, learningSkills: [] };
  $$('.skill-row', form).forEach(function (row) {
    var name = row.dataset.name;
    if ($('.has', row).checked) { out.skills.push(name); out.skillLevels[name] = $('.level', row).value; }
    else if ($('.want', row).checked) out.learningSkills.push(name);
  });
  var extra = form.elements.newSkill.value.trim();
  if (extra && !low(out.skills).includes(extra.toLowerCase())) { out.skills.push(extra); out.skillLevels[extra] = 'Beginner'; }
  return out;
}

async function profileForm(host, onboarding) {
  var list = await C.json('opportunities');
  var p = C.data().profile;
  var all = unique(list.flatMap(function (o) { return o.requiredSkills; }));
  host.innerHTML = '<form id="profile-form" class="onboarding-form">' +
    C.panel('About you and your education', '<div class="form-grid">' + C.field('Full name', 'fullName', p.fullName || C.currentUser().fullName, 'text', 'required') + C.field('City, country', 'location', p.location) + C.field('University', 'university', p.university) + C.field('Major', 'major', p.major) + C.select('Education level', 'educationLevel', K.EDUCATION_LEVELS, p.educationLevel, 'Choose') + C.field('Graduation year', 'graduationYear', p.graduationYear, 'number') + '</div>') +
    C.panel('Direction', '<div class="form-grid">' + C.field('Interests, separated by commas', 'interests', p.interests.join(', ')) + C.select('Career field', 'careerField', K.CAREER_FIELDS, p.careerFields[0], 'Choose') + C.select('Preferred opportunity', 'preferred', K.OPPORTUNITY_TYPES, p.preferredTypes[0], 'Any') + '</div>') +
    C.panel('My skills', skillPicker(p, all)) +
    '<button class="button button-primary">' + (onboarding ? 'Finish setup' : 'Save profile') + '</button><p class="form-status" role="status"></p></form>';
  $('#profile-form').onsubmit = function (e) {
    e.preventDefault();
    var f = e.target.elements;
    var patch = readSkills(e.target);
    ['fullName', 'location', 'university', 'major', 'educationLevel', 'graduationYear'].forEach(function (k) { patch[k] = f[k].value.trim(); });
    patch.interests = f.interests.value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    patch.careerFields = f.careerField.value ? [f.careerField.value] : [];
    patch.preferredTypes = f.preferred.value ? [f.preferred.value] : [];
    if (onboarding) {
      var labels = { location: 'city', major: 'major', educationLevel: 'education level' };
      var missing = Object.keys(labels).filter(function (k) { return !patch[k]; }).map(function (k) { return labels[k]; });
      if (!patch.careerFields.length) missing.push('career field');
      if (!patch.skills.length && !patch.learningSkills.length) missing.push('at least one skill (or one to learn)');
      if (missing.length) { $('.form-status', e.target).textContent = 'Please add: ' + missing.join(', ') + '.'; return; }
    }
    if (onboarding) { A.completeOnboarding(patch); var next = sessionStorage.getItem('whatnext:next'); sessionStorage.removeItem('whatnext:next'); C.go(next || 'pages/app/dashboard.html'); return; }
    A.saveProfile(patch);
    profileForm(host).then(function () { $('.form-status').textContent = 'Profile saved.'; });
  };
}

function card(o, d) {
  var saved = d.favorites.some(function (f) { return f.opportunityId === o.id; });
  var match = computeMatch(d.profile, o);
  return '<article class="opportunity-card"><div class="opportunity-cover"><img src="' + C.image('opp', o.id) + '" alt=""><span class="type-pill">' + esc(o.type) + '</span><button class="save-button" data-save="' + o.id + '" aria-pressed="' + saved + '" aria-label="Save ' + esc(o.title) + '">♡</button></div><div class="opportunity-body"><p class="org-line">' + esc(o.organization) + '</p><h3>' + esc(o.title) + '</h3><p class="muted">' + esc(o.location) + '</p><span class="count-pill">' + match.score + '% · ' + matchLabel(match.score) + '</span><div class="card-footer"><span>Deadline: ' + (o.deadline || 'Rolling') + '</span><a class="text-link" href="opportunity-details.html?id=' + o.id + '">View details</a></div></div></article>';
}
function onSave(host, redraw) {
  host.addEventListener('click', function (e) {
    var b = e.target.closest('[data-save]');
    if (b) { A.toggleFavorite(b.dataset.save); redraw(); }
  });
}

async function discover(host, savedOnly) {
  var list = await C.json('opportunities');
  host.innerHTML = '<div class="search-panel"><div class="filter-row">' + C.field('Search', 'q', '', 'search') + C.select('Type', 'type', unique(list.map(function (o) { return o.type; })), '', 'All types') + C.select('Work mode', 'mode', unique(list.map(function (o) { return o.workMode; })), '', 'Any') + C.select('Eligibility', 'fit', ['Eligible only'], '', 'Any') + '</div></div><p id="count" role="status"></p><div class="opportunity-grid" id="results"></div>';
  function draw() {
    var d = C.data();
    var q = $('[name=q]', host).value.toLowerCase(), type = $('[name=type]', host).value, mode = $('[name=mode]', host).value, fit = $('[name=fit]', host).value;
    var shown = list.filter(function (o) {
      if (savedOnly && !d.favorites.some(function (f) { return f.opportunityId === o.id; })) return false;
      if (q && !(o.title + o.organization + o.location + o.requiredSkills.join(' ')).toLowerCase().includes(q)) return false;
      if (type && o.type !== type) return false;
      if (mode && o.workMode !== mode) return false;
      return !fit || checkEligibility(d.profile, o).status === 'eligible';
    }).sort(function (a, b) { return computeMatch(d.profile, b).score - computeMatch(d.profile, a).score; });
    $('#count').textContent = shown.length + ' opportunities, best match first';
    $('#results').innerHTML = shown.map(function (o) { return card(o, d); }).join('') || C.empty('Nothing here yet.');
  }
  host.oninput = draw;
  onSave(host, draw);
  draw();
}

async function details(host) {
  var list = await C.json('opportunities'), courses = await C.json('learning-resources'), templates = await C.json('roadmap-templates');
  var id = new URLSearchParams(location.search).get('id');
  var o = list.find(function (x) { return x.id === id; });
  if (!o) { host.innerHTML = C.empty('Opportunity not found.', 'pages/app/discover.html', 'Browse opportunities'); return; }
  function draw() {
    var d = C.data(), match = computeMatch(d.profile, o), check = checkEligibility(d.profile, o);
    var mine = low(d.profile.skills);
    var missing = o.requiredSkills.filter(function (s) { return !mine.includes(s.toLowerCase()); });
    var related = courses.filter(function (c) { return low(missing).includes(c.skill.toLowerCase()); });
    var saved = d.favorites.some(function (f) { return f.opportunityId === o.id; });
    var applied = d.applications.some(function (a) { return a.opportunityId === o.id; });
    var goal = d.goals.some(function (g) { return g.opportunityId === o.id; });
    var items = function (l) { return '<ul class="simple-list">' + l.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; };
    host.innerHTML = C.panel(esc(o.title), '<img class="detail-image" src="' + C.image('opp', o.id) + '" alt=""><p>' + esc(o.organization) + ' · ' + esc(o.location) + ' · ' + esc(o.workMode) + ' · Deadline: ' + (o.deadline || 'Rolling') + '</p><p>' + esc(o.description) + '</p><div class="welcome-actions"><button class="button button-secondary" data-save="' + o.id + '">' + (saved ? 'Saved ✓' : 'Save') + '</button><button class="button button-primary" id="apply"' + (applied ? ' disabled' : '') + '>' + (applied ? 'In your applications' : 'Track application') + '</button><button class="button button-secondary" id="plan"' + (goal ? ' disabled' : '') + '>' + (goal ? 'Goal created' : 'Build my roadmap') + '</button></div><p><small>Demo listing. ' + esc(o.applicationInstructions) + '</small></p>') +
      '<div class="content-grid">' + C.panel('Eligibility', '<p>' + esc(check.summary) + '</p>' + items(check.checks.map(function (c) { return '<strong>' + esc(c.label) + ': ' + c.state + '</strong><span>' + esc(c.detail) + '</span>'; }))) +
      C.panel('Match ' + match.score + '% and skill gaps', C.bar(match.score) + items(o.requiredSkills.map(function (s) { var has = mine.includes(s.toLowerCase()); return '<strong>' + (has ? '✓ ' : '✗ ') + esc(s) + '</strong><span>' + (has ? esc((d.profile.skillLevels || {})[s] || 'You have this') : 'Missing') + '</span>'; })) + '<a class="text-link" href="profile.html">Update my skills</a>') +
      C.panel('Requirements', items(o.requirements.map(esc))) +
      C.panel('Learn the missing skills', related.length ? items(related.map(function (c) { return '<a href="' + esc(c.url) + '" target="_blank" rel="noopener">' + esc(c.title) + '</a><span>' + esc(c.skill) + '</span>'; })) : '<p>No listed course for these. <a href="learning.html">Search a learning site</a>.</p>') + '</div>';
    var apply = $('#apply'), plan = $('#plan');
    apply.onclick = function () { A.addApplication({ opportunityId: o.id, position: o.title, organization: o.organization }); draw(); };
    plan.onclick = function () {
      // Another tab may already have built this plan.
      if (C.data().goals.some(function (g) { return g.opportunityId === o.id; })) return C.go('pages/app/journey.html');
      A.addGoal({ title: 'Prepare for ' + o.title, opportunityId: o.id, targetDate: o.deadline });
      var newGoal = C.data().goals[0];
      var template = templates.find(function (t) { return t.field === o.field; });
      // Milestones are added once, below, each with its task.
      A.addRoadmap(newGoal.id, Object.assign({}, template || { title: o.title + ' preparation' }, { milestones: [] }));
      var map = C.data().roadmaps[0];
      var steps = missing.map(function (s) { return { title: 'Learn ' + s }; }).concat(template ? template.milestones : [{ title: 'Prepare your application' }]);
      var created = steps.map(function (step) {
        A.addMilestone(map.id, step);
        return C.data().milestones.at(-1);
      });
      // New tasks go to the top of the list, so add them last step first.
      created.reverse().forEach(function (ms) { if (!A.relinkTask(o.id, ms.title, newGoal.id, ms.id)) A.addTask({ title: ms.title, milestoneId: ms.id, goalId: newGoal.id }); });
      C.go('pages/app/journey.html');
    };
  }
  onSave(host, draw);
  draw();
}

async function learning(host) {
  var courses = await C.json('learning-resources');
  var category = 'All';
  host.innerHTML = C.panel('Choose where to learn', '<form id="finder" class="site-finder">' + C.select('Website', 'site', Object.keys(SITES)) + C.field('What do you want to learn?', 'topic', '', 'search', 'required') + '<button class="button button-primary">Search on this site</button></form>') + '<div class="learning-categories">' + ['All'].concat(unique(courses.map(function (c) { return c.category; }))).map(function (c) { return '<button data-category="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div><div class="resource-grid" id="courses"></div>';
  function draw() {
    var d = C.data(), done = d.learning.completed || d.learning.completedIds || [];
    var want = low(d.profile.learningSkills);
    $$('[data-category]', host).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.category === category); });
    $('#courses').innerHTML = courses.filter(function (c) { return category === 'All' || c.category === category; })
      .sort(function (a, b) { return want.includes(b.skill.toLowerCase()) - want.includes(a.skill.toLowerCase()); })
      .map(function (c) { return '<article class="resource-card"><img src="' + C.image('res', c.id) + '" alt=""><p>' + esc(c.skill) + (want.includes(c.skill.toLowerCase()) ? ' · on your list' : '') + '</p><h3>' + esc(c.title) + '</h3><a href="' + esc(c.url) + '" target="_blank" rel="noopener">Open course</a><button class="text-button" data-done="' + c.id + '">' + (done.includes(c.id) ? 'Completed ✓' : 'Mark completed') + '</button></article>'; }).join('');
  }
  host.onclick = function (e) {
    if (e.target.dataset.category) category = e.target.dataset.category;
    else if (e.target.dataset.done) A.toggleLearningResource(e.target.dataset.done);
    else return;
    draw();
  };
  $('#finder').onsubmit = function (e) {
    e.preventDefault();
    window.open(SITES[e.target.elements.site.value] + encodeURIComponent(e.target.elements.topic.value), '_blank', 'noopener');
  };
  draw();
}

function askDelete(id, redraw) {
  var box = document.createElement('dialog');
  box.className = 'panel';
  box.setAttribute('aria-label', 'Delete goal');
  box.innerHTML = '<h2>Delete this goal?</h2><p>Its roadmap and milestones are removed. Choose what happens to its tasks. Kept tasks move to “No goal”.</p><form method="dialog" class="welcome-actions"><button class="button button-primary" value="all">Delete goal and its tasks</button><button class="button button-secondary" value="goal">Delete goal only</button><button class="button button-secondary" value="" autofocus>Cancel</button></form>';
  box.addEventListener('close', function () {
    if (box.returnValue) { A.deleteGoal(id, box.returnValue === 'all'); redraw(); }
    box.remove();
  });
  document.body.append(box);
  box.showModal();
}
function goals(host, roadmapView) {
  var d = C.data();
  var cards = d.goals.map(function (g) {
    var percent = goalProgress(d, g);
    var map = d.roadmaps.find(function (r) { return r.goalId === g.id; });
    var steps = !roadmapView ? '' : '<ul class="task-list">' + d.milestones.filter(function (m) { return map && m.roadmapId === map.id; }).map(function (m) { return '<li><label><input type="checkbox" data-step="' + m.id + '"' + (m.status === 'Completed' ? ' checked' : '') + '> ' + esc(m.title) + '</label></li>'; }).join('') + '</ul>';
    return '<article class="panel"><h2>' + esc(g.title) + '</h2><p>' + percent + '% complete' + (g.status === 'Completed' ? ' · Completed' : '') + (g.targetDate ? ' · target ' + g.targetDate : '') + '</p>' + C.bar(percent) + steps + '<div class="welcome-actions">' + (roadmapView ? '' : '<a class="text-link" href="journey.html">View roadmap</a>') + '<button class="text-button" data-delete="' + g.id + '">Delete</button></div></article>';
  }).join('');
  var form = roadmapView ? '' : C.panel('New goal', '<form id="goal-form" class="form-grid">' + C.field('Goal', 'title', '', 'text', 'required') + C.field('Target date', 'date', '', 'date') + '<button class="button button-primary">Create goal</button></form>');
  host.innerHTML = form + (cards || C.empty('No goals yet. Open an opportunity and choose “Build my roadmap”.', 'pages/app/discover.html', 'Discover opportunities'));
  if ($('#goal-form')) $('#goal-form').onsubmit = function (e) { e.preventDefault(); A.addGoal({ title: e.target.elements.title.value, targetDate: e.target.elements.date.value }); goals(host, roadmapView); };
  host.onclick = function (e) {
    var t = e.target;
    if (t.dataset.delete) return askDelete(t.dataset.delete, function () { goals(host, roadmapView); });
    if (t.dataset.step) A.updateMilestone(t.dataset.step, { status: t.checked ? 'Completed' : 'Not started' });
    else return;
    goals(host, roadmapView);
  };
}

export var pages = {
  onboarding: function (host) { return profileForm(host, true); },
  profile: function (host) { return profileForm(host, false); },
  discover: function (host) { return discover(host, false); },
  saved: function (host) { return discover(host, true); },
  'opportunity-details': details, learning: learning,
  goals: function (host) { goals(host, false); },
  journey: function (host) { goals(host, true); }
};
