// Ready-made choices for the profile form, with "Other" for typing your own.
var LISTS = {
  location: ['Cairo, Egypt', 'Giza, Egypt', 'Alexandria, Egypt', 'Assiut, Egypt', 'Sohag, Egypt', 'Minya, Egypt', 'Mansoura, Egypt', 'Tanta, Egypt'],
  university: ['Assiut University', 'Cairo University', 'Ain Shams University', 'Alexandria University', 'Mansoura University', 'Sohag University', 'Minia University', 'Helwan University'],
  major: ['Computer Science', 'Information Systems', 'Information Technology', 'Artificial Intelligence', 'Engineering', 'Business', 'Design'],
  graduationYear: ['2023', '2024', '2025', '2026', '2027', '2028', '2029', '2030']
};
var INTERESTS = ['Software Development', 'Artificial Intelligence', 'Data & Analytics', 'Cybersecurity', 'Design', 'Engineering', 'Business', 'Research'];

function pick(input, list) {
  var select = document.createElement('select');
  select.setAttribute('aria-label', input.name);
  select.add(new Option('Choose', ''));
  for (var i = 0; i < list.length; i++) select.add(new Option(list[i]));
  select.add(new Option('Other…', '__other'));
  var custom = input.value !== '' && list.indexOf(input.value) === -1;
  select.value = custom ? '__other' : input.value;
  input.hidden = !custom;
  input.placeholder = 'Type yours';
  select.onchange = function () {
    var other = select.value === '__other';
    input.hidden = !other;
    input.value = other ? '' : select.value;
    if (other) input.focus();
  };
  input.before(select);
}

function interests(input) {
  var chosen = input.value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  var own = chosen.filter(function (s) { return INTERESTS.indexOf(s) === -1; });
  var box = document.createElement('span');
  box.className = 'chips';
  var other = document.createElement('input');
  other.value = own.join(', ');
  other.placeholder = 'Type yours, separated by commas';
  other.setAttribute('aria-label', 'Other interests');
  function sync() {
    var values = Array.from(box.querySelectorAll('input[data-interest]:checked')).map(function (c) { return c.value; });
    if (!other.hidden && other.value.trim()) values.push(other.value.trim());
    input.value = values.join(', ');
  }
  INTERESTS.concat('Other…').forEach(function (name) {
    var label = document.createElement('label');
    var check = document.createElement('input');
    check.type = 'checkbox';
    check.value = name;
    if (name === 'Other…') {
      check.checked = own.length > 0;
      check.onchange = function () { other.hidden = !check.checked; sync(); if (check.checked) other.focus(); };
    } else {
      check.dataset.interest = '1';
      check.checked = chosen.indexOf(name) > -1;
      check.onchange = sync;
    }
    label.append(check, ' ' + name);
    box.append(label);
  });
  other.hidden = own.length === 0;
  other.oninput = sync;
  input.type = 'hidden';
  input.parentElement.after(box, other);
  input.parentElement.firstChild.textContent = 'Interests';
}

export function choices(root) {
  function apply() {
    var form = root.querySelector('#profile-form');
    if (!form || form.dataset.choices) return;
    form.dataset.choices = '1';
    Object.keys(LISTS).forEach(function (name) { if (form.elements[name]) pick(form.elements[name], LISTS[name]); });
    if (form.elements.interests) interests(form.elements.interests);
  }
  new MutationObserver(apply).observe(root, { childList: true, subtree: true });
  apply();
}
