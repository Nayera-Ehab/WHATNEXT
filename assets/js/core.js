// Shared helpers, data loading and accounts. Demo only: browser storage is not real security.
import { getSession, getUsers, findUserByEmail, createAccount, startSession, endSession } from './wn/session.js';
import { readJSON, writeJSON } from './wn/storage.js';
import { getUserData } from './wn/store.js';

export var root = new URL('../../', import.meta.url).href;
export var page = location.pathname.split('/').pop().replace('.html', '') || 'index';
export var $ = function (s, el) { return (el || document).querySelector(s); };
export var $$ = function (s, el) { return Array.from((el || document).querySelectorAll(s)); };
export function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; });
}
export function go(path) { location.href = root + path; }
export function session() { return getSession(); }
export function data() { return getUserData(getSession().userId); }
export async function json(name) {
  var response = await fetch(root + 'data/' + name + '.json');
  if (!response.ok) throw new Error(name);
  return response.json();
}
export function image(folder, id) {
  return root + 'assets/images/source/' + folder + '-' + String(Number(id.split('-')[1])).padStart(2, '0') + '.jpg';
}
export function options(list, chosen, blank) {
  return (blank ? '<option value="">' + blank + '</option>' : '') + list.map(function (v) {
    return '<option' + (v === chosen ? ' selected' : '') + '>' + esc(v) + '</option>';
  }).join('');
}
export function field(label, name, value, type, extra) {
  return '<label class="form-field">' + label + '<input name="' + name + '" type="' + (type || 'text') + '" value="' + esc(value) + '" ' + (extra || '') + '></label>';
}
export function select(label, name, list, chosen, blank) {
  return '<label class="form-field">' + label + '<select name="' + name + '">' + options(list, chosen, blank) + '</select></label>';
}
export function panel(title, body) { return '<section class="panel"><h2>' + title + '</h2>' + body + '</section>'; }
export function empty(text, link, label) {
  return '<div class="empty-state"><p>' + text + '</p>' + (link ? '<a class="button button-primary" href="' + root + link + '">' + label + '</a>' : '') + '</div>';
}
export function bar(value) { return '<div class="progress-track"><i style="width:' + value + '%"></i></div>'; }

async function hash(password, salt) {
  var bytes = new TextEncoder().encode(salt + password);
  var digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
}
export async function setPassword(user, password) {
  var all = readJSON('whatnext:secrets', {});
  var salt = crypto.randomUUID();
  all[user.id] = { salt: salt, hash: await hash(password, salt) };
  writeJSON('whatnext:secrets', all);
}
export async function signup(name, email, password) {
  if (findUserByEmail(email)) throw new Error('An account with this email already exists.');
  if (password.length < 8) throw new Error('Use at least 8 characters.');
  var user = createAccount({ fullName: name, email: email });
  await setPassword(user, password);
}
export async function login(email, password, remember) {
  var user = findUserByEmail(email);
  var secret = user && readJSON('whatnext:secrets', {})[user.id];
  if (!secret || secret.hash !== await hash(password, secret.salt)) throw new Error('Email or password is incorrect.');
  startSession(user, remember);
}
export function currentUser() {
  var s = getSession();
  return s && getUsers().find(function (u) { return u.id === s.userId; });
}
export function logout() { endSession(); go('index.html'); }
