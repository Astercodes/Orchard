import { h, icon, pageHead, bindText, seg, callout, emptyState, toast, field, selectEl, pct, uid, confirmBox, touch } from '../../lib/dom.js';
import { line } from '../../lib/charts.js';
import { today, iso, parse, addDays, fmt, fmtLong, diffDays, mondayOf } from '../../lib/dates.js';
import { stat, sectionCard, featureLayout } from '../goal-planning/common.js';
import { acad, HW_SUBJECTS, subjectColor, EXAM_TYPES, PHASES, TOPICS, EXAM_CHECKLISTS, EXAM_REFLECTION, PAPER_CONDITIONS, examDaysTo, examHours, phaseOfDay, feasibility, generateSchedule, newExam, r1 } from './model.js';

const SESS = [{ value: 'planned', label: 'Planned', color: 'grey' }, { value: 'done', label: 'Done', color: 'green' }, { value: 'missed', label: 'Missed', color: 'red' }];
const dayName = d => d.toLocaleDateString('en-GB', { weekday: 'long' });

export function render(ctx) {
  const a = acad(ctx.data), [id, sec = 'setup'] = ctx.parts; if (id === 'new') return newPage(ctx, a);
  const ex = a.exams.find(x => x.id === id); if (!ex) return list(ctx, a);
  const save = () => { ctx.store.save(); ctx.rerender(); }, d = examDaysTo(ex), allS = Object.values(ex.days).flatMap(x => x.sessions);
  const steps = [{ id: 'setup', label: 'Exam setup', group: 'Plan', state: ex.subjects.length && ex.date ? 'done' : 0 }, { id: 'calendar', label: 'Revision calendar', state: allS.length ? pct(allS.filter(s => s.status === 'done').length, allS.length) : 0 },
    { id: 'topics', label: 'Topic confidence', group: 'Track', state: pct(ex.topics.filter(t => t.revised).length, ex.topics.length) }, { id: 'papers', label: 'Past paper log', state: ex.papers.length ? 'done' : 0 },
    { id: 'checklist', label: 'Exam day checklist', group: 'The day', state: pct(Object.values(ex.checklist).filter(Boolean).length, EXAM_CHECKLISTS.reduce((t, c) => t + c.items.length, 0)) }, { id: 'reflection', label: 'Post-exam reflection', state: Object.values(ex.reflection).filter(Boolean).length > 3 ? 'done' : 0 }];
  const view = { setup, calendar, topics, papers, checklist, reflection }[sec] || setup;
  return h('div', null, pageHead({ eyebrow: 'Academic Command Center · Exam Prep Calendar', title: ex.name, sub: `${ex.type} · ${fmtLong(parse(ex.date))} · ${d > 0 ? d + ' days to go' : d === 0 ? 'Today' : 'Sat ' + -d + ' days ago'}`, actions: [h('a', { class: 'btn', href: '#/academic/exams' }, icon('chevR', 14, 'rot-back'), 'All exams')] }),
    featureLayout({ base: `academic/exams/${ex.id}`, steps, current: sec, content: view(ctx, a, ex, save) }));
}

function list(ctx, a) {
  const exs = [...a.exams].sort((x, y) => x.date.localeCompare(y.date));
  return h('div', null, pageHead({ eyebrow: 'Academic Command Center · Exam Prep Calendar', title: 'Exam Prep Calendar', sub: 'Start with one date, the exam, and work backwards. Day one shows whether enough hours exist for every subject.', actions: [h('a', { class: 'btn gold', href: '#/academic/exams/new' }, icon('plus', 16), 'Plan an exam')] }),
    exs.length ? h('div', { class: 'grid g2' }, exs.map(ex => { const d = examDaysTo(ex), ss = Object.values(ex.days).flatMap(x => x.sessions), p = pct(ss.filter(s => s.status === 'done').length, ss.length), total = 42, ring = Math.max(0, Math.min(100, 100 - (d / total) * 100));
      return h('a', { class: 'card ms-card', href: `#/academic/exams/${ex.id}` }, h('div', { class: 'cd', style: { '--p': ring } }, h('div', null, h('div', null, h('b', null, d >= 0 ? d : '✓'), h('small', null, d >= 0 ? 'DAYS' : 'DONE')))),
        h('div', { class: 'grow' }, h('span', { class: 'badge gold' }, ex.type), h('h3', { class: 'h2' }, ex.name), h('div', { class: 'muted small' }, `${fmt(parse(ex.date))} · ${ex.subjects.length} subjects · ${ex.hours} hours`), h('div', { class: 'progress thin', style: { marginTop: '10px' } }, h('i', { style: { width: p + '%' } })), h('div', { class: 'tiny muted' }, ss.length ? `${p}% of sessions done` : 'Calendar not generated yet')), icon('chevR', 18)); }))
      : h('div', { class: 'card' }, emptyState('hourglass', 'No exams planned', 'Enter the exam name, date and subjects. ORCHARDS builds the six-week day-by-day plan and weights hours by subject.', h('a', { class: 'btn gold', href: '#/academic/exams/new' }, icon('plus', 16), 'Plan an exam'))));
}

