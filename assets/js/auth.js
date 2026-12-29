// Who may open which page, where to go after login, and the account menu.
import * as C from './core.js';
import { endSession } from './wn/session.js';

var path = location.pathname;
var isApp = path.indexOf('/pages/app/') > -1;
var isOnboarding = path.indexOf('/pages/onboarding/') > -1;
var SAFE_NEXT = /^pages\/app\/[a-z-]+\.html(\?id=[\w-]+)?$/;

function move(to) { location.replace(C.root + to); }
function signedIn() { return Boolean(C.session() && C.currentUser()); }

export function afterLogin() {
  var next = new URLSearchParams(location.search).get('next') || sessionStorage.getItem('whatnext:next') || '';
  if (!SAFE_NEXT.test(next)) next = '';
  if (!C.data().profile.onboardingComplete) {
    sessionStorage.setItem('whatnext:next', next);
    return move('pages/onboarding/onboarding.html');
  }
  sessionStorage.removeItem('whatnext:next');
  move(next || 'pages/app/dashboard.html');
}

export function logout() {
  endSession();
  sessionStorage.removeItem('whatnext:next');
  localStorage.setItem('whatnext:logout', String(Date.now()));
  move('pages/auth/login.html?out=1');
}

function damaged() {
  for (var i = 0; i < localStorage.length; i++) {
    var key = localStorage.key(i);
    if (key.indexOf('whatnext') !== 0 || key === 'whatnext:theme') continue;
    try { JSON.parse(localStorage.getItem(key)); } catch (error) { return key; }
  }
  return '';
}

function notice(text) {
  var box = document.querySelector('.auth-form-wrap');
  if (!box) return;
  var p = document.createElement('p');
  p.className = 'notice';
  p.setAttribute('role', 'status');
  p.textContent = text;
  box.prepend(p);
}

function accountMenu() {
  var user = document.querySelector('.top-user');
  if (!user) return;
  var menu = document.createElement('div');
  menu.className = 'account-menu';
  menu.hidden = true;
  menu.innerHTML = '<a href="profile.html">My profile</a><a href="settings.html">Settings</a><button type="button">Log out</button>';
  menu.querySelector('button').onclick = logout;
  document.querySelector('.app-topbar').append(menu);
  user.setAttribute('role', 'button');
  user.setAttribute('tabindex', '0');
  user.setAttribute('aria-expanded', 'false');
  function toggle(open) { menu.hidden = !open; user.setAttribute('aria-expanded', open); }
  document.addEventListener('click', function (e) {
    if (user.contains(e.target)) { e.preventDefault(); toggle(menu.hidden); } else if (!menu.contains(e.target)) toggle(false);
  });
  user.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(menu.hidden); } };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggle(false); });
}

// Returns false when the page must not be shown.
export function guard() {
  // Back button and other tabs: check the session again.
  window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
  window.addEventListener('storage', function (e) {
    if (e.key === 'whatnext:logout' && (isApp || isOnboarding)) { endSession(); move('pages/auth/login.html?out=1'); }
  });
  if (damaged()) {
    var warn = document.createElement('p');
    warn.className = 'notice';
    warn.setAttribute('role', 'alert');
    warn.textContent = 'Some saved data in this browser is damaged, so nothing was loaded or changed. Back up or clear this site’s storage, then reload.';
    (document.querySelector('main') || document.body).replaceChildren(warn);
    return false;
  }
  var query = new URLSearchParams(location.search);
  if ((isApp || isOnboarding) && !signedIn()) {
    var next = isApp ? 'pages/app/' + path.split('/').pop() + location.search : '';
    move('pages/auth/login.html?required=1' + (next ? '&next=' + encodeURIComponent(next) : ''));
    return false;
  }
  if (signedIn()) {
    if (C.page === 'login' || C.page === 'signup') { afterLogin(); return false; }
    if (isApp && !C.data().profile.onboardingComplete) { afterLogin(); return false; }
    var start = document.querySelector('.header-actions .button');
    var login = document.querySelector('.nav-login');
    if (start) { start.textContent = 'My dashboard'; start.href = C.root + 'pages/app/dashboard.html'; }
    if (login) login.hidden = true;
    accountMenu();
  }
  if (query.get('required')) notice('Please log in to open that page.');
  if (query.get('out')) notice('You are logged out. Your data is kept.');
  if (query.get('created')) notice('Account created. Log in to continue.');
  return true;
}
