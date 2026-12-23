import { h, icon, pageHead, bindText, seg, callout, emptyState, toast, field, pct, uid } from '../../lib/dom.js';
import { AREAS, AREA } from '../../data/areas.js';
import { HABIT_LIBRARY, HABIT_REVIEW, WORD_SUGGESTIONS } from '../../data/habits.js';
import { today, curMonthKey, shiftMonth, monthLabel, daysInMonth, parseMonthKey } from '../../lib/dates.js';
import { radar, bars, line } from '../../lib/charts.js';
import { areaIcon, stat, sectionCard, readonlyNote, featureLayout } from './common.js';

const MIN = 5, MAX = 15;
const monthOf = (ctx, mk) => ctx.data.habits[mk] || (ctx.data.habits[mk] = { word: '', selected: [], ticks: {}, review: {}, setupDone: false });
const selMonth = ctx => ctx.store.state.settings.habitMonth || curMonthKey();
const elapsed = mk => { const t = today(), n = daysInMonth(mk), { y, m } = parseMonthKey(mk), cur = curMonthKey(); if (mk === cur) return t.getDate(); return new Date(y, m, 1) > t ? 0 : n; };

function streakOf(days, upTo) { const set = new Set(days); let d = upTo, n = 0; if (!set.has(d)) d--; while (d >= 1 && set.has(d)) { n++; d--; } return n; }
function bestStreak(days) { const s = [...new Set(days)].sort((a, b) => a - b); let best = 0, run = 0, prev = -9; s.forEach(d => { run = d === prev + 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; }); return best; }
function metrics(m, mk) {
  const n = daysInMonth(mk), e = elapsed(mk), sel = m.selected, ticks = sel.reduce((a, x) => a + (m.ticks[x.id] || []).length, 0);
  const daily = Array.from({ length: n }, (_, i) => sel.filter(x => (m.ticks[x.id] || []).includes(i + 1)).length);
  const byArea = AREAS.map(ar => { const hs = sel.filter(x => x.area === ar.id); const t = hs.reduce((a, x) => a + (m.ticks[x.id] || []).length, 0); return { ar, n: hs.length, t, p: hs.length && e ? t / (hs.length * e) : 0 }; });
  const weeks = [0, 1, 2, 3, 4].map(w => { const ds = Array.from({ length: 7 }, (_, i) => w * 7 + i + 1).filter(d => d <= n); return { t: ds.reduce((a, d) => a + daily[d - 1], 0), poss: ds.filter(d => d <= e).length * sel.length }; });
  const best = Math.max(0, ...daily), bestDay = daily.indexOf(best) + 1;
  return { n, e, ticks, daily, byArea, weeks, poss: sel.length * e, best, bestDay, bestStreak: Math.max(0, ...sel.map(x => bestStreak(m.ticks[x.id] || []))) };
}

export function render(ctx) {
  const mk = selMonth(ctx), m = monthOf(ctx, mk), [sec = 'today'] = ctx.parts, isChild = ctx.role === 'child', first = ctx.child.name.split(' ')[0];
  const mt = metrics(m, mk);
  if (sec === 'today' && !m.selected.length && mk === curMonthKey() && !ctx.store.state.settings.habitHint) { /* fallthrough to empty state in today */ }
  const steps = [{ id: 'today', label: 'Today', group: 'Daily', state: '' }, { id: 'grid', label: 'Month grid', state: '' }, { id: 'charts', label: 'Charts & progress', state: '' },
    { id: 'setup', label: 'Habit library & setup', group: 'Monthly ritual', state: m.setupDone ? 'done' : m.selected.length ? 50 : 0 }, { id: 'review', label: 'Monthly review', state: Object.values(m.review).filter(Boolean).length >= 5 ? 'done' : Object.values(m.review).some(Boolean) ? 40 : 0 }];
  const views = { today: todayView, grid, charts, setup, review };
  const body = (views[sec] || todayView)(ctx, m, mk, mt, isChild, first);
  const mo = h('div', { class: 'row', style: { gap: '4px' } }, h('button', { class: 'btn sm', onclick: () => shiftM(ctx, mk, -1) }, icon('chevL', 16)), h('span', { class: 'badge navy', style: { height: '30px', padding: '0 12px', fontSize: '13px' } }, monthLabel(mk)), h('button', { class: 'btn sm', onclick: () => shiftM(ctx, mk, 1) }, icon('chevR', 16)));
  return h('div', null, pageHead({ eyebrow: 'Goal Planner OS · Habit Tracker', title: isChild ? `${first}'s habits` : 'Habit Tracker', sub: isChild ? 'Every tick is a step towards who you are becoming.' : `The only ORCHARDS product ${first} owns. You set it up together; ${first} fills it in and reads the charts.`, actions: mo }),
    !isChild && sec !== 'setup' ? readonlyNote(first, `Parent view is read-only. This tracker belongs to ${first}. Your role is to choose habits together, review weekly, and ask one open question.`) : null,
    featureLayout({ base: 'goal-planning/habits', steps, current: sec in { today: 1, grid: 1, charts: 1, setup: 1, review: 1 } ? sec : 'today', content: body }));
}
function shiftM(ctx, mk, d) { ctx.store.state.settings.habitMonth = shiftMonth(mk, d); ctx.store.save(); ctx.rerender(); }
function emptySetup(ctx, first) { return h('div', { class: 'card' }, emptyState('checkCircle', 'No habits chosen for this month yet', `A 15-minute parent and child ritual: browse the library together, choose 5 to 15 habits, and pick ${first}'s word of the month.`, h('a', { class: 'btn gold', href: '#/goal-planning/habits/setup' }, 'Start the setup ritual', icon('arrowR', 15)))); }