function newPage(ctx, a) {
  const f = { name: '', type: EXAM_TYPES[0], date: '', hours: 60, subjects: ['Maths', 'English', 'Science'] };
  const chips = h('div', { class: 'row wrap' });
  const draw = () => chips.replaceChildren(...HW_SUBJECTS.map(s => h('button', { type: 'button', class: 'pill-btn' + (f.subjects.includes(s) ? ' on' : ''), onclick: () => { f.subjects = f.subjects.includes(s) ? f.subjects.filter(x => x !== s) : [...f.subjects, s]; draw(); } }, s))); draw();
  return h('div', null, pageHead({ eyebrow: 'Academic Command Center · Exam Prep Calendar', title: 'Plan an exam', sub: 'Four details. Everything else builds backwards from the date.' }),
    h('div', { class: 'card pad-lg', style: { maxWidth: '680px' } }, h('div', { class: 'stack' },
      field('Exam or assessment', h('input', { class: 'input', placeholder: 'e.g. Summer mock exams', oninput: e => f.name = e.target.value })),
      h('div', { class: 'grid g3' }, field('Type', selectEl(EXAM_TYPES, f.type, v => f.type = v)), field('Exam date', h('input', { class: 'input', type: 'date', min: iso(addDays(today(), 1)), oninput: e => f.date = e.target.value })), field('Total revision hours', h('input', { class: 'input', type: 'number', min: 5, value: f.hours, oninput: e => f.hours = e.target.value }), 'Be honest about the time available')),
      field('Subjects to revise', chips, 'Weights and difficulty come next'),
      h('div', { class: 'row' }, h('button', { class: 'btn gold lg', onclick: () => { if (!f.name.trim() || !f.date || !f.subjects.length) { toast('Add a name, a date and at least one subject', 'info'); return; } const ex = newExam({ ...f, name: f.name.trim() }); a.exams.push(ex); ex.days = generateSchedule(ex); ctx.store.save(); ctx.go(`academic/exams/${ex.id}/setup`); } }, 'Build my plan', icon('arrowR', 16)), h('a', { class: 'btn ghost', href: '#/academic/exams' }, 'Cancel')))));
}

