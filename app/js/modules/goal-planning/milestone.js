import { h, icon, pageHead, bindText, seg, callout, emptyState, toast, field, pct, uid, confirmBox } from '../../lib/dom.js';
import { MS_TYPES, MS_READINESS, MS_FOCUS, MS_PHASES, msPhase, defaultFocus, FOCUS_TASKS, READINESS_DIMS, DAY_LISTS, CELEBRATION, MS_REFLECTION } from '../../data/prompts.js';
import { today, parse, iso, addDays, diffDays, mondayOf, fmt, fmtLong } from '../../lib/dates.js';
import { line } from '../../lib/charts.js';
import { stat, sectionCard, featureLayout } from './common.js';

const ST = [{ value: 'notstarted', label: 'Not started', color: 'grey' }, { value: 'progress', label: 'In progress', color: 'amber' }, { value: 'done', label: 'Done', color: 'green' }, { value: 'missed', label: 'Missed', color: 'red' }];
const TYPE_ICON = { Exam: 'edit', Performance: 'star', 'Sporting Event': 'activity', 'School Transition': 'book', 'Key Birthday': 'gift', Custom: 'flag' };

function create(data, f) {
  const m = { id: uid('ms'), name: f.name.trim(), date: f.date, type: f.type, readiness: f.readiness, vision: f.vision, created: iso(today()),
    weeks: Array.from({ length: 26 }, (_, i) => ({ focus: defaultFocus(f.type, i + 1), t1: '', t2: '', t3: '', status: 'notstarted', notes: '', scores: {} })), day: {}, celebration: {}, reflection: {} };
  data.milestones.push(m); return m;
}
const weekStart = (m, n) => addDays(mondayOf(parse(m.date)), -(26 - n) * 7);
const daysTo = m => diffDays(parse(m.date), today());
const curWeekN = m => { const t = today(); for (let n = 1; n <= 26; n++) { const s = weekStart(m, n); if (t >= s && t < addDays(s, 7)) return n; } return daysTo(m) < 0 ? 27 : 0; };
const overall = w => { const v = Object.values(w.scores || {}).filter(Boolean); return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null; };
const scTone = v => v >= 4 ? 's-hi' : v >= 3 ? 's-mid' : 's-lo';

export function render(ctx) {
  const [a, sec = 'overview'] = ctx.parts;
  if (a === 'new') return newPage(ctx);
  const m = ctx.data.milestones.find(x => x.id === a);
  if (!m) return list(ctx);
  const cw = curWeekN(m), d = daysTo(m);
  const steps = [{ id: 'overview', label: 'Setup & overview', group: 'Plan', state: m.name && m.date ? 'done' : 0 }, { id: 'plan', label: 'Week planner', state: pct(m.weeks.filter(w => w.status === 'done').length, 26) }, { id: 'readiness', label: 'Readiness tracker', state: pct(m.weeks.filter(w => overall(w) != null).length, 26) },
    { id: 'day', label: 'Milestone day', group: 'The day', state: pct(Object.values(m.day).filter(Boolean).length, 24) }, { id: 'celebration', label: 'Celebration plan', state: m.celebration.how ? 'done' : 0 }, { id: 'reflection', label: 'Reflection', group: 'After', state: m.reflection.day ? 'done' : 0 }];
  const body = { overview, plan, readiness, day, celebration, reflection }[sec];
  return h('div', null, pageHead({ eyebrow: 'Goal Planner OS · Milestone Countdown', title: m.name, sub: `${m.type} · ${fmtLong(parse(m.date))}`, actions: [h('a', { class: 'btn', href: '#/goal-planning/milestone' }, icon('arrowL', 15), 'All milestones'), h('button', { class: 'btn danger', onclick: () => confirmBox('Delete this milestone?', 'The plan, readiness scores and reflection will be removed.', 'Delete', () => { ctx.data.milestones.splice(ctx.data.milestones.indexOf(m), 1); ctx.store.save(); ctx.go('goal-planning/milestone'); }, true) }, icon('trash', 15))] }),
    featureLayout({ base: `goal-planning/milestone/${m.id}`, steps, current: sec, content: (body || overview)(ctx, m, cw, d) }));
}

