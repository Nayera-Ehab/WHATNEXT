// Theme (light / dark) and collapsible sidebar, shared by every page.
var SIDE_KEY = 'whatnext:sidebar';

function save(key, value) {
  try { localStorage.setItem(key, value); } catch (error) { /* storage blocked */ }
}

function makeButton(className, label, onClick) {
  var button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', label);
  button.title = label;
  button.onclick = onClick;
  return button;
}

function themeButton() {
  var button = makeButton('ui-btn theme-toggle', 'Switch theme', function () {
    var next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    save('whatnext:theme', next);
  });
  var host = document.querySelector('.topbar-actions') || document.querySelector('.header-actions');
  if (host) {
    host.prepend(button);
  } else {
    button.classList.add('floating');
    document.body.append(button);
  }
}

function sidebarButton() {
  var bar = document.querySelector('.app-topbar');
  if (!bar) return;
  var button = makeButton('ui-btn sidebar-toggle', 'Show or hide sidebar', function () {
    var closed = document.body.classList.toggle('sidebar-collapsed');
    button.setAttribute('aria-expanded', !closed);
    save(SIDE_KEY, closed ? '1' : '0');
  });
  var closed = false;
  try { closed = localStorage.getItem(SIDE_KEY) === '1'; } catch (error) { closed = false; }
  document.body.classList.toggle('sidebar-collapsed', closed);
  button.setAttribute('aria-expanded', !closed);
  bar.prepend(button);
  var links = document.querySelectorAll('.side-link');
  for (var i = 0; i < links.length; i++) {
    links[i].title = links[i].textContent.trim();
  }
}

// Menu grouped by the user's journey, plus one line per page saying what comes next.
var GROUPS = [['Home', ['dashboard']], ['Find and apply', ['discover', 'saved', 'applications']],
  ['Prepare', ['goals', 'journey', 'tasks', 'learning', 'assessments', 'focus-center', 'progress']], ['Account', ['notifications', 'profile', 'settings']]];
var GUIDE = {
  discover: ['Compare opportunities and save the ones that suit you.', 'saved', 'Saved'],
  saved: ['Open one to check eligibility and missing skills.', 'journey', 'Your roadmap'],
  goals: ['Your targets. Each has a roadmap and tasks.', 'journey', 'Journey'],
  journey: ['Follow your milestones.', 'tasks', 'Tasks'],
  tasks: ['Open a task to edit it.', 'focus-center', 'Focus on it'],
  learning: ['Close your skill gaps.', 'assessments', 'Check yourself'],
  assessments: ['Test what you know.', 'progress', 'Progress'],
  'focus-center': ['Work on one thing without distraction.', 'tasks', 'Back to tasks'],
  progress: ['Update skills and see how far you are.', 'discover', 'Find opportunities'],
  applications: ['Keep every application up to date.', 'discover', 'Find more']
};

function organise() {
  var side = document.querySelector('.app-sidebar');
  if (!side) return;
  var links = {}, all = side.querySelectorAll('a.side-link'), i, j;
  for (i = 0; i < all.length; i++) links[all[i].getAttribute('href').replace('.html', '')] = all[i];
  var old = side.querySelectorAll('nav, .side-caption');
  var nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Workspace navigation');
  for (i = 0; i < GROUPS.length; i++) {
    var caption = document.createElement('p');
    caption.className = 'side-caption';
    caption.textContent = GROUPS[i][0];
    nav.append(caption);
    for (j = 0; j < GROUPS[i][1].length; j++) {
      if (links[GROUPS[i][1][j]]) nav.append(links[GROUPS[i][1][j]]);
    }
  }
  side.querySelector('.brand').after(nav);
  for (i = 0; i < old.length; i++) old[i].remove();

  var page = location.pathname.split('/').pop().replace('.html', '');
  var guide = GUIDE[page], main = document.querySelector('main');
  if (!guide || !main) return;
  var line = document.createElement('p');
  line.className = 'page-guide';
  line.textContent = guide[0] + ' ';
  var link = document.createElement('a');
  link.href = guide[1] + '.html';
  link.textContent = 'Next: ' + guide[2] + ' →';
  line.append(link);
  main.append(line);
}

export function initUI() {
  organise();
  themeButton();
  sidebarButton();
}
