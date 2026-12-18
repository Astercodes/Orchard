import { h, icon, pageHead, bindText, seg, callout, emptyState, toast, field, selectEl, pct, confirmBox, drawer } from '../../lib/dom.js';
import { bars } from '../../lib/charts.js';
import { today, iso, parse, addDays, fmtLong, diffDays } from '../../lib/dates.js';
import { stat, sectionCard, featureLayout } from '../goal-planning/common.js';
import { acad, GRADE_LETTERS, gradeNum, EFFORT, SKILL_AREAS, REVIEW_STATUS, FINAL_STATUS, newSemester, semesterProgress, subjectStats, curTerm, r1 } from './model.js';
import { GOAL_BANK } from './bank.js';

const letterFor = p => p == null ? '' : p >= 95 ? 'A*' : p >= 85 ? 'A' : p >= 75 ? 'B' : p >= 65 ? 'C' : p >= 55 ? 'D' : p >= 45 ? 'E' : 'F';
const PRI = [{ value: 'high', label: 'High' }, { value: 'medium', label: 'Medium' }, { value: 'low', label: 'Low' }];
const gsel = (v, on) => selectEl([{ value: '', label: '·' }, ...GRADE_LETTERS], v || '', on, 'sm');

export function render(ctx) {
  const a = acad(ctx.data); a.semesters = a.semesters || [];
  const [id, sec = 'setup'] = ctx.parts; if (id === 'new') return newPage(ctx, a);
  const sem = a.semesters.find(s => s.id === id); if (!sem) return list(ctx, a);
  const save = () => { ctx.store.save(); ctx.rerender(); }, p = semesterProgress(sem);
  const steps = [{ id: 'setup', label: 'Semester setup', group: 'Plan', state: sem.subjects.some(s => s.target) ? 'done' : 0 }, { id: 'targets', label: 'Subject targets', state: pct(p.planned, sem.subjects.length) }, { id: 'goals', label: 'Broader goals', state: pct(p.goalsSet, 3) },
    { id: 'mid', label: 'Mid-semester review', group: 'Review', state: sem.midRef.strong ? 'done' : sem.subjects.some(s => s.midStatus !== 'none') ? 40 : 0 }, { id: 'end', label: 'Semester end review', state: sem.endRef.proud ? 'done' : sem.subjects.some(s => s.actual) ? 40 : 0 }, { id: 'chart', label: 'Progress chart', state: '' }];
  const view = { setup, targets, goals, mid, end, chart }[sec] || setup;
  return h('div', null, pageHead({ eyebrow: 'Academic Command Center · Semester Goal Sheet', title: sem.name, sub: `${fmtLong(parse(sem.start))} to ${fmtLong(parse(sem.end))}`, actions: [h('a', { class: 'btn', href: '#/academic/semester' }, icon('chevR', 14, 'rot-back'), 'All semesters')] }),
    featureLayout({ base: `academic/semester/${sem.id}`, steps, current: sec, content: view(ctx, a, sem, save, p) }));
}

function list(ctx, a) {
  const sems = [...a.semesters].sort((x, y) => y.start.localeCompare(x.start));
  return h('div', null, pageHead({ eyebrow: 'Academic Command Center · Semester Goal Sheet', title: 'Semester Goal Sheet', sub: 'One per child per semester: target grades, an action plan for every subject, 2 or 3 broader goals, and honest reviews at the midpoint and the end.', actions: [h('a', { class: 'btn gold', href: '#/academic/semester/new' }, icon('plus', 16), 'New semester')] }),
    sems.length ? h('div', { class: 'grid g2' }, sems.map(s => { const p = semesterProgress(s), d = diffDays(parse(s.end), today());
      return h('a', { class: 'card feat-card', href: `#/academic/semester/${s.id}` }, h('div', { class: 'row between' }, h('h3', { class: 'h2' }, s.name), h('span', { class: 'badge gold' }, d >= 0 ? `${d} days left` : 'Closed')), h('p', { class: 'muted small' }, `${p.set} of ${s.subjects.length} subjects targeted · ${p.goalsSet} broader goals`), h('div', { class: 'progress' }, h('i', { style: { width: pct(p.planned, s.subjects.length) + '%' } })), h('div', { class: 'go' }, 'Open', icon('arrowR', 15))); }))
      : h('div', { class: 'card' }, emptyState('target', 'No semester yet', 'Set target grades and an action plan for every subject at the start of the semester, then review honestly at the midpoint.', h('a', { class: 'btn gold', href: '#/academic/semester/new' }, icon('plus', 16), 'Start this semester'))));
}