function tick(ctx, m, h2, day, mk) {
  const arr = m.ticks[h2.id] || (m.ticks[h2.id] = []); const i = arr.indexOf(day);
  if (i >= 0) arr.splice(i, 1); else { arr.push(day); if (arr.length && streakOf(arr, day) % 7 === 0) toast(`${streakOf(arr, day)}-day streak on "${h2.name}"!`, 'flame'); }
  ctx.store.save(); ctx.rerender();
}

// ---------- Today (child-facing)

function todayView(ctx, m, mk, mt, isChild, first) {
  const isCur = mk === curMonthKey(), d = isCur ? new Date().getDate() : mt.e;
  if (!m.selected.length) return emptySetup(ctx, first);
  const doneToday = m.selected.filter(x => (m.ticks[x.id] || []).includes(d)).length, p = pct(doneToday, m.selected.length);
  const sorted = [...m.selected].sort((a, b) => AREAS.findIndex(x => x.id === a.area) - AREAS.findIndex(x => x.id === b.area));
  return h('div', { class: 'stack-lg' },
    h('div', { class: 'habit-hero' }, h('div', null, h('div', { class: 'eyebrow' }, h('i'), isCur ? new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : monthLabel(mk)),
      h('h2', { style: { marginTop: '8px' } }, p === 100 ? `Every habit done. Brilliant, ${first}!` : isChild ? `Hi ${first}, what have you done today?` : `${first}'s day so far`), m.word ? h('p', { style: { marginTop: '8px' }, class: 'muted' }, 'My word this month: ', h('b', { style: { color: 'var(--ink)', fontFamily: 'var(--display)', fontSize: '20px' } }, m.word)) : null),
      h('div', { class: 'big-ring', style: { '--p': p } }, h('div', null, h('div', null, h('b', null, `${doneToday}/${m.selected.length}`), h('small', null, 'today'))))),
    !isCur ? callout('amber', 'info', 'Viewing another month', 'Daily ticking is for the current month. Use the grid to adjust past days.') : null,
    h('div', { class: 'grid g2' }, sorted.map(x => { const ar = AREA[x.area], on = (m.ticks[x.id] || []).includes(d), sk = streakOf(m.ticks[x.id] || [], d);
      return h('button', { class: 'today-habit' + (on ? ' done' : ''), style: { '--hc': ar.color }, disabled: !isChild || !isCur, onclick: () => tick(ctx, m, x, d, mk) },
        h('div', { class: 'box' }, on ? icon('check', 20) : null), h('div', { class: 'grow' }, h('div', { class: 'nm' }, x.name), h('div', { class: 'tiny muted row', style: { gap: '6px', marginTop: '2px' } }, h('span', { class: 'dot-area', style: { background: ar.color } }), ar.name)),
        sk >= 2 ? h('span', { class: 'streak' }, icon('flame', 15), sk) : null); })),
    h('div', { class: 'grid g4' }, stat('Ticks earned', mt.ticks, `of ${mt.poss} so far`, 'check'), stat('Completion', mt.poss ? pct(mt.ticks, mt.poss) + '%' : '·', 'Even 60% is a good foundation', 'activity'), stat('Best streak', h('span', null, mt.bestStreak, h('small', null, 'days')), 'Single habit', 'flame'), stat('Best day', mt.best ? `${mt.best}` : '·', mt.best ? `habits on day ${mt.bestDay}` : 'Tick to start', 'trophy')));
}