function list(ctx) {
  const ms = [...ctx.data.milestones].sort((a, b) => a.date.localeCompare(b.date));
  return h('div', null, pageHead({ eyebrow: 'Goal Planner OS · Milestone Countdown', title: 'Milestone Countdown Planner', sub: 'Planning backwards from the event reveals, on day one, exactly how many weeks are available and what needs to happen in each.', actions: h('a', { class: 'btn gold', href: '#/goal-planning/milestone/new' }, icon('plus', 16), 'New milestone') }),
    ms.length ? h('div', { class: 'grid g2' }, ms.map(m => { const d = daysTo(m), total = 26 * 7, p = Math.max(0, Math.min(100, 100 - (d / total) * 100)); const done = m.weeks.filter(w => w.status === 'done').length;
      return h('a', { class: 'card ms-card', href: `#/goal-planning/milestone/${m.id}` }, h('div', { class: 'cd', style: { '--p': p } }, h('div', null, h('div', null, h('b', null, d >= 0 ? d : '✓'), h('small', null, d >= 0 ? 'days' : 'done')))),
        h('div', { class: 'grow' }, h('div', { class: 'row', style: { marginBottom: '4px' } }, h('span', { class: 'badge gold' }, icon(TYPE_ICON[m.type] || 'flag', 12), m.type)), h('h3', { class: 'h2' }, m.name), h('div', { class: 'muted small' }, fmtLong(parse(m.date)), ` · ${d >= 0 ? Math.ceil(d / 7) + ' weeks to go' : 'Completed'}`), h('div', { class: 'progress thin', style: { marginTop: '10px' } }, h('i', { style: { width: pct(done, 26) + '%' } })), h('div', { class: 'tiny muted', style: { marginTop: '4px' } }, `${done} of 26 weeks done`)), icon('chevR', 18)); }))
      : h('div', { class: 'card' }, emptyState('flag', 'No milestones yet', 'Starting secondary school, a major exam, a performance, a move. Name it, set the date, and the whole plan builds backwards from there.', h('a', { class: 'btn gold', href: '#/goal-planning/milestone/new' }, icon('plus', 16), 'Plan your first milestone'))));
}

function newPage(ctx) {
  const f = { name: '', date: '', type: 'Exam', readiness: MS_READINESS[0], vision: '' }; const first = ctx.child.name.split(' ')[0];
  const info = h('div', { class: 'callout blue', style: { display: 'none' } });
  const upd = () => { if (!f.date) { info.style.display = 'none'; return; } const d = diffDays(parse(f.date), today()); const wk = Math.ceil(d / 7); info.style.display = 'flex'; info.replaceChildren(h('div', { class: 'ico' }, icon('hourglass', 16)), h('div', null, h('div', { class: 't' }, d < 0 ? 'That date is in the past' : `${wk} week${wk === 1 ? '' : 's'} available (${d} days)`), h('div', { class: 'd' }, d < 0 ? 'Choose a future date.' : wk >= 26 ? 'A full 26 weeks. The plan has room to breathe.' : `The 26-week plan will begin ${26 - wk} week${26 - wk === 1 ? '' : 's'} before today. Weeks already behind you are dimmed, and the early phases compress into what remains.`))); };
  return h('div', null, pageHead({ eyebrow: 'Goal Planner OS · Milestone Countdown', title: 'New milestone', sub: 'Start with the milestone, then work backwards.', actions: h('a', { class: 'btn', href: '#/goal-planning/milestone' }, icon('arrowL', 15), 'Back') }),
    h('div', { class: 'card pad-lg stack', style: { maxWidth: '720px' } },
      field('Milestone name', h('input', { class: 'input', placeholder: 'e.g. 11+ Entrance Exam, School Play Opening Night, First Day at Secondary', oninput: e => f.name = e.target.value }), 'Precision sharpens the focus of every task that follows.'),
      h('div', { class: 'grid g2' }, field('Milestone date', h('input', { class: 'input', type: 'date', min: iso(today()), oninput: e => { f.date = e.target.value; upd(); } }), 'The engine of the planner. Every week is dated from this.'), field('Type', h('select', { class: 'select', onchange: e => f.type = e.target.value }, MS_TYPES.map(t => h('option', null, t))))),
      info,
      field('Current readiness', h('select', { class: 'select', onchange: e => f.readiness = e.target.value }, MS_READINESS.map(t => h('option', null, t))), 'An honest baseline for the readiness tracker.'),
      field('Vision for success', h('textarea', { class: 'textarea', rows: 3, placeholder: `Not "winning" or "passing": what does success actually mean for ${first} at this milestone?`, oninput: e => f.vision = e.target.value }), null),
      h('div', null, h('button', { class: 'btn gold lg', onclick: () => { if (!f.name.trim() || !f.date) { toast('Add a name and a date', 'info'); return; } if (diffDays(parse(f.date), today()) < 0) { toast('Choose a future date', 'info'); return; } const m = create(ctx.data, f); ctx.store.save(); toast('Countdown created'); ctx.go(`goal-planning/milestone/${m.id}`); } }, 'Build the countdown', icon('arrowR', 16)))));
}

