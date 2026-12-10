import {labQuestion} from './exit-labs.js?v=3b8e5f1c07';
import {paperFamilies, paperSlots, networkFamilies, packetTrace} from './exit-paper.js?v=7c41e0a2d9';
import {courses, models, make, sample} from './catalogue.js?v=57b2fde6cc';
import {scenarios} from './exit-scenarios.js?v=81ecb2db62';
import {sectionFor} from './study.js?v=a3138211c4';

export {courses};

function shuffle(items) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function scenario(week, format, form, indices = [0, 1, 2, 3]) {
  const bank = scenarios[week];
  const [stem, ...rows] = bank.forms[form];
  const statements = shuffle(indices).map(index => {
    const [text, yes, why] = rows[index];
    const [skill, section] = bank.skills[index];
    return {index, text, yes, why, skill, section};
  });
  return {week, format, form, stem, statements};
}

function calculation(model, previousData) {
  let q, v;
  do {
    v = sample(model, Math.random);
    q = make(model, v);
  } while (previousData && JSON.stringify(q.data) === JSON.stringify(previousData));
  const correct = q.answer;
  const unit = model.id === 'fraction' ? 1 / 256 : model.id === 'float' ? 2 ** (v.e - 8) : 1;
  const typical = {
    fetch: () => [v.base, v.base + 1, v.base + 4],
    signed: () => [v.a, -v.a, v.a - 128, v.a - 256],
    capacity: () => [v.lines, v.size, v.lines + v.size],
    utf: () => [v.n + v.m, 2 * (v.n + v.m), 2 * v.n + v.m],
    fraction: () => [v.a / 128, v.a / 512, (v.a + 1) / 256],
    exponent: () => [v.e, v.e - 128, 127 - v.e],
    paging: () => [v.addr, v.frame + v.addr % 2 ** v.pow, v.frame * 2 ** v.pow],
    branch: () => [v.base + 4 * v.off, v.base + 4 + v.off, v.base + v.off],
    array: () => [v.base + v.i, v.base + 4 * (v.i + 1), 4 * v.i],
    tcpack: () => [correct - 1, v.seq, v.length],
    tcpwindow: () => [Math.min(v.rwnd, v.cwnd), Math.max(0, v.rwnd - v.flight), Math.max(0, v.cwnd - v.flight)]
  };
  const signed = ['signed','overflow','float','exponent','addi'].includes(model.id);
  const candidates = [...(typical[model.id]?.() ?? []), ...shuffle([1,-1,2,-2,4,-4]).map(n => correct + n * unit)];
  const alternatives = [...new Set(candidates)].filter(n => n !== correct && (signed || n >= 0)).slice(0,3);
  const choices = model.id === 'nextlink' ? [1,2,3] : [correct, ...alternatives];
  return {week:model.week, format:'select', model:model.id, title:q.title, stem:q.prompt, data:q.data,
    choices:shuffle(choices).map(String), correct:String(correct), tip:model.mistake, steps:q.steps.slice(1), section:sectionFor[model.id] ?? 0};
}

function newAttempt(questions) {
  return {questions:shuffle(questions), answers:{}, submitted:false};
}

export const sections = ['Computer Architecture','Digital Representation','Assembly Language','Networks'];

// Signatures of every question already served, so a new attempt never repeats one.
const seenKey = 'systems-lab-exit-seen-v1';
function loadSeen() {
  try { return new Set(JSON.parse(globalThis.localStorage?.getItem(seenKey)) ?? []); } catch { return new Set(); }
}
function saveSeen(seen) {
  try { globalThis.localStorage?.setItem(seenKey, JSON.stringify([...seen].slice(-20000))); } catch { /* Practice still works without storage. */ }
}
function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}
export function signature(q) {
  const answers = q.format === 'ticks' ? q.statements.map(s => s.text) : q.parts.map(p => p.skill + '=' + p.expected);
  return q.family + ':' + hash(q.stem + '|' + (q.data ?? []).join('/') + '|' + answers.sort().join('/'));
}
function fresh(family, seen, indices, trace) {
  let q;
  // shortcut: after 60 seeds the bank for this family is treated as exhausted and a seen question is reused.
  for (let tries = 0; tries < 60; tries++) {
    q = labQuestion(family, Math.floor(Math.random() * 2 ** 31), indices, tries ? undefined : trace);
    if (!seen.has(signature(q))) break;
  }
  seen.add(signature(q));
  return q;
}
export function mixedTest() {
  const seen = loadSeen();
  const trace = packetTrace(Math.floor(Math.random() * 2 ** 31));
  const questions = paperSlots.flatMap((families, group) =>
    families.map(family => ({...fresh(family, seen, undefined, networkFamilies.includes(family) ? trace : undefined), group})));
  saveSeen(seen);
  return {questions,answers:{},submitted:false};
}

const tidy = (s, loose) => { const t = s.replace(/−/g,'-').toLowerCase(); return loose ? t.replace(/\s+/g,'') : t; };
export function mark(q, answer) {
  if (q.format === 'parts') return q.parts.map(p=>{
    const raw=String(answer?.[p.index]??'').trim();
    return {...p,chosen:raw || null,correct:raw!=='' && tidy(raw,p.loose)===tidy(p.expected,p.loose),why:p.why};
  });
  if (q.format === 'select') {
    const chosen = q.choices.includes(answer) ? answer : null;
    return [{skill:q.title, section:q.section, chosen, expected:q.correct, correct:chosen === q.correct, why:q.steps.join(' ')}];
  }
  // An untouched checkbox question is skipped. Every full checkbox scenario has true statements.
  const hasTicks = q.format === 'ticks' && Array.isArray(answer) && answer.length > 0;
  return q.statements.map(row => {
    let chosen = null;
    if (hasTicks) chosen = answer.includes(row.index);
    if (q.format === 'rows' && typeof answer?.[row.index] === 'boolean') chosen = answer[row.index];
    return {...row, chosen, expected:row.yes, correct:chosen === row.yes};
  });
}

export function totals(test) {
  const topics = new Map();
  for (const [i, q] of test.questions.entries()) {
    if (!topics.has(q.week)) topics.set(q.week, {week:q.week, right:0, missed:0, skipped:0});
    const topic = topics.get(q.week);
    for (const row of mark(q, test.answers[i])) {
      if (row.correct) topic.right++;
      else if (row.chosen === null) topic.skipped++;
      else topic.missed++;
    }
  }
  return [...topics.values()].sort((a,b) => a.week - b.week);
}

export function retry(test) {
  const questions = [];
  const seen = loadSeen();
  test.questions.forEach((q, i) => {
    const misses = mark(q, test.answers[i]).filter(r => !r.correct);
    if (!misses.length) return;
    const start=questions.length;
    // Paper families can change shape between seeds, so they retry as a whole new question.
    if(q.family in paperFamilies) questions.push(fresh(q.family,seen));
    else if(q.format==='parts') questions.push(fresh(q.family,seen,misses.map(r=>r.index)));
    else if (q.format === 'select') questions.push(calculation(models.find(m => m.id === q.model), q.data));
    else questions.push(scenario(q.week, 'rows', 1 - q.form, misses.map(r => r.index)));
    questions[start].group=q.group;
  });
  saveSeen(seen);
  return newAttempt(questions);
}