// ---------- Grid
function grid(ctx, m, mk, mt, isChild, first) {
  if (!m.selected.length) return emptySetup(ctx, first);
  const n = mt.n, { y, m: mi } = parseMonthKey(mk), isCur = mk === curMonthKey(), td = new Date().getDate();
  const sorted = [...m.selected].sort((a, b) => AREAS.findIndex(x => x.id === a.area) - AREAS.findIndex(x => x.id === b.area));
  const head = h('tr', null, h('th', { class: 'hn' }, ''), Array.from({ length: n }, (_, i) => h('th', { class: (i + 1) % 7 === 0 ? 'wk-end' : '' }, i + 1)), h('th', { class: 'tot' }, 'Total'), h('th', { class: 'tot' }, '%'));
  const rows = sorted.map(x => { const ar = AREA[x.area], arr = m.ticks[x.id] || [];
    return h('tr', null, h('td', { class: 'hn' }, h('div', { class: 'hn-in' }, h('span', { class: 'dot-area', style: { background: ar.color } }), h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, x.name))),
      Array.from({ length: n }, (_, i) => { const d = i + 1, on = arr.includes(d), fut = (isCur && d > td) || (new Date(y, mi, 1) > new Date() ), we = [0, 6].includes(new Date(y, mi, d).getDay());
        return h('td', { class: 'cell' + (d % 7 === 0 ? ' wk-end' : '') }, h('button', { class: 'cellb' + (on ? ' on' : '') + (fut ? ' future' : '') + (we ? ' we' : '') + (isCur && d === td ? ' today' : ''), style: { '--hc': ar.color }, disabled: !isChild, 'aria-label': `${x.name}, day ${d}`, onclick: () => tick(ctx, m, x, d, mk) }, on ? icon('check', 13) : null)); }),
      h('td', { class: 'tot', style: { color: ar.color } }, arr.length), h('td', { class: 'tot' }, mt.e ? pct(arr.length, mt.e) + '%' : '·')); });
  const foot = h('tr', null, h('td', { class: 'hn', style: { fontSize: '11px', letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--muted)' } }, 'Daily total'), mt.daily.map((v, i) => h('td', { class: i % 7 === 6 ? 'wk-end' : '' }, v || '')), h('td', { class: 'tot' }, mt.ticks), h('td'));
  return h('div', { class: 'card pad' }, h('div', { class: 'scroll-x' }, h('table', { class: 'hgrid' }, h('thead', null, head), h('tbody', null, rows), h('tfoot', null, foot))));
}

// ---------- Charts
function charts(ctx, m, mk, mt, isChild, first) {
  if (!m.selected.length) return emptySetup(ctx, first);
  const lab = ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Wk 5'].slice(0, Math.ceil(mt.n / 7));
  const active = mt.byArea.filter(a => a.n);
  const weak = [...active].sort((a, b) => a.p - b.p)[0], strong = [...active].sort((a, b) => b.p - a.p)[0];
  return h('div', { class: 'stack-lg' },
    h('div', { class: 'grid g4' }, stat('Habits tracking', m.selected.length, `${MIN} to ${MAX} is the sweet spot`, 'layers'), stat('Ticks earned', `${mt.ticks}`, `of ${mt.poss} possible`, 'check'), stat('Completion', mt.poss ? pct(mt.ticks, mt.poss) + '%' : '·', 'This month so far', 'activity'), stat('Best streak', h('span', null, mt.bestStreak, h('small', null, 'days')), 'Single habit', 'flame')),
    h('div', { class: 'grid g2' },
      h('div', { class: 'card chart-card' }, h('div', { class: 'card-head' }, h('div', { class: 'grow' }, h('h3', null, 'Weekly completion'), h('div', { class: 'sub' }, 'Habits completed each week')), h('span', { class: 'badge' }, 'Chart 1')), h('div', { style: { padding: '12px 16px 8px' } }, bars({ labels: lab, series: [mt.weeks.slice(0, lab.length).map(w => w.t)], colors: ['#F5781E'], sub: mt.weeks.slice(0, lab.length).map(w => w.poss ? pct(w.t, w.poss) + '%' : '') })), h('p', { class: 'muted small', style: { padding: '0 20px 16px' } }, 'Rising bars are the most motivating visual. A lower week is a problem to solve together, not a verdict.')),
      h('div', { class: 'card chart-card' }, h('div', { class: 'card-head' }, h('div', { class: 'grow' }, h('h3', null, 'Life area balance'), h('div', { class: 'sub' }, 'Completion across the 10 areas')), h('span', { class: 'badge' }, 'Chart 2')), h('div', { style: { padding: '8px 16px 8px' } }, radar({ labels: AREAS.map(a => a.name), values: mt.byArea.map(a => a.p), colors: AREAS.map(a => a.color), fill: '#F52390' })), h('p', { class: 'muted small', style: { padding: '0 20px 16px' } }, strong && weak ? `A rounder shape means more balance. ${strong.ar.name} is strongest; ${weak.ar.name} has the most room to grow.` : 'Choose habits across more areas for a rounder shape.'))),
    h('div', { class: 'card chart-card' }, h('div', { class: 'card-head' }, h('div', { class: 'grow' }, h('h3', null, 'Daily totals'), h('div', { class: 'sub' }, 'Rhythm and momentum across the month')), h('span', { class: 'badge' }, 'Chart 3')), h('div', { style: { padding: '12px 16px 8px' } }, line({ values: mt.daily.slice(0, Math.max(mt.e, 1)), labels: mt.daily.map((_, i) => i + 1), max: Math.max(m.selected.length, 1), w: 900, h: 240 })), h('p', { class: 'muted small', style: { padding: '0 20px 16px' } }, 'Are weekends lower than weekdays? Does it dip in week three? These patterns reveal the structure this child needs.')),
    sectionCard('Weekly review: parent and child, together', 'Sit alongside. Ask one open question and listen.', h('ul', { class: 'muted', style: { margin: 0, paddingLeft: '18px', lineHeight: 1.8 } }, h('li', null, 'Review last week\'s rows and celebrate the streaks, specifically.'), h('li', null, 'Which habit was missed most? Problem-solve why, without criticism.'), h('li', null, 'Ask: "Which week was your strongest? What was different about it?"'))));
}

// ---------- Setup ritual
function setup(ctx, m, mk, mt, isChild, first) {
  const has = id => m.selected.some(x => x.id === id), n = m.selected.length;
  const toggle = (id, area, name) => { if (has(id)) m.selected = m.selected.filter(x => x.id !== id); else { if (n >= MAX) { toast(`Maximum ${MAX} habits. Fewer, tracked consistently, grows more.`, 'info'); return; } m.selected.push({ id, area, name }); } ctx.store.save(); ctx.rerender(); };
  const meter = h('div', { class: 'card pad', style: { position: 'sticky', top: 'calc(var(--topbar) + 12px)', zIndex: 5, boxShadow: 'var(--shadow-2)' } },
    h('div', { class: 'row between wrap' }, h('div', null, h('div', { class: 'strong' }, `${n} habit${n === 1 ? '' : 's'} chosen`), h('div', { class: 'muted small' }, n < MIN ? `Choose at least ${MIN - n} more. Start with 5 to 8 in the first month.` : n > 8 ? 'That is a lot. Fewer, tracked consistently, produce more growth.' : 'A strong start. Add more only when these feel embedded.')),
      h('div', { class: 'row' }, h('div', { class: 'row', style: { gap: '3px' } }, Array.from({ length: MAX }, (_, i) => h('i', { style: { width: '10px', height: '22px', borderRadius: '4px', background: i < n ? (m.selected[i] ? AREA[m.selected[i].area].color : '#ccc') : 'var(--grey-bg)' } }))))));
  const lib = h('div', { class: 'grid g2' }, AREAS.map(ar => h('div', { class: 'lib-area' }, h('div', { class: 'lh' }, areaIcon(ar.id, 14, 'sm'), h('b', null, ar.name), h('span', { class: 'tiny muted', style: { marginLeft: 'auto' } }, `${m.selected.filter(x => x.area === ar.id).length} chosen`)),
    HABIT_LIBRARY[ar.id].map((name, i) => { const id = `lib:${ar.id}:${i}`; return h('button', { class: 'lib-item' + (has(id) ? ' on' : ''), style: { '--hc': ar.color }, onclick: () => toggle(id, ar.id, name) }, h('span', { class: 'cb' }, has(id) ? icon('check', 13) : null), name); }),
    ...m.selected.filter(x => x.area === ar.id && x.id.startsWith('cu')).map(x => h('button', { class: 'lib-item on', style: { '--hc': ar.color }, onclick: () => toggle(x.id, ar.id, x.name) }, h('span', { class: 'cb' }, icon('check', 13)), x.name, h('span', { class: 'badge', style: { marginLeft: 'auto' } }, 'Mine'))),
    h('div', { style: { padding: '8px 10px' } }, h('input', { class: 'input sm', placeholder: `+ Add my own ${ar.name.toLowerCase()} habit (press Enter)`, onkeydown: e => { if (e.key === 'Enter' && e.target.value.trim()) { if (n >= MAX) { toast(`Maximum ${MAX} habits`, 'info'); return; } m.selected.push({ id: uid('cu'), area: ar.id, name: e.target.value.trim() }); ctx.store.save(); ctx.rerender(); } } })))));
  const confirmBtn = h('button', { class: 'btn gold lg', onclick: () => { m.setupDone = true; ctx.store.save(); toast('Habits confirmed. Let the colour fill!'); ctx.go('goal-planning/habits'); } }, icon('check', 18), m.setupDone ? 'Update and return' : 'Confirm and start tracking');
  const hintEl = h('span', { class: 'muted small', style: { marginLeft: '12px' } });
  function refreshConfirm() { const ok = n >= MIN && (m.word || '').trim(); confirmBtn.disabled = !ok; hintEl.textContent = ok ? '' : `Needs ${MIN}+ habits and a word`; }
  refreshConfirm();
  return h('div', { class: 'stack-lg' },
    callout('gold', 'sparkles', 'The 15-minute setup ritual', `Do this together on or before the first of the month. Browse the library, agree on ${MIN} to ${MAX} habits that match this month's goals, then ${first} picks a word.`),
    h('div', { class: 'row' }, h('span', { class: 'badge navy' }, '1'), h('h3', { class: 'h3' }, 'Browse the library and choose habits')), meter, lib,
    h('div', { class: 'row' }, h('span', { class: 'badge navy' }, '2'), h('h3', { class: 'h3' }, `${first}'s word of the month`)),
    h('div', { class: 'card pad stack' }, h('input', { class: 'input', style: { fontSize: '24px', fontFamily: 'var(--display)', maxWidth: '340px', padding: '12px 16px' }, placeholder: 'One word', value: m.word || '', oninput: e => { m.word = e.target.value; ctx.store.save(); refreshConfirm(); } }), h('div', { class: 'vision-prompts', style: { marginTop: 0 } }, WORD_SUGGESTIONS.map(w => h('button', { onclick: () => { m.word = w; ctx.store.save(); ctx.rerender(); } }, w)))),
    h('div', { class: 'row' }, h('span', { class: 'badge navy' }, '3'), h('h3', { class: 'h3' }, 'Confirm')),
    h('div', null, confirmBtn, hintEl));
}

// ---------- Monthly review (child-written)
function review(ctx, m, mk, mt, isChild, first) {
  return h('div', { class: 'stack-lg' }, h('div', { class: 'card pad row wrap', style: { gap: '24px' } }, h('div', null, h('div', { class: 'k muted small strong' }, 'My score this month'), h('div', { class: 'row', style: { alignItems: 'baseline', gap: '8px' } }, h('span', { class: 'word-big', style: { fontSize: '48px' } }, mt.ticks), h('span', { class: 'muted' }, `of ${mt.poss} · ${mt.poss ? pct(mt.ticks, mt.poss) : 0}%`))), h('div', { class: 'grow muted small' }, isChild ? 'Your words. Your growth. Be honest and be kind to yourself.' : `Written by ${first}. You can read it, but only they write it.`)),
    HABIT_REVIEW.map(([k, t, hp], i) => h('div', { class: 'card pad' + (k === 'letter' ? ' letter' : '') }, h('div', { class: 'row', style: { marginBottom: '4px' } }, h('span', { class: 'goal-slot' }, String(i + 1).padStart(2, '0')), h('h3', { class: 'h3' }, t)), h('p', { class: 'muted small', style: { marginBottom: '10px' } }, hp), bindText(m.review, k, { rows: k === 'letter' ? 5 : 2, placeholder: isChild ? 'Write here…' : '', readOnly: !isChild }))));
}
