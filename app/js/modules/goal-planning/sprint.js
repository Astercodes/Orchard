import { h, icon, pageHead, bindText, seg, callout, emptyState, toast, field, pct, uid } from '../../lib/dom.js';
import { AREAS, AREA } from '../../data/areas.js';
import { SPRINT_PHASES, phaseOfWeek, SPRINT_CHECKINS, QUARTER_REVIEW_SPRINT } from '../../data/prompts.js';
import { today, parse, iso, addDays, diffDays, quarterOf, quarterKey, quarterStart, fmt } from '../../lib/dates.js';
import { areaIcon, stat, sectionCard, featureLayout } from './common.js';

const PROG = [{ value: 'pending', label: 'Pending' }, { value: 'done', label: 'Done', color: 'green' }, { value: 'partial', label: 'Partial', color: 'amber' }, { value: 'missed', label: 'Missed', color: 'red' }];
const CK = [{ value: 'on', label: 'On track', color: 'green' }, { value: 'focus', label: 'Needs focus', color: 'amber' }, { value: 'off', label: 'Off track', color: 'red' }];
const FINAL = [{ value: 'achieved', label: 'Achieved', color: 'green' }, { value: 'partial', label: 'Partially', color: 'amber' }, { value: 'missed', label: 'Missed', color: 'red' }, { value: 'notstarted', label: 'Not started', color: 'grey' }];
const blankSprint = () => ({ area: '', why: '', goal: '', success: '', commitment: '', weeks: Array.from({ length: 13 }, () => ({ focus: '', a1: '', a2: '', a3: '', progress: 'pending', notes: '' })) });

function selected(ctx) { const t = today(); return ctx.store.state.settings.sprintQ || quarterKey(t.getFullYear(), quarterOf(t)); }
function planOf(ctx, key) {
  const [y, q] = [Number(key.slice(0, 4)), Number(key.slice(-1))];
  let p = ctx.data.sprints[key];
  if (!p) { const s = quarterStart(y, q); p = ctx.data.sprints[key] = { theme: '', start: iso(s), end: iso(addDays(s, 90)), sprints: [blankSprint()], checkins: { 4: {}, 8: {}, 13: {} }, review: {} }; }
  p.checkins = p.checkins || { 4: {}, 8: {}, 13: {} }; [4, 8, 13].forEach(n => { p.checkins[n] = p.checkins[n] || {}; p.checkins[n].status = p.checkins[n].status || {}; p.checkins[n].ans = p.checkins[n].ans || {}; });
  return p;
}
const curWeek = p => { const w = Math.floor(diffDays(today(), parse(p.start)) / 7) + 1; return w; };
const active = p => p.sprints.filter(s => s.area);
function lockedPhase(p, n) { if (n <= 1) return false; if (n === 2) return !p.checkins[4].done; return !p.checkins[8].done; }
// what is missing before a check-in can be completed
function missing(p, n) {
  const m = [], ph = n === 4 ? [1, 4] : n === 8 ? [5, 8] : [13, 13];
  active(p).forEach((s, i) => { for (let w = ph[0]; w <= ph[1]; w++) if (s.weeks[w - 1].progress === 'pending') { m.push(`Sprint ${p.sprints.indexOf(s) + 1}: log progress for weeks ${ph[0]} to ${ph[1]}`); break; } if (!p.checkins[n].status[p.sprints.indexOf(s)]) m.push(`Sprint ${p.sprints.indexOf(s) + 1}: choose a status`); });
  if (!active(p).length) m.push('Choose at least one sprint area on the overview');
  return m;
}