const phaseTimeline = (m, cw) => h('div', { class: 'stack-sm' }, h('div', { class: 'phase-bar', style: { gridTemplateColumns: '6fr 10fr 8fr minmax(120px,2fr)' } }, MS_PHASES.map(p => h('div', { class: p.cls }, h('b', null, p.name), h('span', null, `Weeks ${p.weeks[0]} to ${p.weeks[1]}`)))),
  h('div', { class: 'weekline', style: { gridTemplateColumns: 'repeat(26,1fr)' } }, m.weeks.map((w, i) => h('div', { class: (w.status === 'done' ? 'done ' : w.status === 'progress' ? 'part ' : w.status === 'missed' ? 'miss ' : '') + (i + 1 === cw ? 'cur' : ''), style: { fontSize: '10px', height: '28px' }, title: `Week ${i + 1}: ${fmt(weekStart(m, i + 1))}` }, i + 1))));

function overview(ctx, m, cw, d) {
  const wks = Math.max(0, Math.ceil(d / 7)), set = () => ctx.store.save();
  const avail = Math.min(26, wks), ov = m.weeks.map(overall), lastOv = [...ov].reverse().find(Boolean);
  return h('div', { class: 'stack-lg' },
    h('div', { class: 'countdown-hero' }, h('div', null, h('div', { class: 'eyebrow', style: { color: '#FFA766' } }, h('i'), m.type), h('h2', { style: { marginTop: '8px' } }, m.name), h('p', { style: { color: '#B7C4DA', marginTop: '6px' } }, fmtLong(parse(m.date)), d >= 0 ? ` · you have ${avail} week${avail === 1 ? '' : 's'} of preparation available` : ' · completed')),
      h('div', { class: 'cd-nums' }, h('div', null, h('b', null, Math.max(0, wks)), h('span', null, 'weeks')), h('div', null, h('b', null, Math.max(0, d)), h('span', null, 'days')))),
    d >= 0 && d <= 7 ? callout('red', 'flag', 'Milestone week', 'Reduce intensity. Light review only, logistics finalised, early nights. Protect sleep and calm.', h('a', { class: 'btn sm', style: { alignSelf: 'center' }, href: `#/goal-planning/milestone/${m.id}/day` }, 'Open day checklists')) : d < 0 && !m.reflection.day ? callout('blue', 'edit', 'Complete the reflection within 48 hours', 'Write while the details are fresh, then archive it in the Memory & Legacy Vault.', h('a', { class: 'btn sm primary', style: { alignSelf: 'center' }, href: `#/goal-planning/milestone/${m.id}/reflection` }, 'Reflect now')) : null,
    sectionCard('The 26-week countdown', 'Week 26 is milestone week. Dates are calculated from the milestone date.', phaseTimeline(m, cw)),
    h('div', { class: 'grid g4' }, stat('Weeks done', m.weeks.filter(w => w.status === 'done').length, 'of 26', 'checkCircle'), stat('Overall readiness', lastOv ? lastOv + '/5' : '·', lastOv ? (lastOv >= 4 ? 'Ready / strong' : lastOv >= 3 ? 'Developing' : 'Not ready yet') : 'Score weekly', 'activity'), stat('Day checklist', pct(Object.values(m.day).filter(Boolean).length, 24) + '%', '24 items', 'check'), stat('Celebration', m.celebration.how ? 'Planned' : 'Not yet', 'Plan it before the day', 'gift')),
    sectionCard('Milestone details', null, h('div', { class: 'stack' }, h('div', { class: 'grid g3' }, field('Name', bindText(m, 'name', { multiline: false })), field('Date', h('input', { class: 'input', type: 'date', value: m.date, onchange: e => { m.date = e.target.value; set(); ctx.rerender(); } }), 'Changing this re-dates every week.'), field('Type', h('select', { class: 'select', onchange: e => { m.type = e.target.value; set(); } }, MS_TYPES.map(t => h('option', { selected: t === m.type }, t))))),
      h('div', { class: 'grid g2' }, field('Readiness at the start', h('select', { class: 'select', onchange: e => { m.readiness = e.target.value; set(); } }, MS_READINESS.map(t => h('option', { selected: t === m.readiness }, t)))), h('div')), field('Vision for success', bindText(m, 'vision', { rows: 3, placeholder: 'What does success look like for this child at this milestone?' })))),
    h('div', { class: 'grid g4' }, MS_PHASES.map(p => h('div', { class: 'card pad', style: { borderTop: `3px solid ${p.color}` } }, h('div', { class: 'eyebrow', style: { color: p.color } }, `Weeks ${p.weeks[0]} to ${p.weeks[1]}`), h('div', { class: 'h3', style: { margin: '6px 0 2px' } }, p.name), h('div', { class: 'tiny strong muted' }, p.tag), h('p', { class: 'muted small', style: { marginTop: '6px' } }, p.text)))));
}