function newPage(ctx, a) {
  const t = curTerm(), y = today().getFullYear();
  const starts = { Autumn: [y, 8, 2], Spring: [y, 0, 5], Summer: [y, 3, 14] }[t.name] || [y, 8, 2], ends = { Autumn: [y, 11, 18], Spring: [y, 2, 27], Summer: [y, 6, 18] }[t.name] || [y, 11, 18];
  const s0 = new Date(...starts), e0 = new Date(...ends);
  const f = { name: `${t.name} ${y}`, school: '', yearGroup: '', start: iso(s0), end: iso(e0), mid: iso(new Date((s0.getTime() + e0.getTime()) / 2)) };
  return h('div', null, pageHead({ eyebrow: 'Academic Command Center · Semester Goal Sheet', title: 'Start a semester', sub: 'Dates anchor the mid-semester review. Subjects come from your Grade Tracker.' }),
    h('div', { class: 'card pad-lg', style: { maxWidth: '640px' } }, h('div', { class: 'stack' },
      field('Semester name', h('input', { class: 'input', value: f.name, oninput: e => f.name = e.target.value })),
      h('div', { class: 'grid g2' }, field('School / setting', h('input', { class: 'input', oninput: e => f.school = e.target.value }), null, true), field('Year group', h('input', { class: 'input', oninput: e => f.yearGroup = e.target.value }), null, true)),
      h('div', { class: 'grid g3' }, field('Start date', h('input', { class: 'input', type: 'date', value: f.start, oninput: e => f.start = e.target.value })), field('Mid-point review', h('input', { class: 'input', type: 'date', value: f.mid, oninput: e => f.mid = e.target.value })), field('End date', h('input', { class: 'input', type: 'date', value: f.end, oninput: e => f.end = e.target.value }))),
      h('div', { class: 'row' }, h('button', { class: 'btn gold lg', onclick: () => { if (!f.name.trim() || !f.start || !f.end) { toast('Add a name and dates', 'info'); return; } const s = newSemester(a, f); a.semesters.push(s); ctx.store.save(); ctx.go(`academic/semester/${s.id}/setup`); } }, 'Create semester', icon('arrowR', 16)), h('a', { class: 'btn ghost', href: '#/academic/semester' }, 'Cancel')))));
}

function setup(ctx, a, sem, save) {
  const pull = () => { sem.subjects.forEach(s => { const g = a.subjects.find(x => x.name === s.name); if (g) { const o = subjectStats(a, g.id, curTerm().key).overall; if (o != null) s.current = letterFor(o); if (!s.target && g.target) s.target = letterFor(g.target); } }); toast('Current grades pulled from the Grade Tracker'); save(); };
  return h('div', { class: 'stack-lg' },
    sectionCard('Semester profile', null, h('div', { class: 'grid g3' }, field('Semester', h('input', { class: 'input', value: sem.name, oninput: e => sem.name = e.target.value })), field('School', bindText(sem, 'school', { multiline: false })), field('Year group', bindText(sem, 'yearGroup', { multiline: false })),
      field('Start', h('input', { class: 'input', type: 'date', value: sem.start, onchange: e => { sem.start = e.target.value; save(); } })), field('Mid-point review', h('input', { class: 'input', type: 'date', value: sem.mid, onchange: e => { sem.mid = e.target.value; save(); } })), field('End', h('input', { class: 'input', type: 'date', value: sem.end, onchange: e => { sem.end = e.target.value; save(); } })),
      field('Semester word', bindText(sem, 'word', { multiline: false, placeholder: 'One word to carry through the semester' })))),
    sectionCard('Subjects, current level and target', 'Up to 12 subjects. Be ambitious but honest: a target should stretch, not break.', h('div', { class: 'stack' }, h('div', { class: 'scroll-x' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Subject', 'Teacher', 'Current', 'Target', 'Priority'].map(x => h('th', null, x)))),
      h('tbody', null, sem.subjects.map(s => h('tr', null, h('td', { class: 'strong' }, s.name), h('td', null, bindText(s, 'teacher', { multiline: false, cls: 'sm' })), h('td', null, gsel(s.current, v => { s.current = v; save(); })), h('td', null, gsel(s.target, v => { s.target = v; save(); })), h('td', null, seg({ options: PRI, value: s.priority, onChange: v => { s.priority = v; save(); } }))))))),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: pull }, icon('rotate', 15), 'Pull current grades from the Grade Tracker'), h('span', { class: 'muted small' }, 'Subjects are managed in Grade Tracker, Subjects & weighting.')))));
}