export function render(ctx) {
  const key = selected(ctx), p = planOf(ctx, key), [sec = 'overview', arg] = ctx.parts, cw = curWeek(p);
  const st = i => { const s = p.sprints[i]; return s && s.area ? (s.weeks.every(w => w.progress !== 'pending') ? 'done' : pct(s.weeks.filter(w => w.progress !== 'pending').length, 13)) : 0; };
  const steps = [{ id: 'overview', label: 'Setup & overview', group: 'Quarter', state: active(p).length && p.theme ? 'done' : 0 },
    ...p.sprints.map((s, i) => ({ id: 'plan/' + i, label: s.area ? `Sprint ${i + 1}: ${AREA[s.area].name}` : `Sprint ${i + 1}`, group: i === 0 ? 'Weekly planners' : null, state: st(i) })),
    { id: 'checkins', label: 'Check-ins', group: 'Reviews', state: [4, 8, 13].every(n => p.checkins[n].done) ? 'done' : [4, 8, 13].filter(n => p.checkins[n].done).length * 33, badge: [4, 8, 13].filter(n => cw >= n && !p.checkins[n].done).length || null },
    { id: 'review', label: 'Quarter review', state: Object.values(p.review).some(Boolean) ? 40 : 0 }];
  const body = sec === 'plan' ? planner(ctx, p, Number(arg) || 0, cw) : sec === 'checkins' ? checkins(ctx, p, cw) : sec === 'review' ? review(ctx, p) : overview(ctx, p, key, cw);
  const [y, q] = [key.slice(0, 4), key.slice(-1)];
  const pick = h('div', { class: 'row', style: { gap: '4px' } }, h('button', { class: 'btn sm', onclick: () => shift(ctx, key, -1) }, icon('chevL', 16)), h('span', { class: 'badge navy', style: { height: '30px', padding: '0 12px', fontSize: '13px' } }, `Q${q} ${y}`), h('button', { class: 'btn sm', onclick: () => shift(ctx, key, 1) }, icon('chevR', 16)));
  return h('div', null, pageHead({ eyebrow: 'Goal Planner OS · 90-Day Sprint Planner', title: '90-Day Sprint Planner', sub: 'Stop spreading thin. Pick one to three areas, go deep for 13 weeks, and review at weeks 4, 8 and 13.', actions: pick }),
    featureLayout({ base: 'goal-planning/sprint', steps, current: sec === 'plan' ? `plan/${arg || 0}` : sec, content: body }));
}
function shift(ctx, key, d) { let y = Number(key.slice(0, 4)), q = Number(key.slice(-1)) + d; if (q < 1) { q = 4; y--; } if (q > 4) { q = 1; y++; } ctx.store.state.settings.sprintQ = quarterKey(y, q); ctx.store.save(); ctx.rerender(); }

function phaseBar() { return h('div', { class: 'phase-bar' }, SPRINT_PHASES.map(ph => h('div', { class: ph.cls }, h('b', null, ph.name), h('span', null, ph.weeks[0] === ph.weeks[1] ? 'Week 13' : `Weeks ${ph.weeks[0]} to ${ph.weeks[1]}`)))); }
function weekline(p, s) {
  const cw = curWeek(p);
  return h('div', { class: 'weekline' }, s.weeks.map((w, i) => h('div', { class: (w.progress === 'done' ? 'done ' : w.progress === 'partial' ? 'part ' : w.progress === 'missed' ? 'miss ' : '') + (i + 1 === cw ? 'cur ' : '') + ([4, 8, 13].includes(i + 1) ? 'ck' : ''), title: `Week ${i + 1}` }, i + 1)));
}