function setup(ctx, a, ex, save) {
  const hrs = examHours(ex), tw = ex.subjects.reduce((t, s) => t + Number(s.weight || 0), 0), fz = feasibility(ex), P = ex.prefs;
  const regen = () => { const go = () => { ex.days = generateSchedule(ex); toast('Revision calendar rebuilt'); save(); }; Object.keys(ex.days).length ? confirmBox('Rebuild the calendar?', 'This replaces every planned session, including any you edited.', 'Rebuild', go) : go(); };
  const nu = { name: HW_SUBJECTS.find(s => !ex.subjects.some(x => x.name === s)) || 'Other' };
  return h('div', { class: 'stack-lg' },
    h('div', { class: 'grid g4' }, stat('Days until exam', examDaysTo(ex), `${Math.floor(examDaysTo(ex) / 7)} weeks ${examDaysTo(ex) % 7} days`, 'hourglass'), stat('Revision hours', ex.hours, `${r1(fz.perDay)} hours a day at most`, 'clock'), stat('Hours available', fz.capacity, `${fz.days} study days`, 'calendar'), stat('Spare hours', (fz.spare >= 0 ? '+' : '') + fz.spare, fz.ok ? 'Enough time for every subject' : 'Not enough time yet', fz.ok ? 'checkCircle' : 'flame')),
    fz.ok ? callout('green', 'checkCircle', 'Day one check: you have the time', `${fz.capacity} hours fit before the exam against ${fz.need} needed. Spread them across all subjects and keep the rest day.`) : callout('red', 'flame', 'Day one check: the hours do not fit', `Only ${fz.capacity} hours are available before the exam against ${fz.need} needed. Raise the daily maximum, reduce the target, or drop a rest day, and decide now rather than in the final week.`),
    sectionCard('Exam details', null, h('div', { class: 'grid g4' }, field('Exam', h('input', { class: 'input', value: ex.name, oninput: e => { ex.name = e.target.value; touch(); } })), field('Type', selectEl(EXAM_TYPES, ex.type, v => { ex.type = v; save(); })), field('Exam date', h('input', { class: 'input', type: 'date', value: ex.date, onchange: e => { ex.date = e.target.value; save(); } })), field('Total revision hours', h('input', { class: 'input', type: 'number', min: 1, value: ex.hours, onchange: e => { ex.hours = Number(e.target.value); save(); } })))),
    sectionCard('Subjects, weights and difficulty', 'Weight is how much of the exam it carries. Difficulty is how hard it is for your child right now.', h('div', { class: 'stack' },
      h('div', { class: 'scroll-x' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Subject', 'Weight %', 'Difficulty', 'Weakest topic', 'Hours', ''].map(x => h('th', null, x)))),
        h('tbody', null, ex.subjects.map((s, i) => h('tr', null, h('td', { class: 'strong' }, h('span', { class: 'dot-area', style: { background: subjectColor(s.name), display: 'inline-block', marginRight: '8px' } }), s.name), h('td', null, h('input', { class: 'input sm', type: 'number', min: 0, max: 100, style: { width: '76px' }, value: s.weight, onchange: e => { s.weight = Number(e.target.value); save(); } })),
          h('td', null, seg({ options: [1, 2, 3, 4, 5].map(n => ({ value: n, label: String(n) })), value: s.difficulty, onChange: v => { s.difficulty = v; save(); } })), h('td', null, h('input', { class: 'input sm', value: s.weakest, placeholder: 'e.g. Algebra', oninput: e => { s.weakest = e.target.value; touch(); } })), h('td', { class: 'strong' }, hrs[i].hours), h('td', null, h('button', { class: 'btn ghost sm', onclick: () => { ex.subjects = ex.subjects.filter(x => x.id !== s.id); ex.topics = ex.topics.filter(t => t.subject !== s.name); save(); } }, icon('trash', 14)))))))),
      h('div', { class: 'row between wrap' }, h('div', { class: 'row' }, selectEl(HW_SUBJECTS, nu.name, v => nu.name = v, 'sm'), h('button', { class: 'btn sm', onclick: () => { if (ex.subjects.some(s => s.name === nu.name)) return; ex.subjects.push({ id: uid('es'), name: nu.name, weight: 0, difficulty: 3, weakest: '' }); (TOPICS[nu.name] || []).forEach(t => ex.topics.push({ id: uid('t'), subject: nu.name, topic: t, before: 0, hours: 0, after: 0, revised: false, notes: '' })); save(); } }, icon('plus', 14), 'Add subject')),
        tw === 100 ? h('div', { class: 'q-hint ok' }, icon('check', 14), 'Weights total 100%') : h('div', { class: 'q-hint' }, icon('info', 14), `Weights total ${tw}%. Aim for 100% so hours add up.`)))),
    sectionCard('Revision preferences', null, h('div', { class: 'grid g4' }, field('Daily start time', h('input', { class: 'input', type: 'time', value: P.start, oninput: e => { P.start = e.target.value; touch(); } })), field('Max hours per day', h('input', { class: 'input', type: 'number', min: 1, max: 8, step: 0.5, value: P.maxHours, onchange: e => { P.maxHours = Number(e.target.value); save(); } })), field('Rest day', selectEl(['Sunday', 'Saturday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'None'], P.rest, v => { P.rest = v; save(); })), field('Session length (min)', selectEl(['30', '45', '60'], String(P.session), v => { P.session = Number(v); save(); })))),
    h('div', { class: 'row' }, h('button', { class: 'btn gold lg', onclick: regen }, icon('rotate', 16), Object.keys(ex.days).length ? 'Rebuild revision calendar' : 'Generate revision calendar'), h('a', { class: 'btn', href: `#/academic/exams/${ex.id}/calendar` }, 'View calendar', icon('arrowR', 15)), h('button', { class: 'btn ghost danger', onclick: () => confirmBox('Delete this exam plan?', 'The calendar, papers and reflection will be removed.', 'Delete', () => { a.exams = a.exams.filter(x => x.id !== ex.id); ctx.store.save(); ctx.go('academic/exams'); }, true) }, icon('trash', 15), 'Delete')));
}

function calendar(ctx, a, ex, save) {
  const keys = Object.keys(ex.days).sort(); const now = iso(today());
  if (!keys.length) return h('div', { class: 'card' }, emptyState('calendar', 'No calendar yet', 'Generate the plan from the setup page. It spreads each subject\'s hours across the weeks before the exam.', h('a', { class: 'btn gold', href: `#/academic/exams/${ex.id}/setup` }, 'Go to setup')));
  const all = keys.flatMap(k => ex.days[k].sessions), done = all.filter(s => s.status === 'done').reduce((t, s) => t + s.hrs, 0), planned = all.reduce((t, s) => t + s.hrs, 0);
  const weeks = {}; keys.forEach(k => { const w = iso(mondayOf(parse(k))); (weeks[w] = weeks[w] || []).push(k); });
  const behind = keys.filter(k => k < now).flatMap(k => ex.days[k].sessions).filter(s => s.status === 'planned').length;
  return h('div', { class: 'stack-lg' },
    h('div', { class: 'grid g4' }, stat('Planned', r1(planned) + 'h', `${all.length} sessions`, 'calendar'), stat('Completed', r1(done) + 'h', `${pct(done, planned)}% of the plan`, 'checkCircle'), stat('Behind', behind, behind ? 'past sessions not marked' : 'on schedule', 'clock'), stat('Phase now', phaseOfDay(ex, now <= ex.date ? now : keys.at(-1)).name, phaseOfDay(ex, now).tag, 'flag')),
    h('div', { class: 'phase-bar ph3' }, PHASES.map(p => h('div', { style: { background: p.tone } }, h('b', null, p.name), h('span', null, p.text)))),
    behind ? callout('amber', 'clock', `${behind} past session${behind > 1 ? 's' : ''} not marked`, 'Mark each as Done or Missed so the plan reflects what really happened.') : null,
    Object.entries(weeks).map(([w, ds], wi) => sectionCard(`Week ${wi + 1}`, `${fmt(parse(ds[0]))} to ${fmt(parse(ds.at(-1)))} · ${phaseOfDay(ex, ds[0]).name}`, h('div', { class: 'cal-days' }, ds.map(k => { const dd = ex.days[k], d = parse(k), isToday = k === now;
      return h('div', { class: 'cal-day' + (isToday ? ' today' : '') + (k < now ? ' past' : '') }, h('div', { class: 'cal-date' }, h('b', null, dayName(d).slice(0, 3)), h('span', null, fmt(d)), isToday ? h('span', { class: 'badge gold' }, 'Today') : null),
        h('div', { class: 'cal-sess' }, dd.sessions.map(s => h('div', { class: 'sess st-' + s.status, style: { '--sc': subjectColor(s.subject) } }, h('div', { class: 'grow' }, h('div', { class: 'strong small' }, s.subject, h('span', { class: 'muted' }, ` · ${s.hrs}h`)), h('input', { class: 'input bare sm', value: s.topic, oninput: e => { s.topic = e.target.value; touch(); } })), selectEl(SESS.map(x => ({ value: x.value, label: x.label })), s.status, v => { s.status = v; if (v === 'done') { const t = ex.topics.find(t => t.subject === s.subject && t.topic === s.topic); if (t) { t.hours = r1(t.hours + s.hrs); } } save(); }, 'sm'))), dd.sessions.length ? null : h('div', { class: 'muted small' }, 'Rest')));
    })))));
}

function topics(ctx, a, ex, save) {
  const subs = [...new Set(ex.topics.map(t => t.subject))], low = ex.topics.filter(t => t.before && t.before <= 2 && !t.revised);
  const scale = (t, key) => h('div', { class: 'conf' }, [1, 2, 3, 4, 5].map(n => h('button', { type: 'button', class: 'conf-dot c' + n + (t[key] === n ? ' on' : ''), 'aria-label': `${key} ${n}`, onclick: () => { t[key] = t[key] === n ? 0 : n; save(); } }, n)));
  const gain = ex.topics.filter(t => t.before && t.after).map(t => t.after - t.before), avgGain = gain.length ? r1(gain.reduce((x, y) => x + y, 0) / gain.length) : null;
  return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g3' }, stat('Topics revised', `${ex.topics.filter(t => t.revised).length}/${ex.topics.length}`, 'ticked off', 'checkCircle'), stat('Low confidence left', low.length, low.length ? 'rated 1 or 2, not yet revised' : 'none outstanding', 'flame'), stat('Average gain', avgGain != null ? (avgGain > 0 ? '+' : '') + avgGain : '·', 'confidence before to after', 'activity')),
    callout('gold', 'info', 'Score honestly before you revise', 'Rate each topic 1 (lost) to 5 (confident) before revising, then again after. Revision time should go where it is most needed, not where the child is most comfortable.'),
    subs.map(sub => sectionCard(sub, `${ex.topics.filter(t => t.subject === sub && t.revised).length} of ${ex.topics.filter(t => t.subject === sub).length} revised`, h('div', { class: 'topic-grid' }, h('div', { class: 'topic-row th' }, h('div', null, 'Topic'), h('div', null, 'Confidence before'), h('div', null, 'Hours'), h('div', null, 'Confidence after'), h('div', null, 'Revised')),
      ex.topics.filter(t => t.subject === sub).map(t => h('div', { class: 'topic-row' + (t.revised ? ' done' : '') }, h('input', { class: 'input bare', value: t.topic, oninput: e => { t.topic = e.target.value; touch(); } }), scale(t, 'before'), h('input', { class: 'input sm', type: 'number', step: 0.5, min: 0, style: { width: '70px' }, value: t.hours, onchange: e => { t.hours = Number(e.target.value); save(); } }), scale(t, 'after'),
        h('button', { type: 'button', class: 'check-btn' + (t.revised ? ' on' : ''), 'aria-label': 'Revised', onclick: () => { t.revised = !t.revised; save(); } }, t.revised ? icon('check', 14) : null)))))));
}

function papers(ctx, a, ex, save) {
  const f = { subject: ex.subjects[0] ? ex.subjects[0].name : 'Maths', paper: '', done: iso(today()), score: '', mins: '', cond: PAPER_CONDITIONS[0], improve: '' };
  const ps = [...ex.papers].sort((x, y) => x.done.localeCompare(y.done)), sc = ps.map(p => p.score);
  const add = () => { if (f.score === '' || Number(f.score) < 0 || Number(f.score) > 100) { toast('Enter a score between 0 and 100', 'info'); return; } ex.papers.push({ id: uid('pp'), subject: f.subject, paper: f.paper.trim() || 'Past paper', done: f.done, score: Number(f.score), mins: f.mins, cond: f.cond, improve: f.improve }); save(); };
  return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g4' }, stat('Papers done', ps.length, 'logged attempts', 'edit'), stat('Average score', sc.length ? Math.round(sc.reduce((x, y) => x + y, 0) / sc.length) + '%' : '·', '', 'activity'), stat('Best', sc.length ? Math.max(...sc) + '%' : '·', '', 'trophy'), stat('Lowest', sc.length ? Math.min(...sc) + '%' : '·', '', 'flag')),
    callout('gold', 'bulb', 'The most effective revision tool', 'Past papers under timed conditions show exactly what the exam feels like. Log every attempt and write what to improve.'),
    sectionCard('Log a paper', null, h('div', { class: 'stack' }, h('div', { class: 'grid g4' }, field('Subject', selectEl(ex.subjects.length ? ex.subjects.map(s => s.name) : HW_SUBJECTS, f.subject, v => f.subject = v)), field('Paper', h('input', { class: 'input', placeholder: 'e.g. 2024 Paper 1', oninput: e => f.paper = e.target.value })), field('Date done', h('input', { class: 'input', type: 'date', value: f.done, oninput: e => f.done = e.target.value })), field('Score %', h('input', { class: 'input', type: 'number', min: 0, max: 100, oninput: e => f.score = e.target.value }))),
      h('div', { class: 'grid g3' }, field('Time taken (min)', h('input', { class: 'input', type: 'number', oninput: e => f.mins = e.target.value })), field('Conditions', selectEl(PAPER_CONDITIONS, f.cond, v => f.cond = v)), field('What to improve', h('input', { class: 'input', oninput: e => f.improve = e.target.value }))), h('div', null, h('button', { class: 'btn gold', onclick: add }, icon('plus', 16), 'Add paper')))),
    ps.length > 1 ? sectionCard('Score trend', 'Every attempt, in date order', line({ values: sc, labels: ps.map(p => fmt(parse(p.done))), w: 640, h: 220, max: 100, markEvery: Math.ceil(ps.length / 6) })) : null,
    ps.length ? sectionCard('All attempts', null, h('div', { class: 'scroll-x' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Date', 'Subject', 'Paper', 'Score', 'Time', 'Conditions', 'Improve', ''].map(x => h('th', null, x)))), h('tbody', null, [...ps].reverse().map(p => h('tr', null, h('td', null, fmt(parse(p.done))), h('td', { class: 'strong' }, p.subject), h('td', null, p.paper), h('td', null, h('span', { class: 'badge ' + (p.score >= 70 ? 'green' : p.score >= 50 ? 'amber' : 'red') }, p.score + '%')), h('td', null, p.mins ? p.mins + ' min' : '·'), h('td', { class: 'muted' }, p.cond), h('td', { class: 'small' }, p.improve), h('td', null, h('button', { class: 'btn ghost sm', onclick: () => { ex.papers = ex.papers.filter(x => x.id !== p.id); save(); } }, icon('trash', 14))))))))) : null);
}

function checklist(ctx, a, ex, save) {
  const total = EXAM_CHECKLISTS.reduce((t, c) => t + c.items.length, 0), done = Object.values(ex.checklist).filter(Boolean).length;
  return h('div', { class: 'stack-lg' }, callout(done === total ? 'green' : 'gold', 'checkCircle', `${done} of ${total} done`, 'Nothing left to chance. Tick each item as it is handled. Works well on a phone at the kitchen table.'),
    h('div', { class: 'grid g2' }, EXAM_CHECKLISTS.map(c => sectionCard(c.title, `${c.items.filter((_, i) => ex.checklist[c.id + i]).length}/${c.items.length}`, h('div', { class: 'stack-sm' }, c.items.map((t, i) => { const k = c.id + i; return h('label', { class: 'chk-item' + (ex.checklist[k] ? ' on' : '') }, h('input', { type: 'checkbox', checked: !!ex.checklist[k], onchange: e => { ex.checklist[k] = e.target.checked; save(); } }), h('span', null, t)); }))))));
}

function reflection(ctx, a, ex, save) {
  const d = examDaysTo(ex);
  return h('div', { class: 'stack-lg' }, callout(d > 0 ? 'blue' : 'amber', 'edit', d > 0 ? 'Complete within 48 hours after the exam' : 'Complete within 48 hours', 'Close the exam cycle with honesty. Archive in the Memory & Legacy Vault.'),
    EXAM_REFLECTION.map(g => sectionCard(g.group, g.parent ? 'Written by the parent' : null, h('div', { class: 'stack' }, g.items.map(([k, q]) => field(q, bindText(ex.reflection, k, { rows: 2 })))))));
}