function targets(ctx, a, sem, save) {
  return h('div', { class: 'stack' }, callout('gold', 'info', 'Be specific in every field', '"I will revise Maths for 30 minutes every Tuesday and Thursday" is an action plan. "Try harder" is not.'),
    sem.subjects.map(s => h('section', { class: 'card pad' }, h('div', { class: 'row between wrap', style: { marginBottom: '12px' } }, h('h3', { class: 'h3' }, s.name), h('div', { class: 'row' }, h('span', { class: 'badge' }, `Now ${s.current || '·'}`), icon('arrowR', 14), h('span', { class: 'badge gold' }, `Target ${s.target || '·'}`), h('div', { class: 'row small' }, 'Effort', selectEl(EFFORT.map((x, i) => ({ value: String(i + 1), label: x })), String(s.effort), v => { s.effort = Number(v); save(); }, 'sm')))),
      h('div', { class: 'grid g3' }, field('What does achieving it look like?', bindText(s, 'success', { rows: 3 })), field('Child\'s action plan: weekly habits', bindText(s, 'plan', { rows: 3 })), field('How the parent will help', bindText(s, 'parent', { rows: 3 }))))));
}

function goals(ctx, a, sem, save) {
  const bank = g => drawer({ title: 'Broader goal bank', body: h('div', { class: 'stack' }, GOAL_BANK.map(b => h('div', null, h('div', { class: 'strong small', style: { margin: '6px 0' } }, b.area), b.goals.map(t => h('button', { class: 'bank-item', onclick: () => { g.text = t; g.area = b.area; document.querySelector('.drawer')?.remove(); document.querySelector('.overlay')?.remove(); save(); } }, t))))) });
  return h('div', { class: 'stack' }, callout('gold', 'bulb', 'Beyond grades', 'Two or three goals that build the skills and habits behind lasting academic growth.'),
    sem.goals.map((g, i) => h('section', { class: 'card pad' }, h('div', { class: 'row between', style: { marginBottom: '12px' } }, h('h3', { class: 'h3' }, 'Broader goal ' + (i + 1)), h('button', { class: 'btn sm', onclick: () => bank(g) }, icon('bulb', 14), 'Goal bank')),
      h('div', { class: 'stack' }, h('div', { class: 'grid g2' }, field('The goal', bindText(g, 'text', { rows: 2, placeholder: 'e.g. Read one non-fiction book each half term' })), field('Skill area', selectEl([{ value: '', label: 'Choose…' }, ...SKILL_AREAS], g.area, v => { g.area = v; save(); }))),
        field('Why this matters this semester', bindText(g, 'why', { rows: 2 })), h('div', { class: 'grid g3' }, field('Success criteria', bindText(g, 'success', { rows: 3 })), field('Child\'s weekly action steps', bindText(g, 'steps', { rows: 3 })), field('Parent commitment', bindText(g, 'parent', { rows: 3 })))))));
}

const statusSeg = (obj, key, opts, save) => seg({ options: opts, value: obj[key], kind: 'status', onChange: v => { obj[key] = v; save(); } });
function mid(ctx, a, sem, save) {
  const left = diffDays(parse(sem.mid), today());
  return h('div', { class: 'stack-lg' }, callout(left <= 0 ? 'amber' : 'blue', 'clock', left <= 0 ? 'The mid-point has arrived' : `Mid-semester review in ${left} days`, 'A goal off track at the midpoint can still be won. Review every subject and every broader goal for trajectory.'),
    sectionCard('Subjects', null, h('div', { class: 'stack' }, sem.subjects.map(s => h('div', { class: 'review-row' }, h('div', { class: 'review-head' }, h('div', { class: 'strong' }, s.name), h('span', { class: 'muted small' }, `Target ${s.target || '·'}`), statusSeg(s, 'midStatus', REVIEW_STATUS, save)), h('div', { class: 'grid g2' }, field('What is working well?', bindText(s, 'midWorks', { rows: 2 })), field('What must change in the second half?', bindText(s, 'midChange', { rows: 2 }))))))),
    sectionCard('Broader goals', null, h('div', { class: 'stack' }, sem.goals.filter(g => g.text).length ? sem.goals.map((g, i) => g.text ? h('div', { class: 'review-row' }, h('div', { class: 'review-head' }, h('div', { class: 'strong' }, g.text), statusSeg(g, 'midStatus', REVIEW_STATUS, save)), h('div', { class: 'grid g2' }, field('Trajectory notes', bindText(g, 'midNotes', { rows: 2 })), field('What to adjust?', bindText(g, 'midAdjust', { rows: 2 })))) : null) : h('p', { class: 'muted' }, 'Add broader goals first.'))),
    sectionCard('Overall reflection', null, h('div', { class: 'stack' }, h('div', { class: 'grid g2' }, field('Going most strongly so far', bindText(sem.midRef, 'strong', { rows: 2 })), field('Most urgent attention in the second half', bindText(sem.midRef, 'urgent', { rows: 2 }))), h('div', { class: 'grid g2' }, field('One change the parent will make from today', bindText(sem.midRef, 'parentChange', { rows: 2 })), field('One change the child commits to', bindText(sem.midRef, 'childChange', { rows: 2 }))))));
}