function overview(ctx, p, key, cw) {
  const as = active(p), q = Number(key.slice(-1));
  const slot = (s, i) => h('div', { class: 'card' },
    h('div', { class: 'card-head' }, s.area ? areaIcon(s.area, 16, 'sm') : h('div', { class: 'area-ico sm', style: { background: 'var(--grey-line)' } }, icon('rocket', 14)), h('h3', null, `Sprint ${i + 1}`), h('div', { class: 'grow' }), i > 0 ? h('button', { class: 'btn ghost sm', onclick: () => { p.sprints.splice(i, 1); ctx.store.save(); ctx.rerender(); } }, icon('trash', 15)) : null),
    h('div', { class: 'stack', style: { padding: '16px 20px' } },
      field('Focus area', h('select', { class: 'select', onchange: e => { if (p.sprints.some((x, j) => j !== i && x.area === e.target.value)) { toast('That area is already a sprint', 'info'); ctx.rerender(); return; } s.area = e.target.value; ctx.store.save(); ctx.rerender(); } }, [['', 'Choose an area…'], ...AREAS.map(a => [a.id, a.name])].map(([v, l]) => h('option', { value: v, selected: v === s.area }, l)))),
      field('Why now?', bindText(s, 'why', { rows: 2, placeholder: 'Where is the gap? Is there a transition, opportunity or challenge making this high-leverage right now?' })),
      field('90-day goal', bindText(s, 'goal', { rows: 2, placeholder: '"Achieve a B+ average in Maths and complete all homework on the day it is set"' }), 'One specific, measurable outcome. If it contains "and" more than once, split it.'),
      field('Success looks like', bindText(s, 'success', { rows: 2, placeholder: 'Present tense, as if the quarter has ended.' })),
      field('Parent commitment', bindText(s, 'commitment', { rows: 2, placeholder: '"I will sit beside her for 20 minutes of Maths every Tuesday and Thursday."' }), 'The most important field in the setup.')));
  return h('div', { class: 'stack-lg' },
    cw >= 1 && cw <= 13 && as.length ? callout('blue', 'rocket', `You are in week ${cw} of 13`, `${SPRINT_PHASES.find(x => cw >= x.weeks[0] && cw <= x.weeks[1]).name} phase. ${[4, 8, 13].includes(cw) ? 'A check-in is due this week.' : ''}`, h('a', { class: 'btn primary sm', style: { alignSelf: 'center' }, href: '#/goal-planning/sprint/plan/0' }, 'Open this week', icon('arrowR', 14))) : null,
    sectionCard('The quarter', `Q${q}`, h('div', { class: 'stack' }, h('div', { class: 'grid g3' }, field('Sprint theme', bindText(p, 'theme', { multiline: false, placeholder: 'e.g. The quarter we built the reading habit' }), 'A direction, not a goal.'), field('Start date', h('input', { class: 'input', type: 'date', value: p.start, onchange: e => { p.start = e.target.value; p.end = iso(addDays(parse(p.start), 90)); ctx.store.save(); ctx.rerender(); } }), 'Anchors all 13 weeks.'), field('End date', h('input', { class: 'input', type: 'date', value: p.end, readOnly: true }), 'Auto: 90 days.')),
      phaseBar())),
    h('div', { class: 'grid g3' }, p.sprints.map(slot)),
    p.sprints.length < 3 ? h('button', { class: 'add-goal', onclick: () => { p.sprints.push(blankSprint()); ctx.store.save(); ctx.rerender(); } }, icon('plus', 16), p.sprints.length === 1 ? 'Add a second sprint (the most common choice)' : 'Add a third sprint (the maximum)') : null,
    as.length ? sectionCard('Sprint progress at a glance', null, h('div', { class: 'scroll-x' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Sprint', 'Goal headline', 'Week 4', 'Week 8', 'Week 13', 'Final'].map(x => h('th', null, x)))),
      h('tbody', null, p.sprints.map((s, i) => s.area ? h('tr', null, h('td', null, h('div', { class: 'row' }, areaIcon(s.area, 13, 'sm'), h('b', null, AREA[s.area].name))), h('td', { style: { maxWidth: '280px' } }, s.goal || h('span', { class: 'faint' }, 'No goal yet')),
        ...[4, 8, 13].map(n => h('td', null, ckBadge(p.checkins[n].status[i], n === 13))), h('td', null, ckBadge(p.checkins[13].status[i], true))) : null))))) : null);
}
function ckBadge(v, fin) { if (!v) return h('span', { class: 'badge' }, 'Not yet'); const o = [...CK, ...FINAL].find(x => x.value === v); return h('span', { class: 'badge ' + (o.color === 'grey' ? '' : o.color) }, o.label); }

