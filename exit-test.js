import {newAttemptId,saveRecord} from './attempt-store.js?v=cff0e60d88';
import {mixedTest, retry, mark, totals, courses, sections} from './exit-engine.js?v=cb552b868b';
import {esc} from './diagrams.js?v=9475838f34';

if (window.self !== window.top) throw new Error('Open Systems-Lab in its own tab.');

const root = document.getElementById('exit-test');
const key = 'systems-lab-exit-practice-v1';
const standardMinutes = 120;
const timer = document.getElementById('exam-clock');
const timerBar = document.getElementById('exam-timing');
let clockInterval;
const titles = new Map(courses.map(c => [c.week, c.name]));
let state = {};
let saveFailed = false;
try {
  const stored = JSON.parse(localStorage.getItem(key));
  if (stored?.full?.questions?.length && stored.full.answers) state = stored;
} catch { /* Practice also works without storage. */ }
let active = state.focus === 'target' && state.target ? 'target' : 'full';
let screen = !state[active] ? 'start' : state[active].submitted ? 'result' : state[active].pausedMs != null ? 'paused' : 'question';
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
function duration(ms) {
  const sec=Math.floor(Math.max(0,ms)/1000);
  return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map((x,i)=>i?String(x).padStart(2,'0'):x).join(':');
}
function timeTaken(test) {
  if(test.elapsedMs != null) return 'Time taken · '+duration(test.elapsedMs);
  return '';
}
function finish(test, expired=false) {
  test.submitted=true;
  test.expired=expired;
  if(test.allowanceMs != null) test.elapsedMs=test.allowanceMs-Math.max(0,test.deadline-(expired?test.deadline:Date.now()));
  else if(test.startedAt && !test.deadline) test.elapsedMs=Date.now()-test.startedAt;
  screen='result';
  recordExam(test,active);
}
function recordExam(test,kind) {
  if(!test) return;
  test.attemptId ??= newAttemptId();
  const rows=test.submitted?test.questions.map((q,i)=>{
    const checked=mark(q,test.answers[i]);
    const details=[q.stem,...(q.data??[]),...checked.map(r=>(r.text??r.skill)+' · Your answer: '+display(r.chosen)+' · Expected: '+display(r.expected)+' · '+r.why)];
    return {label:'Q'+(i+1)+' · '+(q.title??titles.get(q.week))+' · '+checked.filter(r=>r.correct).length+'/'+checked.length,details};
  }):[];
  const all=test.questions.flatMap((q,i)=>mark(q,test.answers[i]));
  const outcome=test.submitted?(test.expired?'Time expired':'Submitted')+' · '+all.filter(r=>r.correct).length+'/'+all.length:
    test.pausedMs != null?'Paused · '+duration(test.pausedMs)+' remaining':'In progress';
  saveRecord('exit-'+test.attemptId,{kind:'paper',source:'Exit exam practice',title:kind==='target'?'Targeted retry':'Practice exit test',
    date:test.startedAt??null,result:[outcome,timeTaken(test)].filter(Boolean).join(' · '),rows});
}
function startControls() {
  return '<form id="start-exam"><label for="exam-minutes">Time allowance in minutes</label> ' +
    '<input id="exam-minutes" name="minutes" type="number" min="1" max="240" required step="1" value="120" aria-describedby="extra-time">' +
    '<p id="extra-time">The standard exam lasts two hours. If you have extra time, enter your total allowance before starting.</p>' +
    '<label class="tick-row"><input type="checkbox" name="immediate">Revision mode · check each completed question for immediate feedback. Checking locks that answer.</label>' +
    '<button class="primary" type="submit">Start timed exam</button></form>';
}
function expireIfDue() {
  const test = state[active];
  if (!test?.deadline || test.submitted || Date.now() < test.deadline) return false;
  finish(test,true);
  persist();
  render();
  return true;
}
function updateClock() {
  if (!state[active]?.deadline || state[active].submitted || expireIfDue()) return;
  const seconds = Math.ceil((state[active].deadline - Date.now()) / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  timer.textContent = hours + ':' + String(minutes).padStart(2,'0') + ':' + String(seconds % 60).padStart(2,'0');
}
function showClock() {
  clearInterval(clockInterval);
  const test = state[active];
  timerBar.hidden = !test?.deadline || test.submitted;
  if (timerBar.hidden) return;
  if (expireIfDue()) return;
  updateClock();
  clockInterval = setInterval(updateClock, 500);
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
    states.map((_,i) => (active==='full' && test.questions[i].group != null && (i===0 || test.questions[i-1].group!==test.questions[i].group)?'<strong class="jump-group">'+esc(sections[test.questions[i].group])+'</strong>':'')+'<button type="button" data-jump="' + i + '"' + (i === position ? ' aria-current="step"' : '') + '></button>').join('') +
    '</div><p class="jump-key">✓ Answered &nbsp; · &nbsp; ◐ Partial</p>' + btn('check','Review and submit') + (active === 'target' ? '<p>' + btn('full','View original mixed result') + '</p>' : '') + '</aside>';
}
function refreshCounts() {
  const states = progress(state[active]);
  document.getElementById('answer-count').textContent = states.filter(s => s === 'Answered').length + ' of ' + states.length + ' answered';
  root.querySelectorAll('[data-jump]').forEach((el,i) => {
    const flag=state[active].flags?.[i]===true;
    el.textContent = (flag?'⚑ ':'') + String(i + 1) + (states[i] === 'Answered' ? ' ✓' : states[i] === 'Partial' ? ' ◐' : '');
    el.setAttribute('aria-label','Question ' + (i + 1) + ', ' + states[i]+(flag?', flagged':''));
  });
}
const option = (value, label, chosen) => '<option value="' + esc(value) + '"' + (chosen ? ' selected' : '') + '>' + esc(label) + '</option>';
function controls(q, answer) {
  if (q.format === 'parts') {
    const data=q.data.map(x=>'<p>'+esc(x)+'</p>').join('');
    return (data?'<div class="paper-given'+(q.mono?' mono':'')+'">'+data+'</div>':'')+'<fieldset><legend>Complete each part</legend>'+q.parts.map(p=>{
      const value=answer?.[p.index]??'';
      const attrs=' data-input="parts" data-row="'+esc(p.index)+'"';
      return '<label class="decision">'+esc(p.skill)+(p.choices?'<select'+attrs+'>'+option('','Choose…',!value)+p.choices.map(v=>option(v,v,value===v)).join('')+'</select>':
        '<input type="text" maxlength="120" autocomplete="off" spellcheck="false"'+attrs+' value="'+esc(value)+'">')+'</label>';
    }).join('')+'</fieldset>';
  }
  if (q.format === 'select') {
    return '<div class="paper-given">' + q.data.map(d => '<p>' + esc(d) + '</p>').join('') + '</div><label class="select-answer">Choose one answer <select data-input="select">' +
      option('','Choose…', answer == null) + q.choices.map(v => option(v, v, answer === v)).join('') + '</select></label>';
  }
  const ticks = q.format === 'ticks';
  return '<fieldset><legend>' + (ticks ? (q.family ? 'Tick every true statement.' : 'Tick every statement supported by the scenario.') : 'Decide whether each statement is true.') + '</legend>' +
    q.statements.map(row => {
      const i = row.index;
      if (ticks) return '<label class="tick-row"><input type="checkbox" data-input="ticks" value="' + esc(i) + '"' +
        (answer?.includes(i) ? ' checked' : '') + '><span>' + esc(row.text) + '</span></label>';
      return '<label class="decision">' + esc(row.text) + '<select data-input="rows" data-row="' + esc(i) + '">' +
        option('', 'Choose…', answer?.[i] == null) + option('yes','Yes',answer?.[i] === true) + option('no','No',answer?.[i] === false) + '</select></label>';
    }).join('') + '</fieldset>';
}
function question(test) {
  const q = test.questions[position];
  return '<div class="workspace"><section class="panel"><div class="panelhead"><span class="smallcap">' + (active === 'target' ? 'Targeted retry' : 'Mixed test') +
    (q.group == null?'':' · '+esc(sections[q.group]))+' · ' + (position+1) + ' of ' + test.questions.length + '</span></div><div class="panelbody"><h2 tabindex="-1">Week ' + esc(q.week) + ' · ' + esc(q.title??titles.get(q.week)) +
    '</h2><p class="stem">' + esc(q.stem) + '</p>' + (test.checked?.[position]?detail(q,test.answers[position],position,true):controls(q,test.answers[position])) + '<div class="actions">' +
    (test.immediate && !test.checked?.[position]?btn('feedback','Check this question'):'') +
    btn('flag',test.flags?.[position]?'Remove flag':'Flag question') + (test.deadline?btn('pause','Pause test'):'') +
    (position ? btn('prev','Previous') : '') + (position < test.questions.length-1 ? btn('next','Next question',true) : btn('check','Review and submit',true)) +
    '</div><p id="check-message" role="status"></p>' + (active === 'full' && !test.deadline ? '<p>This saved test began untimed.</p>' + btn('start-clock','Start a 2-hour timer for this attempt') : '') + '</div></section>' + statusPanel(test) + '</div>';
}
function checkPage(test) {
  const groups = totals(test);
  const skipped = groups.reduce((sum,g) => sum + g.skipped,0);
  const remaining = progress(test).findIndex(s => s !== 'Answered');
  return '<section class="panel panelbody"><h2 tabindex="-1">Ready to submit?</h2><p>' +
    (skipped ? skipped + ' unanswered decision' + (skipped === 1 ? '' : 's') + ' will score zero. You can return to these before submitting.' : 'You have answered every question.') +
    '</p><p>'+ (test.flags?.filter(Boolean).length??0)+' flagged for review.</p><div class="actions">' + btn('submit','Submit and see feedback',true) +
    (test.flags?.some(Boolean)?btn('flagged','Return to flagged question'):'') + (test.deadline?btn('pause','Pause test'):'') +
    (remaining >= 0 ? btn('missing','Go to first unfinished question') : '') + btn('back','Back to test') + '</div></section>';
}
const display = v => v === null ? 'Unanswered' : v === true ? 'Yes' : v === false ? 'No' : String(v);
function detail(q, answer, i, expanded=false) {
  const rows = mark(q,answer);
  const right = rows.filter(r => r.correct).length;
  return '<details class="feedback"' + (right === rows.length && !expanded ? '' : ' open') + '><summary>Question ' + (i+1) + ' · ' + esc(q.title ?? titles.get(q.week)) +
    ' (' + right + '/' + rows.length + ')</summary><p>' + esc(q.stem) + '</p>' +
    (q.data?.length ? '<div class="paper-given' + (q.mono ? ' mono' : '') + '">' + q.data.map(d => '<p>' + esc(d) + '</p>').join('') + '</div>' : '') +
    rows.map(r => '<div class="review-row"><strong>' + esc(r.text ?? r.skill) + '</strong><p>' +
      (r.correct ? 'Correct' : r.chosen === null ? 'Skipped' : 'Incorrect') + ' · Your answer: ' + esc(display(r.chosen)) + ' · Expected: ' + esc(display(r.expected)) +
      '</p><p>' + esc(r.why) + '</p>' + (!r.correct && q.tip ? '<p>' + esc(q.tip) + '</p>' : '') +
      (!r.correct ? lesson(q.week,r.section,'Review ' + r.skill) : '') + '</div>').join('') + '</details>';
}
function sectionScores(test) {
  if(test.questions.every(q=>q.group==null))return '';
  return '<h3>Section scores</h3><ul>'+sections.map((name,g)=>{
    const rows=test.questions.flatMap((q,i)=>q.group===g?mark(q,test.answers[i]):[]);
    return rows.length?'<li>'+name+' · '+rows.filter(r=>r.correct).length+' / '+rows.length+'</li>':'';
  }).join('')+'</ul>';
}
function result(test) {
  const topics = totals(test);
  const count = topics.reduce((n,t) => n+t.right+t.missed+t.skipped,0);
  const right = topics.reduce((n,t) => n+t.right,0);
  const targets = topics.filter(t => t.missed + t.skipped).sort((a,b) => b.missed+b.skipped-a.missed-a.skipped);
  return '<section class="panel panelbody"><h2 tabindex="-1">' + (active === 'target' ? 'Targeted retry' : 'Mixed test') + ' results</h2>' + (test.expired ? '<p role="status">Time is up. Your saved answers have been marked.</p>' : '') + (timeTaken(test)?'<p>'+timeTaken(test)+'</p>':'') + '<p class="score">' +
    right + ' / ' + count + ' <small>(' + Math.round(100 * right / count) + '%)</small></p><p>' +
    (targets.length ? 'Start with ' + esc(titles.get(targets[0].week)) + '. Your worked answers below link to the relevant guide sections.' : 'You answered every decision correctly in this attempt.') +
    '</p><div class="actions">' + (targets.length ? btn('retry','Retry missed and skipped skills',true) : '') + btn('setup','Set up a new timed exam') +
    (active === 'target' ? btn('full','View original mixed result') : state.target ? btn('target','Open latest targeted retry') : '') +
    '</div><p><a href="history.html">View attempt history</a></p>'+sectionScores(test)+'<h3>Topic breakdown</h3><div class="table-scroll"><table><thead><tr><th>Topic</th><th>Correct</th><th>Incorrect</th><th>Skipped</th></tr></thead><tbody>' +
    topics.map(t => '<tr><th scope="row"><a href="#week-' + esc(t.week) + '">' + esc(titles.get(t.week)) + '</a></th><td>' + t.right + '</td><td>' + t.missed + '</td><td>' + t.skipped + '</td></tr>').join('') +
    '</tbody></table></div></section>' + topics.map(t => '<section class="panel panelbody review-week" id="week-' + esc(t.week) + '"><h2>Week ' + esc(t.week) + ' · ' + esc(titles.get(t.week)) +
    '</h2>' + test.questions.map((q,i) => q.week === t.week ? detail(q,test.answers[i],i) : '').join('') + '</section>').join('');
}
function render(moveFocus = true) {
  const test = state[active];
  if (screen === 'start') root.innerHTML = '<section class="panel panelbody"><h2>Try a mixed test</h2><p>Each practice paper has 17 questions in four sections, with four on Computer Architecture, four on Digital Representation, four on Assembly Language and five on Networks. Every question is newly generated, and ones you have already seen are avoided where possible. The Networks questions share one example packet capture. The timer keeps running when you close the page unless you select Pause test. When time runs out, the app marks your saved answers.</p><p>Each answer field or statement earns one practice mark. On a tick-box question, leaving a false statement unticked earns its mark once you select an answer. Leaving the whole question blank scores zero.</p><p>After submission, see your score by topic, read the working and retry the skills you missed.</p>' + startControls() + (state.full?.submitted ? btn('full','Back to mixed result') : '') + '</section>';
  if (screen === 'question') {root.innerHTML = question(test); refreshCounts();}
  if (screen === 'paused') root.innerHTML='<section class="panel panelbody"><h2 tabindex="-1">Test paused</h2><p>'+duration(test.pausedMs)+' remaining. Your answers and flags are saved.</p>'+btn('resume','Resume test',true)+'</section>';
  if (screen === 'check') root.innerHTML = checkPage(test);
  if (screen === 'result') root.innerHTML = result(test);
  showClock();
  if (moveFocus) root.querySelector('h2[tabindex]')?.focus();
}
function openAttempt(which) {
  active = which;
  const test = state[active];
  screen = test.submitted ? 'result' : test.pausedMs != null ? 'paused' : 'question';
  position = test.position ?? 0;
}
function saveInput(e) {
  const input = e.target;
  if (!input.dataset.input || screen !== 'question' || expireIfDue()) return;
  const answers = state[active].answers;
  if (state[active].checked?.[position]) return;
  if (input.dataset.input === 'parts') {
    answers[position] ??= {};
    answers[position][input.dataset.row]=input.value;
  }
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
}
root.addEventListener('input', e=>{if(e.target.type==='text')saveInput(e);});
root.addEventListener('change',saveInput);
root.addEventListener('click', e => {
  const button = e.target.closest('button');
  if (!button || button.type === 'submit' || expireIfDue()) return;
  const test = state[active];
  const action = button.dataset.action;
  if (button.dataset.jump !== undefined) position = Number(button.dataset.jump);
  else if (action === 'pause' && test.deadline && !test.submitted) {
    test.pausedMs=Math.max(0,test.deadline-Date.now()); test.deadline=null; screen='paused'; recordExam(test,active);
  } else if(action==='resume' && test.pausedMs != null && !test.submitted) {
    test.deadline=Date.now()+test.pausedMs; delete test.pausedMs; screen='question'; recordExam(test,active);
  } else if(action==='flag') {test.flags??=[];test.flags[position]=!test.flags[position];}
  else if(action==='flagged'){position=test.flags.findIndex(Boolean);screen='question';}
  else if(action==='feedback' && test.immediate) {
    if(mark(test.questions[position],test.answers[position]).some(r=>r.chosen===null)){
      document.getElementById('check-message').textContent='Answer each part before checking this question.'; return;
    }
    test.checked??={};test.checked[position]=true;
  }
  else if (action === 'setup') screen = 'start';
  else if (action === 'start-clock' && active === 'full' && !test.submitted && !test.deadline) {test.startedAt=Date.now();test.allowanceMs=standardMinutes*60000;test.deadline=test.startedAt+test.allowanceMs;}
  else if (action === 'retry') {recordExam(test,active);state.target = retry(test); state.target.startedAt=Date.now();openAttempt('target');recordExam(state.target,active);}
  else if (action === 'full' || action === 'target') openAttempt(action);
  else if (action === 'next') position++;
  else if (action === 'prev') position--;
  else if (action === 'check') screen = 'check';
  else if (action === 'back') screen = 'question';
  else if (action === 'missing') {position = progress(test).findIndex(s => s !== 'Answered'); screen = 'question';}
  else if (action === 'submit') finish(test);
  else return;
  state[active].position = position;
  persist();
  render(action !== 'flag');
  if (action === 'flag') root.querySelector('[data-action="flag"]').focus();
});
root.addEventListener('submit', e => {
  if (e.target.id !== 'start-exam') return;
  e.preventDefault();
  const field = e.target.elements.minutes;
  if (!field.reportValidity()) return;
  recordExam(state.full,'full');
  recordExam(state.target,'target');
  const full = mixedTest(state.full);
  full.startedAt=Date.now(); full.allowanceMs=field.valueAsNumber*60000;
  full.deadline = full.startedAt + full.allowanceMs;
  full.immediate=e.target.elements.immediate?.checked===true;
  recordExam(full,'full');
  state = {full};
  openAttempt('full');
  persist();
  render();
});
// Another tab may have answered or submitted the same saved exam.
window.addEventListener('storage', e => {
  if (e.key !== key || !e.newValue) return;
  try {
    const latest = JSON.parse(localStorage.getItem(key));
    if (!latest?.full?.questions?.length || !latest.full.answers) return;
    state = latest;
    openAttempt(state.focus === 'target' && state.target ? 'target' : 'full');
    render(false);
  } catch { /* Ignore incomplete external storage changes. */ }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !timerBar.hidden) updateClock();
});
window.addEventListener('pageshow', () => {
  if (!timerBar.hidden) updateClock();
});
render(false);