function end(ctx, a, sem, save) {
  const E = sem.endRef, prompts = [['proud', 'The subject I am most proud of'], ['attention', 'The subject that needs most attention next semester'], ['progress', 'The broader goal I made the most progress on'], ['differently', 'The broader goal I would approach differently'], ['carry', 'What I want to carry forward'], ['commit', 'One commitment for the semester ahead']];
  return h('div', { class: 'stack-lg' },
    sectionCard('Final grades', 'Enter the actual grade and mark every target', h('div', { class: 'stack' }, sem.subjects.map(s => { const d = gradeNum(s.actual) && gradeNum(s.target) ? gradeNum(s.actual) - gradeNum(s.target) : null;
      return h('div', { class: 'review-row' }, h('div', { class: 'review-head' }, h('div', { class: 'strong' }, s.name), h('span', { class: 'muted small' }, `Target ${s.target || '·'}`), h('div', { class: 'row small' }, 'Actual', gsel(s.actual, v => { s.actual = v; if (d == null && s.target && v) s.final = gradeNum(v) >= gradeNum(s.target) ? 'achieved' : 'missed'; save(); })), d != null ? h('span', { class: 'badge ' + (d >= 0 ? 'green' : d === -1 ? 'amber' : 'red') }, d === 0 ? 'On target' : d > 0 ? `+${d} above` : `${d} below`) : null, statusSeg(s, 'final', FINAL_STATUS, save)), field('What drove this outcome?', bindText(s, 'why', { rows: 2 }))); }))),
    sectionCard('Broader goals: final status', null, h('div', { class: 'stack' }, sem.goals.some(g => g.text) ? sem.goals.map(g => g.text ? h('div', { class: 'review-row' }, h('div', { class: 'review-head' }, h('div', { class: 'strong' }, g.text), statusSeg(g, 'final', FINAL_STATUS, save)), h('div', { class: 'grid g2' }, field('Evidence it was achieved', bindText(g, 'evidence', { rows: 2 })), field('What to carry forward', bindText(g, 'carry', { rows: 2 })))) : null) : h('p', { class: 'muted' }, 'No broader goals were set.'))),
    sectionCard('Semester end reflection', 'Archive in the Memory & Legacy Vault and feed results into the Goal Planner annual summary.', h('div', { class: 'grid g2' }, prompts.map(([k, l]) => field(l, bindText(E, k, { rows: 3 }))))));
}

function chart(ctx, a, sem) {
  const rows = sem.subjects.filter(s => gradeNum(s.target)), p = semesterProgress(sem);
  if (!rows.length) return h('div', { class: 'card' }, emptyState('activity', 'Nothing to chart yet', 'Set target grades on the setup page. Actual grades come from the semester end review.'));
  return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g4' }, stat('Targets set', `${p.set}/${sem.subjects.length}`, 'subjects with a target', 'target'), stat('Targets met', p.graded ? `${p.met}/${p.graded}` : '·', p.graded ? 'of graded subjects' : 'awaiting actual grades', 'checkCircle'), stat('Average gap', p.avgDiff != null ? (p.avgDiff > 0 ? '+' : '') + p.avgDiff : '·', 'grade steps vs target', 'activity'), stat('Broader goals', `${sem.goals.filter(g => g.final === 'achieved').length}/${p.goalsSet}`, 'achieved', 'flag')),
    sectionCard('Target vs actual', 'Grades converted to a 3 to 9 scale (A* = 9)', bars({ labels: rows.map(s => s.name.split(' ')[0]), series: [rows.map(s => gradeNum(s.target)), rows.map(s => gradeNum(s.actual) || 0)], colors: ['#F52390', '#F5781E'], w: 720, h: 280, max: 9 }), h('div', { class: 'legend', style: { marginTop: '8px' } }, h('span', null, h('i', { style: { background: '#F52390' } }), 'Target'), h('span', null, h('i', { style: { background: '#F5781E' } }), 'Actual'))));
}