function planner(ctx, p, i, cw) {
  const s = p.sprints[i]; if (!s) return emptyState('rocket', 'No such sprint', '', h('a', { class: 'btn', href: '#/goal-planning/sprint' }, 'Back to setup'));
  if (!s.area) return h('div', { class: 'card' }, emptyState('rocket', `Sprint ${i + 1} has no focus area`, 'Choose a focus area on the overview and its 13-week planner appears here.', h('a', { class: 'btn gold', href: '#/goal-planning/sprint' }, 'Go to setup')));
  const ar = AREA[s.area]; const start = parse(p.start);
  const rows = []; let last = 0;
  s.weeks.forEach((w, k) => {
    const n = k + 1, ph = phaseOfWeek(n), locked = lockedPhase(p, ph.n), wd = addDays(start, k * 7);
    if (ph.n !== last) { last = ph.n; rows.push(h('div', { class: 'row', style: { marginTop: ph.n > 1 ? '14px' : 0 } }, h('span', { class: 'badge', style: { background: ph.color, color: '#fff' } }, ph.name), h('span', { class: 'muted small' }, ph.tag + '. ' + ph.text)));
      if (locked) rows.push(h('div', { class: 'lock-band' }, icon('lock', 18), h('div', null, h('b', null, `${ph.name} is locked`), h('div', { class: 'small muted' }, `Complete the week ${ph.n === 2 ? 4 : 8} check-in (progress logged for every week and a status per sprint) to unlock it.`)), h('a', { class: 'btn sm', style: { marginLeft: 'auto' }, href: '#/goal-planning/sprint/checkins' }, 'Open check-ins'))); }
    rows.push(h('div', { class: 'week' + (n === cw ? ' cur' : '') + (w.progress === 'done' ? ' s-done' : w.progress === 'missed' ? ' s-miss' : '') + (locked ? ' locked' : '') },
      h('div', { class: 'wk', style: { background: ph.color } }, h('b', null, n), h('span', null, 'Week'), [4, 8, 13].includes(n) ? icon('flag', 13) : null),
      h('div', { class: 'wb' },
        h('div', { class: 'stack-sm' }, h('div', { class: 'mini-label' }, `Weekly focus · ${fmt(wd)}`), bindText(w, 'focus', { rows: 2, placeholder: 'One focus. Not three.' }), n === cw ? h('span', { class: 'badge gold', style: { alignSelf: 'flex-start' } }, 'This week') : null),
        h('div', null, h('div', { class: 'mini-label' }, 'Actions'), ['a1', 'a2', 'a3'].map((k2, ai) => h('div', { class: 'action-input' }, h('i', null, ai + 1), bindText(w, k2, { rows: 1, placeholder: ai === 0 ? 'Concrete and checkable in 7 days' : '…' })))),
        h('div', { class: 'stack-sm' }, h('div', { class: 'mini-label' }, 'Progress'), seg({ kind: 'status', options: PROG, value: w.progress, onChange: v => { w.progress = v; ctx.store.save(); ctx.rerender(); } }), bindText(w, 'notes', { rows: 2, placeholder: 'Reflection: what happened this week?' })))));
  });
  const sDone = s.weeks.filter(w => w.progress === 'done').length;
  return h('div', { class: 'stack-lg' },
    h('div', { class: 'card pad', style: { borderLeft: `4px solid ${ar.color}`, display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' } }, areaIcon(s.area, 22), h('div', { class: 'grow' }, h('div', { class: 'eyebrow' }, h('i'), `Sprint ${i + 1} · ${ar.name}`), h('h2', { class: 'h2', style: { marginTop: '4px' } }, s.goal || 'Add a 90-day goal on the overview'), s.commitment ? h('p', { class: 'muted small', style: { marginTop: '4px' } }, 'My commitment: ', s.commitment) : null),
      h('div', { style: { minWidth: '180px' } }, h('div', { class: 'row between small' }, h('span', { class: 'muted' }, 'Weeks done'), h('b', null, `${sDone}/13`)), h('div', { class: 'progress', style: { marginTop: '6px' } }, h('i', { style: { width: pct(sDone, 13) + '%' } })))),
    weekline(p, s), h('div', { class: 'stack' }, rows));
}

function checkins(ctx, p, cw) {
  return h('div', { class: 'stack-lg' }, callout('blue', 'info', 'Check-ins are the mechanism that makes course correction possible', 'A sprint without them runs on hope rather than data. A Week 8 check-in that does not result in at least one specific adjustment was completed but not used.'),
    [4, 8, 13].map(n => {
      const c = SPRINT_CHECKINS[n], ck = p.checkins[n], miss = missing(p, n), due = cw >= n;
      return h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('div', { class: 'grow' }, h('h3', null, c.title), h('div', { class: 'sub' }, c.sub)), ck.done ? h('span', { class: 'badge green' }, icon('check', 12), 'Complete') : due ? h('span', { class: 'badge amber' }, 'Due now') : h('span', { class: 'badge' }, 'Upcoming')),
        h('div', { class: 'stack', style: { padding: '18px 20px' } },
          active(p).map(s => { const i = p.sprints.indexOf(s); return h('div', { class: 'row between wrap' }, h('div', { class: 'row' }, areaIcon(s.area, 13, 'sm'), h('b', null, `Sprint ${i + 1}: ${AREA[s.area].name}`)), seg({ kind: 'status', options: n === 13 ? FINAL : CK, value: ck.status[i], onChange: v => { ck.status[i] = v; ctx.store.save(); ctx.rerender(); } })); }),
          c.qs.map(([k, q]) => h('div', null, h('div', { class: 'mini-label' }, q), bindText(ck.ans, k, { rows: 2, placeholder: 'Your answer…' }))),
          ck.done ? h('div', { class: 'row between' }, h('span', { class: 'muted small' }, 'Check-in recorded. ' + c.next + '.'), h('button', { class: 'btn ghost sm', onclick: () => { ck.done = false; ctx.store.save(); ctx.rerender(); } }, 'Reopen'))
            : h('div', { class: 'stack-sm' }, miss.length ? h('div', { class: 'lock-band' }, icon('lock', 16), h('div', null, h('b', { class: 'small' }, 'Before you can complete this:'), h('ul', { style: { margin: '4px 0 0', paddingLeft: '18px' }, class: 'small muted' }, miss.slice(0, 5).map(x => h('li', null, x))))) : null,
              h('div', null, h('button', { class: 'btn gold', disabled: miss.length > 0, onclick: () => { ck.done = true; ctx.store.save(); toast(`${c.title} complete`); ctx.rerender(); } }, icon('check', 16), 'Complete check-in', n < 13 ? ` · ${c.next.toLowerCase()}` : ''))))); }));
}

function review(ctx, p) {
  const f = QUARTER_REVIEW_SPRINT.filter(([k]) => (p.review[k] || '').trim()).length;
  return h('div', { class: 'stack-lg' }, callout('gold', 'flag', 'Close the quarter with honesty. Open the next with intention.', 'Complete this after the Week 13 check-in. It is archived in the Memory & Legacy Vault, and its outcomes feed your monthly sheet and annual plan.', h('span', { class: 'badge navy', style: { alignSelf: 'center' } }, `${f}/${QUARTER_REVIEW_SPRINT.length}`)),
    QUARTER_REVIEW_SPRINT.map(([k, t, hp], i) => h('div', { class: 'card pad' + (k === 'letter' ? ' letter' : '') }, h('div', { class: 'row', style: { marginBottom: '4px' } }, h('span', { class: 'goal-slot' }, String(i + 1).padStart(2, '0')), h('h3', { class: 'h3' }, t)), h('p', { class: 'muted small', style: { marginBottom: '10px' } }, hp), bindText(p.review, k, { rows: k === 'letter' ? 7 : 3, placeholder: 'Write freely…' }))));
}
