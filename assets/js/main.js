// Entry point: menu, sign-in forms, access control and page rendering.
import { guard, afterLogin, logout } from './auth.js';
import { choices } from './choices.js';
import { initUI } from './ui.js';
import * as C from './core.js';
import * as A from './wn/actions.js';
import { pages as journey } from './journey.js';
import { pages as work } from './work.js';
import { findUserByEmail, startSession } from './wn/session.js';

var $ = C.$;
var render = journey[C.page] || work[C.page];

function menu() {
  var toggle = $('.menu-toggle'), nav = $('[data-menu]');
  if (!toggle || !nav) return;
  var small = matchMedia('(max-width: 860px)');
  function set(open) { toggle.setAttribute('aria-expanded', open); nav.hidden = small.matches && !open; document.body.classList.toggle('drawer-open', small.matches && open); }
  document.addEventListener('click', function (e) {
    if (!document.body.classList.contains('drawer-open') || toggle.contains(e.target)) return;
    if (e.target.closest('a') || !nav.contains(e.target)) set(false);
  });
  function update() { toggle.hidden = !small.matches; set(false); }
  toggle.onclick = function () { set(toggle.getAttribute('aria-expanded') !== 'true'); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); } });
  small.addEventListener('change', update);
  update();
}

function authForm() {
  var form = $('.auth-form');
  if (!form) return;
  var status = $('.form-status', form), note = $('.form-note', form);
  if (note) note.textContent = 'Local demo account, stored only in this browser.';
  C.$$('[type=submit]', form).forEach(function (b) { b.disabled = false; });
  form.onsubmit = async function (e) {
    e.preventDefault();
    var value = function (id) { return $('#' + id, form) ? $('#' + id, form).value.trim() : ''; };
    var inputs = C.$$('input', form), passwords = inputs.filter(function (i) { return i.type === 'password'; }), email = inputs.find(function (i) { return i.type === 'email'; });
    try {
      if (passwords.length === 2 && passwords[0].value !== passwords[1].value) throw new Error('The passwords do not match.');
      if (C.page === 'signup') {
        await C.signup(value('full-name'), email.value, passwords[0].value);
        C.go('pages/auth/login.html?created=1');
      } else if (C.page === 'login') {
        var box = inputs.find(function (i) { return i.type === 'checkbox'; });
        await C.login(email.value, passwords[0].value, box && box.checked);
        afterLogin();
      } else if (C.page === 'forgot-password') {
        if (!findUserByEmail(email.value)) throw new Error('No local account uses this email.');
        sessionStorage.setItem('whatnext:reset', email.value);
        C.go('pages/auth/reset-password.html');
      } else {
        var user = findUserByEmail(sessionStorage.getItem('whatnext:reset') || '');
        if (!user) throw new Error('Start from “Forgot password” first.');
        if (passwords[0].value.length < 8) throw new Error('Use at least 8 characters.');
        await C.setPassword(user, passwords[0].value);
        sessionStorage.removeItem('whatnext:reset');
        C.go('pages/auth/login.html');
      }
    } catch (error) {
      status.textContent = error.message;
    }
  };
}

function shell() {
  var user = C.currentUser();
  var name = C.data().profile.fullName || user.fullName;
  C.$$('.sidebar-user strong, .top-user > span:not(.avatar):not([aria-hidden])').forEach(function (n) { n.textContent = name; });
  C.$$('.avatar').forEach(function (n) { n.textContent = name.split(' ').map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase(); });
  C.$$('.date-chip, .side-count').forEach(function (n) { n.remove(); });
  var out = $('.sidebar-user');
  if (out) {
    var button = document.createElement('button');
    button.className = 'side-link logout';
    button.textContent = 'Log out';
    button.title = 'Log out';
    button.onclick = logout;
    out.after(button);
  }
  if (C.page === 'dashboard') $('.page-heading h1').textContent = 'Welcome, ' + name.split(' ')[0];
}

// Unread count on the bell and in the sidebar.
function badge() {
  var n = C.data().notifications.filter(function (x) { return !x.isRead; }).length;
  C.$$('.notification-dot').forEach(function (d) { d.hidden = !n; d.textContent = n > 9 ? '9+' : n; d.parentElement.setAttribute('aria-label', 'Notifications, ' + n + ' unread'); });
}

async function start() {
  menu();
  initUI();
  if (!guard()) return;
  authForm();
  if (!render) return;
  if (!C.session() || !C.currentUser()) return C.go('pages/auth/login.html');
  var main = $('main');
  var host = document.createElement('div');
  host.className = 'view';
  if (C.page === 'onboarding') {
    $('.onboarding-form').replaceWith(host);
  } else {
    shell();
    var heading = $('.page-heading, .page-header', main);
    main.replaceChildren.apply(main, heading ? [heading, host] : [host]);
  }
  choices(main);
  host.innerHTML = '<p role="status">Loading…</p>';
  try {
    A.syncWorkspace();
    await render(host);
    if (C.page !== 'onboarding') {
      badge();
      ['click', 'submit', 'change'].forEach(function (type) { document.addEventListener(type, function () { setTimeout(badge); }); });
    }
  } catch (error) {
    console.error(error);
    host.innerHTML = C.empty('We could not load this page. Run the project with Live Server and reload.');
  }
}
start();
// Save buttons on public pages
if (!render) {
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-save]')) C.go('pages/app/discover.html');
  });
}
