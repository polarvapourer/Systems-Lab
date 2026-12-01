import {mixedTest, retry, mark, totals, courses} from './exit-engine.js?v=8bae69c283';
import {esc} from './diagrams.js';

const root = document.getElementById('exit-test');
const key = 'systems-lab-exit-practice-v1';
const titles = new Map(courses.map(c => [c.week, c.name]));
let state = {};
let saveFailed = false;
try {
  const stored = JSON.parse(localStorage.getItem(key));
  if (stored?.full?.questions?.length && stored.full.answers) state = stored;
} catch { /* Practice also works without storage. */ }
let active = state.focus === 'target' && state.target ? 'target' : 'full';
let screen = !state[active] ? 'start' : state[active].submitted ? 'result' : 'question';
let position = state[active]?.position ?? 0;

function persist() {
  state.focus = active;
  try { localStorage.setItem(key, JSON.stringify(state)); }
  catch { saveFailed = true; }
  document.getElementById('save-warning').hidden = !saveFailed;
}
function btn(action, label, primary = false) {
  return '<button type="button" data-action="' + action + '" class="' + (primary ? 'primary' : 'secondary') + '">' + esc(label) + '</button>';
}
function lesson(week, section, label) {
  return '<a href="./?week=' + Number(week) + '&amp;section=' + (Number(section) + 1) + '#guide">' + esc(label) + '</a>';
}
function progress(test) {
  return test.questions.map((q,i) => {
    const rows = mark(q,test.answers[i]);
    if (rows.every(r => r.chosen !== null)) return 'Answered';
    return rows.some(r => r.chosen !== null) ? 'Partial' : 'Unanswered';
  });
}
function statusPanel(test) {
  const states = progress(test);
  return '<aside class="panel panelbody jump"><h2>Questions</h2><p id="answer-count"></p><div class="jump-grid">' +
    states.map((_,i) => '<button type="button" data-jump="' + i + '"' + (i === position ? ' aria-current="step"' : '') + '></button>').join('') +
    '</div><p class="jump-key">✓ Answered &nbsp; · &nbsp; ◐ Partial</p>' + btn('check','Review and submit') + (active === 'target' ? '<p>' + btn('full','View original mixed result') + '</p>' : '') + '</aside>';
}
function refreshCounts() {
  const states = progress(state[active]);
  document.getElementById('answer-count').textContent = states.filter(s => s === 'Answered').length + ' of ' + states.length + ' answered';
  root.querySelectorAll('[data-jump]').forEach((el,i) => {
    el.textContent = String(i + 1) + (states[i] === 'Answered' ? ' ✓' : states[i] === 'Partial' ? ' ◐' : '');
    el.setAttribute('aria-label','Question ' + (i + 1) + ', ' + states[i]);
  });
}
const option = (value, label, chosen) => '<option value="' + esc(value) + '"' + (chosen ? ' selected' : '') + '>' + esc(label) + '</option>';
function controls(q, answer) {
  if (q.format === 'select') {
    return '<div class="paper-given">' + q.data.map(d => '<p>' + esc(d) + '</p>').join('') + '</div><label class="select-answer">Choose one answer <select data-input="select">' +
      option('','Choose…', answer == null) + q.choices.map(v => option(v, v, answer === v)).join('') + '</select></label>';
  }
  const ticks = q.format === 'ticks';
  return '<fieldset><legend>' + (ticks ? 'Tick every statement supported by the scenario.' : 'Decide whether each statement is true.') + '</legend>' +
    q.statements.map(row => {
      const i = row.index;
      if (ticks) return '<label class="tick-row"><input type="checkbox" data-input="ticks" value="' + i + '"' +
        (answer?.includes(i) ? ' checked' : '') + '><span>' + esc(row.text) + '</span></label>';
      return '<label class="decision">' + esc(row.text) + '<select data-input="rows" data-row="' + i + '">' +
        option('', 'Choose…', answer?.[i] == null) + option('yes','Yes',answer?.[i] === true) + option('no','No',answer?.[i] === false) + '</select></label>';
    }).join('') + '</fieldset>';
}
function question(test) {
  const q = test.questions[position];
  return '<div class="workspace"><section class="panel"><div class="panelhead"><span class="smallcap">' + (active === 'target' ? 'Targeted retry' : 'Mixed test') +
    ' · ' + (position+1) + ' of ' + test.questions.length + '</span></div><div class="panelbody"><h2 tabindex="-1">Week ' + q.week + ' · ' + esc(titles.get(q.week)) +
    '</h2><p class="stem">' + esc(q.stem) + '</p>' + controls(q,test.answers[position]) + '<div class="actions">' +
    (position ? btn('prev','Previous') : '') + (position < test.questions.length-1 ? btn('next','Next question',true) : btn('check','Review and submit',true)) +
    '</div></div></section>' + statusPanel(test) + '</div>';
}
function checkPage(test) {
  const groups = totals(test);
  const skipped = groups.reduce((sum,g) => sum + g.skipped,0);
  const remaining = progress(test).findIndex(s => s !== 'Answered');
  return '<section class="panel panelbody"><h2 tabindex="-1">Ready to submit?</h2><p>' +
    (skipped ? skipped + ' unanswered decision' + (skipped === 1 ? '' : 's') + ' will score zero. You can return to these before submitting.' : 'You have answered every question.') +
    '</p><div class="actions">' + btn('submit','Submit and see feedback',true) +
    (remaining >= 0 ? btn('missing','Go to first unfinished question') : '') + btn('back','Back to test') + '</div></section>';
}
const display = v => v === null ? 'Unanswered' : v === true ? 'Yes' : v === false ? 'No' : String(v);
function detail(q, answer, i) {
  const rows = mark(q,answer);
  const right = rows.filter(r => r.correct).length;
  return '<details class="feedback"' + (right === rows.length ? '' : ' open') + '><summary>Question ' + (i+1) + ' · ' + esc(q.title ?? titles.get(q.week)) +
    ' (' + right + '/' + rows.length + ')</summary><p>' + esc(q.stem) + '</p>' +
    (q.data ? '<div class="paper-given">' + q.data.map(d => '<p>' + esc(d) + '</p>').join('') + '</div>' : '') +
    rows.map(r => '<div class="review-row"><strong>' + esc(r.text ?? r.skill) + '</strong><p>' +
      (r.correct ? 'Correct' : r.chosen === null ? 'Skipped' : 'Incorrect') + ' · Your answer: ' + esc(display(r.chosen)) + ' · Expected: ' + esc(display(r.expected)) +
      '</p><p>' + esc(r.why) + '</p>' + (!r.correct && q.tip ? '<p>' + esc(q.tip) + '</p>' : '') +
      (!r.correct ? lesson(q.week,r.section,'Review ' + r.skill) : '') + '</div>').join('') + '</details>';
}
function result(test) {
  const topics = totals(test);
  const count = topics.reduce((n,t) => n+t.right+t.missed+t.skipped,0);
  const right = topics.reduce((n,t) => n+t.right,0);
  const targets = topics.filter(t => t.missed + t.skipped).sort((a,b) => b.missed+b.skipped-a.missed-a.skipped);
  return '<section class="panel panelbody"><h2 tabindex="-1">' + (active === 'target' ? 'Targeted retry' : 'Mixed test') + ' results</h2><p class="score">' +
    right + ' / ' + count + ' <small>(' + Math.round(100 * right / count) + '%)</small></p><p>' +
    (targets.length ? 'Start with ' + esc(titles.get(targets[0].week)) + '. Your worked answers below link to the relevant guide sections.' : 'You answered every decision correctly in this attempt.') +
    '</p><div class="actions">' + (targets.length ? btn('retry','Retry missed and skipped skills',true) : '') + btn('new','Start a new mixed test') +
    (active === 'target' ? btn('full','View original mixed result') : state.target ? btn('target','Open latest targeted retry') : '') +
    '</div><h3>Topic breakdown</h3><div class="table-scroll"><table><thead><tr><th>Topic</th><th>Correct</th><th>Incorrect</th><th>Skipped</th></tr></thead><tbody>' +
    topics.map(t => '<tr><th scope="row"><a href="#week-' + t.week + '">' + esc(titles.get(t.week)) + '</a></th><td>' + t.right + '</td><td>' + t.missed + '</td><td>' + t.skipped + '</td></tr>').join('') +
    '</tbody></table></div></section>' + topics.map(t => '<section class="panel panelbody review-week" id="week-' + t.week + '"><h2>Week ' + t.week + ' · ' + esc(titles.get(t.week)) +
    '</h2>' + test.questions.map((q,i) => q.week === t.week ? detail(q,test.answers[i],i) : '').join('') + '</section>').join('');
}
function render(moveFocus = true) {
  const test = state[active];
  if (screen === 'start') root.innerHTML = '<section class="panel panelbody"><h2>Try a mixed test</h2><p>Work through 20 questions, two per teaching week in the workbook. Choose answers from dropdowns, tick all correct statements and complete Yes/No rows. The test is untimed.</p><p>Each dropdown or statement is worth one practice mark. On a tick-box question, leaving a false statement unticked earns its mark once you select an answer. Leaving the whole question blank scores zero.</p><p>After submission, see your score by topic, read the working and retry the skills you missed.</p>' + btn('new','Start mixed test',true) + '</section>';
  if (screen === 'question') {root.innerHTML = question(test); refreshCounts();}
  if (screen === 'check') root.innerHTML = checkPage(test);
  if (screen === 'result') root.innerHTML = result(test);
  if (moveFocus) root.querySelector('h2[tabindex]')?.focus();
}
function openAttempt(which) {
  active = which;
  const test = state[active];
  screen = test.submitted ? 'result' : 'question';
  position = test.position ?? 0;
}
root.addEventListener('change', e => {
  const input = e.target;
  if (!input.dataset.input || screen !== 'question') return;
  const answers = state[active].answers;
  if (input.dataset.input === 'select') answers[position] = input.value;
  if (input.dataset.input === 'ticks') answers[position] = [...root.querySelectorAll('input:checked')].map(el => Number(el.value));
  if (input.dataset.input === 'rows') {
    const rows = answers[position] ?? {};
    if (input.value === '') delete rows[input.dataset.row];
    else rows[input.dataset.row] = input.value === 'yes';
    answers[position] = rows;
  }
  persist();
  refreshCounts();
});
root.addEventListener('click', e => {
  const button = e.target.closest('button');
  if (!button) return;
  const test = state[active];
  const action = button.dataset.action;
  if (button.dataset.jump !== undefined) position = Number(button.dataset.jump);
  else if (action === 'new') {state = {full:mixedTest()}; openAttempt('full');}
  else if (action === 'retry') {state.target = retry(test); openAttempt('target');}
  else if (action === 'full' || action === 'target') openAttempt(action);
  else if (action === 'next') position++;
  else if (action === 'prev') position--;
  else if (action === 'check') screen = 'check';
  else if (action === 'back') screen = 'question';
  else if (action === 'missing') {position = progress(test).findIndex(s => s !== 'Answered'); screen = 'question';}
  else if (action === 'submit') {test.submitted = true; screen = 'result';}
  else return;
  state[active].position = position;
  persist();
  render();
});
render(false);
