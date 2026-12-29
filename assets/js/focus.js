// Focus timer. The end time is stored, so the count stays correct after refresh, navigation or a hidden tab.
import * as C from './core.js';
import * as A from './wn/actions.js';

var interval = null;

export function focus(host) {
  var key = 'whatnext:timer:' + C.session().userId;
  var $ = C.$;

  function read() {
    var t = null;
    try { t = JSON.parse(localStorage.getItem(key)); } catch (error) { t = null; }
    if (t && t.minutes > 0) return t;
    var m = C.data().settings.pomodoro.focus;
    return { minutes: m, left: m * 60, end: 0, state: 'idle' };
  }
  function write(t) { localStorage.setItem(key, JSON.stringify(t)); }
  function secondsLeft(t) {
    return t.state === 'running' ? Math.max(0, Math.ceil((t.end - Date.now()) / 1000)) : t.left;
  }
  function fresh(minutes, state) {
    return { minutes: minutes, left: minutes * 60, end: 0, state: state || 'idle' };
  }

  host.innerHTML = '<div class="panel focus-main"><p id="state" role="status"></p><div class="focus-timer"><strong id="clock"></strong></div>' +
    '<div class="focus-controls"><button type="button" id="main" class="button button-primary"></button>' +
    '<button type="button" id="stop" class="button button-secondary">Stop</button><button type="button" id="reset" class="button button-secondary">Reset</button></div>' +
    '<form id="length" class="timer-edit"><label for="minutes">Minutes</label><input id="minutes" type="number" min="1" max="180" required><button class="button">Set duration</button></form></div>' +
    C.panel('Sessions', '<p id="total"></p>');

  function paint(message) {
    var t = read(), left = secondsLeft(t);
    if (t.state === 'running' && !left) {
      // Save the new state first, so the session is recorded only once.
      write(fresh(t.minutes, 'done'));
      A.addFocusSession({ mode: 'focus', minutes: t.minutes });
      return paint();
    }
    var labels = { idle: 'Ready', running: 'Focusing', paused: 'Paused', stopped: 'Stopped, not recorded', done: 'Session complete' };
    $('#clock').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    $('#main').textContent = t.state === 'running' ? 'Pause' : t.state === 'paused' || t.state === 'stopped' ? 'Resume' : 'Start';
    $('#stop').disabled = t.state === 'idle' || t.state === 'done' || t.state === 'stopped';
    if (message || $('#state').dataset.state !== t.state) $('#state').textContent = message || labels[t.state];
    $('#state').dataset.state = t.state;
    var sessions = C.data().focus, total = 0, i;
    for (i = 0; i < sessions.length; i++) total += sessions[i].minutes;
    $('#total').textContent = sessions.length + ' sessions, ' + total + ' minutes';
  }

  $('#minutes').value = read().minutes;
  $('#main').onclick = function () {
    var t = read();
    if (t.state === 'running') {
      t.left = secondsLeft(t); t.state = 'paused';
    } else {
      if (t.state !== 'paused' && t.state !== 'stopped') t = fresh(t.minutes);
      t.end = Date.now() + t.left * 1000; t.state = 'running';
    }
    write(t); paint();
  };
  // Stop freezes the clock where it is, without recording. Reset restarts the clock at the full length.
  $('#stop').onclick = function () {
    var t = read();
    t.left = secondsLeft(t); t.end = 0; t.state = 'stopped';
    write(t); paint();
  };
  $('#reset').onclick = function () { write(fresh(read().minutes)); paint('Timer reset'); };
  $('#length').onsubmit = function (e) {
    e.preventDefault();
    var m = Math.round(Number($('#minutes').value));
    var old = read();
    var next = fresh(m);
    if (old.state === 'running' || old.state === 'paused' || old.state === 'stopped') {
      // Keep the time already spent.
      var spent = old.minutes * 60 - secondsLeft(old);
      next.left = Math.max(1, m * 60 - spent);
      next.state = old.state;
      next.end = old.state === 'running' ? Date.now() + next.left * 1000 : 0;
    }
    write(next); paint('Duration set to ' + m + ' minutes');
  };

  clearInterval(interval);
  interval = setInterval(function () { if (document.contains($('#clock'))) paint(); }, 500);
  paint();
}
