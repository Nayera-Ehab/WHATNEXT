// Skills managed in place: level, "to learn", "developing" and "developed".
import * as C from './core.js';
import * as A from './wn/actions.js';

var LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export function skills(box) {
  var p = C.data().profile;
  var levels = p.skillLevels || {}, learning = p.learningSkills || [];
  var developing = p.developingSkills || [], developed = p.developedSkills || [];
  var rows = '', i, name;
  for (i = 0; i < p.skills.length; i++) {
    name = p.skills[i];
    rows += '<li><strong>' + C.esc(name) + '</strong><small>' + (developed.indexOf(name) > -1 ? 'Developed here' : 'Have') + '</small>' +
      '<select aria-label="Level of ' + C.esc(name) + '" data-level="' + C.esc(name) + '">' + C.options(LEVELS, levels[name] || 'Beginner') + '</select></li>';
  }
  for (i = 0; i < learning.length; i++) {
    name = learning[i];
    if (p.skills.indexOf(name) > -1) continue;
    var busy = developing.indexOf(name) > -1;
    rows += '<li><strong>' + C.esc(name) + '</strong><small>' + (busy ? 'Developing' : 'To learn') + '</small><button type="button" class="button button-small" data-' +
      (busy ? 'done' : 'start') + '="' + C.esc(name) + '">' + (busy ? 'Mark as developed' : 'Start learning') + '</button></li>';
  }
  box.innerHTML = rows ? '<ul class="simple-list">' + rows + '</ul>' : '<p class="muted">Add skills in your profile.</p>';

  box.onchange = function (e) {
    var skill = e.target.dataset.level;
    if (!skill) return;
    levels[skill] = e.target.value;
    A.saveProfile({ skillLevels: levels });
  };
  box.onclick = function (e) {
    var start = e.target.dataset.start, done = e.target.dataset.done;
    if (start) {
      A.saveProfile({ developingSkills: developing.concat(start) });
    } else if (done) {
      levels[done] = 'Beginner';
      A.saveProfile({
        skills: p.skills.concat(done),
        skillLevels: levels,
        learningSkills: learning.filter(function (s) { return s !== done; }),
        developingSkills: developing.filter(function (s) { return s !== done; }),
        developedSkills: developed.concat(done)
      });
    } else {
      return;
    }
    skills(box);
  };
}