function plan(ctx, m, cw) {
  const rows = []; let last = null; const t = today(), created = parse(m.created);
  m.weeks.forEach((w, i) => { const n = i + 1, ph = msPhase(n), s = weekStart(m, n), e = addDays(s, 6), past = e < created;
    if (ph.id !== last) { last = ph.id; rows.push(h('div', { class: 'row', style: { marginTop: n > 1 ? '12px' : 0 } }, h('span', { class: 'badge', style: { background: ph.color, color: '#fff' } }, ph.name), h('span', { class: 'muted small' }, ph.tag + '. ' + ph.text))); }
    rows.push(h('div', { class: 'mw' + (past ? ' past' : '') + (n === cw ? ' cur' : '') + (w.status === 'done' ? ' s-done' : w.status === 'missed' ? ' s-miss' : '') }, h('div', { class: 'wk', style: { background: ph.color, opacity: past ? .45 : 1 } }, h('b', null, n), h('span', null, n === 26 ? 'Day' : 'Wk')),
      h('div', { class: 'wb' }, h('div', { class: 'stack-sm' }, h('div', { class: 'mini-label' }, `${fmt(s)} to ${fmt(e)}`, n === cw ? h('span', { class: 'badge gold' }, 'This week') : null, past ? h('span', { class: 'badge' }, 'Before you began') : null),
        h('select', { class: 'select sm', onchange: ev => { w.focus = ev.target.value; ctx.store.save(); } }, MS_FOCUS.map(f => h('option', { selected: f === w.focus }, f)))),
        h('div', null, ['t1', 't2', 't3'].map((k, ti) => h('div', { class: 'action-input' }, h('i', null, ti + 1), bindText(w, k, { rows: 1, placeholder: ti === 0 ? 'Concrete, completable in 7 days' : '…' }))), h('button', { class: 'btn ghost sm', style: { padding: '0 6px', height: '24px' }, onclick: () => { const tp = FOCUS_TASKS[w.focus] || []; ['t1', 't2', 't3'].forEach((k, ti) => { if (!w[k]) w[k] = tp[ti] || ''; }); ctx.store.save(); ctx.rerender(); } }, icon('sparkles', 13), 'Suggest tasks')),
        h('div', { class: 'stack-sm' }, h('select', { class: 'select sm ' + ({ done: 'sel-ok', progress: 'sel-warn', missed: 'sel-bad' }[w.status] || ''), 'aria-label': 'Status', onchange: ev => { w.status = ev.target.value; ctx.store.save(); ctx.rerender(); } }, ST.map(o => h('option', { value: o.value, selected: o.value === w.status }, o.label))), bindText(w, 'notes', { rows: 2, placeholder: 'Parent notes: what you observed, what to adjust' }))))); });
  return h('div', { class: 'stack-lg' }, phaseTimeline(m, cw), h('div', { class: 'stack' }, rows));
}

function readiness(ctx, m, cw) {
  const ov = m.weeks.map(overall), pts = ov.map((v, i) => v == null ? null : [i, v]).filter(Boolean);
  const last = m.weeks.filter(w => overall(w) != null).at(-1);
  let insight = null;
  if (last) { const s = last.scores; if (s.prep >= 4 && s.mind && s.mind <= 2) insight = ['amber', 'Work is happening but the child is not coping emotionally', 'Emotional preparation deserves equal attention to task preparation.']; else if (s.mind >= 4 && s.skills && s.skills <= 2) insight = ['red', 'Confident but not ready: the most dangerous combination', 'It can mask a preparation gap until it is too late to close it. Investigate skills now.']; else if (pts.length >= 3 && pts.at(-1)[1] < pts.at(-3)[1]) insight = ['amber', 'Readiness is trending down', 'A declining overall score mid-preparation is a signal to act weeks before the event, not the week before.']; }
  return h('div', { class: 'stack-lg' }, insight ? callout(insight[0], 'info', insight[1], insight[2]) : callout('blue', 'info', 'Score four dimensions each week, 1 to 5', 'The overall score should trend upwards as preparation progresses. 4 to 5 is ready, 2 to 3 is developing, 1 is not ready yet.'),
    sectionCard('Overall readiness trend', null, pts.length > 1 ? line({ values: ov.map(v => v || 0), labels: ov.map((_, i) => i + 1), max: 5, w: 900, h: 200, markEvery: 3, color: '#F5781E' }) : h('p', { class: 'muted' }, 'Score at least two weeks to see the trend.')),
    h('div', { class: 'card' }, h('div', { class: 'scroll-x' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, h('th', null, 'Week'), READINESS_DIMS.map(([, n]) => h('th', null, n)), h('th', null, 'Overall'))),
      h('tbody', null, m.weeks.map((w, i) => { const n = i + 1, o = overall(w); return h('tr', { style: n === cw ? { background: 'var(--gold-50)' } : null }, h('td', null, h('b', null, n), h('div', { class: 'tiny muted' }, fmt(weekStart(m, n)))),
        READINESS_DIMS.map(([k]) => h('td', null, h('div', { class: 'score' }, [1, 2, 3, 4, 5].map(v => h('button', { class: (w.scores[k] === v ? 'on ' + scTone(v) : ''), onclick: () => { w.scores[k] = w.scores[k] === v ? null : v; ctx.store.save(); ctx.rerender(); } }, v))))),
        h('td', null, o == null ? h('span', { class: 'faint' }, '·') : h('span', { class: 'badge ' + (o >= 4 ? 'green' : o >= 3 ? 'amber' : 'red') }, o))); }))))),
    h('div', { class: 'grid g4' }, READINESS_DIMS.map(([, n, d]) => h('div', { class: 'card pad' }, h('b', null, n), h('p', { class: 'muted small', style: { marginTop: '4px' } }, d)))));
}

function day(ctx, m) {
  const tot = DAY_LISTS.reduce((a, l) => a + l.items.length, 0), done = Object.values(m.day).filter(Boolean).length;
  return h('div', { class: 'stack-lg' }, callout('gold', 'flag', 'Observe without managing', 'At the event itself, the parent\'s role is to be a calm, confident, present witness. The preparation is complete. The child knows what to do.', h('span', { class: 'badge navy', style: { alignSelf: 'center' } }, `${done}/${tot}`)),
    h('div', { class: 'grid g2' }, DAY_LISTS.map(l => h('section', { class: 'card' }, h('div', { class: 'card-head' }, icon(l.ico, 18), h('h3', null, l.title), h('div', { class: 'grow' }), h('span', { class: 'badge' }, `${l.items.filter((_, i) => m.day[l.id + i]).length}/${l.items.length}`)),
      l.items.map((it, i) => { const k = l.id + i, on = !!m.day[k]; return h('button', { class: 'check-item' + (on ? ' on' : ''), onclick: () => { m.day[k] = !on; ctx.store.save(); ctx.rerender(); } }, h('span', { class: 'cb' }, on ? icon('check', 14) : null), h('span', null, it)); })))));
}
function textSections(ctx, m, key, defs, intro, letterKey) {
  return h('div', { class: 'stack-lg' }, intro, defs.map(([k, t, hp], i) => h('div', { class: 'card pad' + (k === letterKey ? ' letter' : '') }, h('div', { class: 'row', style: { marginBottom: '4px' } }, h('span', { class: 'goal-slot' }, String(i + 1).padStart(2, '0')), h('h3', { class: 'h3' }, t)), h('p', { class: 'muted small', style: { marginBottom: '10px' } }, hp), bindText(m[key], k, { rows: k === letterKey ? 7 : 3, placeholder: 'Write freely…' }))));
}
const celebration = (ctx, m) => textSections(ctx, m, 'celebration', CELEBRATION, callout('gold', 'gift', 'Plan it before the day', 'A celebration planned in advance happens whatever the outcome. It recognises the preparation effort, not the result, and gives your child something to look forward to.'));
const reflection = (ctx, m) => textSections(ctx, m, 'reflection', MS_REFLECTION, callout('blue', 'edit', 'Complete within 48 hours', 'While the experience is fresh. Archive it in the Memory & Legacy Vault.'), 'letter');
