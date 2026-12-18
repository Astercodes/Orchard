import { h, icon, pageHead, bindText, seg, callout, emptyState, toast, drawer, uid, pct, confirmBox, field } from '../../lib/dom.js';
import { AREAS, AREA, GOAL_BANK, goalQuality } from '../../data/areas.js';
import { MONTH_REFLECT } from '../../data/prompts.js';
import { today, curMonthKey, shiftMonth, monthLabel, parseMonthKey, MON, daysInMonth } from '../../lib/dates.js';
import { areaIcon, areaDot, stat, sectionCard, statusTone } from './common.js';

const PRI = [{ value: 'high', label: 'High', icon: 'star', title: 'Must happen this month. Non-negotiable.' }, { value: 'medium', label: 'Medium', title: 'Important but flexible.' }, { value: 'low', label: 'Low', title: 'Worth tracking, not essential.' }];
const MID = [{ value: 'on', label: 'On track', color: 'green' }, { value: 'attention', label: 'Needs attention', color: 'amber' }, { value: 'off', label: 'Off track', color: 'red' }];
const END = [{ value: 'complete', label: 'Complete', color: 'green' }, { value: 'progress', label: 'In progress', color: 'amber' }, { value: 'missed', label: 'Missed', color: 'red' }, { value: 'notstarted', label: 'Not started', color: 'grey' }];

const sheetOf = (data, mk) => data.monthly[mk] || (data.monthly[mk] = { focusWord: '', goals: [], reflection: {} });
const norm = s => (s || '').trim().toLowerCase().replace(/\s+/g, ' ');

export function render(ctx) {
  const [a] = ctx.parts;
  return a === 'heatmap' ? heatmap(ctx) : sheet(ctx, /^\d{4}-\d{2}$/.test(a || '') ? a : curMonthKey());
}

function views(active, mk) {
  return h('div', { class: 'seg' }, h('a', { href: `#/goal-planning/monthly/${mk}`, class: active === 'sheet' ? 'on' : '', style: viewBtn() }, icon('calendar', 14), 'Monthly sheet'), h('a', { href: '#/goal-planning/monthly/heatmap', class: active === 'heat' ? 'on' : '', style: viewBtn() }, icon('grid', 14), 'Annual heat map'));
}
const viewBtn = () => ({ height: '28px', padding: '0 11px', borderRadius: '7px', fontWeight: 600, fontSize: '12.5px', display: 'inline-flex', alignItems: 'center', gap: '6px' });
// 'on' state styling for anchor-based seg
const style = document.createElement('style'); style.textContent = '.seg a{color:var(--muted)}.seg a.on{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(16,24,40,.1)}'; document.head.append(style);

function sheet(ctx, mk) {
  const { data, child } = ctx, sh = sheetOf(data, mk), t = today(), cur = curMonthKey();
  const isCur = mk === cur, day = t.getDate(), nDays = daysInMonth(mk);
  const goals = sh.goals, total = goals.length;
  const done = goals.filter(g => g.status === 'complete').length;
  const high = goals.filter(g => g.priority === 'high').length;
  const reviewed = goals.filter(g => g.mid && g.mid !== 'none').length;
  const firstName = child.name.split(' ')[0];
  const upd = () => ctx.store.save();

  const rerender = () => { ctx.store.save(); ctx.rerender(); };
  const phase = isCur ? (day <= 3 ? ['blue', 'sparkles', 'Start of month: set the direction', 'Write 1 to 3 goals per life area, set priority honestly, then the success criteria, then what you will do. About 45 to 60 minutes.']
    : day >= 14 && day <= 16 ? ['amber', 'clock', 'The mid-month check-in window is open', 'Review every goal with ' + firstName + '. A goal off track today can still be recovered. 10 to 15 minutes.']
    : day >= nDays - 3 ? ['amber', 'checkCircle', 'Month-end: mark status honestly', 'Mark the status you observe, not the status you hoped for. Then write the reflection and carry goals forward.'] : null) : null;

  const rail = h('nav', { class: 'area-rail' }, h('div', { class: 'mini-label', style: { padding: '0 10px' } }, 'Life areas'),
    AREAS.map(ar => { const gs = goals.filter(g => g.area === ar.id), d = gs.filter(g => g.status === 'complete').length;
      return h('a', { href: '#', onclick: e => { e.preventDefault(); document.getElementById('area-' + ar.id).scrollIntoView({ behavior: 'smooth', block: 'start' }); } },
        h('span', { class: 'ring', style: { '--p': gs.length ? pct(d, gs.length) : 0, '--c': ar.color } }), ar.name, h('span', { class: 'tiny faint', style: { marginLeft: 'auto' } }, gs.length || '')); }));

  const areaSections = AREAS.map(ar => {
    const gs = goals.filter(g => g.area === ar.id);
    return h('section', { class: 'area-sec', id: 'area-' + ar.id },
      h('div', { class: 'area-head' }, areaIcon(ar.id, 17), h('div', { class: 'grow' }, h('h3', null, ar.name), h('p', null, ar.blurb)), h('span', { class: 'badge' }, `${gs.length} / 3`)),
      h('div', { class: 'stack' }, gs.map((g, i) => goalCard(g, i, sh, ctx, mk, rerender, upd)),
        gs.length < 3 ? h('button', { class: 'add-goal', onclick: () => { goals.push({ id: uid('g'), area: ar.id, text: '', priority: 'medium', success: '', parentHelps: '', mid: 'none', status: 'notstarted', notes: '' }); rerender(); } }, icon('plus', 16), gs.length ? 'Add another goal' : `Add a ${ar.name} goal`) : null));
  });

  const next = shiftMonth(mk, 1);
  return h('div', null,
    pageHead({ eyebrow: 'Goal Planner OS · Monthly Goal Sheet', title: monthLabel(mk), sub: 'One sheet per child per month, covering all ten life areas. Seven columns, three touch-points, one honest record.',
      actions: [views('sheet', mk),
        h('div', { class: 'row', style: { gap: '4px' } }, h('a', { class: 'btn sm', href: `#/goal-planning/monthly/${shiftMonth(mk, -1)}`, 'aria-label': 'Previous month' }, icon('chevL', 16)), isCur ? null : h('a', { class: 'btn sm', href: '#/goal-planning/monthly' }, 'Today'), h('a', { class: 'btn sm', href: `#/goal-planning/monthly/${next}`, 'aria-label': 'Next month' }, icon('chevR', 16))),
        h('button', { class: 'btn', onclick: () => bankDrawer(goals, rerender) }, icon('sparkles', 16), 'Goal bank')] }),
    h('div', { class: 'grid g4', style: { marginBottom: '16px' } },
      stat('Goals set', h('span', null, total, h('small', null, '/ 30')), total ? `${new Set(goals.map(g => g.area)).size} of 10 areas covered` : 'Start with one per area', 'target'),
      stat('Completed', total ? pct(done, total) + '%' : '·', `${done} of ${total} goals`, 'checkCircle'),
      stat('High priority', h('span', { style: { color: high > 5 ? 'var(--red)' : '' } }, high, h('small', null, 'aim 3 to 5')), high > 5 ? 'Too many. When everything is High, nothing is.' : 'Apply the honesty test', 'star'),
      stat('Mid-month reviewed', total ? `${reviewed}/${total}` : '·', isCur && day < 14 ? 'Check-in opens on day 14' : 'Goals checked in', 'clock')),
    phase ? h('div', { style: { marginBottom: '16px' } }, callout(phase[0], phase[1], phase[2], phase[3])) : null,
    h('div', { class: 'card pad', style: { marginBottom: '22px', display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' } },
      h('div', { class: 'avatar' }, child.name.trim()[0]), h('div', { class: 'grow' }, h('div', { class: 'strong' }, child.name), h('div', { class: 'muted small' }, child.parent ? `Parent / carer: ${child.parent}` : 'Monthly profile')),
      h('div', { style: { width: '260px', maxWidth: '100%' } }, field('Month focus word', bindText(sh, 'focusWord', { multiline: false, placeholder: 'e.g. Consistency' })))),
    h('div', { class: 'sheet-layout' }, rail, h('div', { class: 'stack-lg', style: { minWidth: 0 } }, areaSections,
      closeOut(sh, mk, ctx, rerender, done, total))));
}

function goalCard(g, i, sh, ctx, mk, rerender, upd) {
  const q = h('div', { class: 'q-hint' });
  const setQ = v => { const r = goalQuality(v); q.replaceChildren(...(r ? [icon(r.ok ? 'check' : 'info', 14), r.msg] : [])); q.className = 'q-hint' + (r && r.ok ? ' ok' : ''); q.style.display = r ? 'flex' : 'none'; };
  setQ(g.text);
  const streak = stuckCount(ctx.data, g, mk);
  return h('article', { class: 'goal s-' + (g.status || 'notstarted') },
    h('div', { class: 'goal-main' },
      h('div', { class: 'row' }, h('span', { class: 'goal-slot' }, `Goal ${i + 1}`), streak >= 2 ? h('span', { class: 'badge amber', title: 'This goal has appeared three months running without reaching Complete. Is it too vague, too ambitious, unsupported, or out of guilt rather than intention?' }, icon('rotate', 12), `Month ${streak + 1} without Complete`) : null,
        h('div', { class: 'grow' }), seg({ options: PRI, value: g.priority, onChange: v => { g.priority = v; rerender(); } }),
        h('button', { class: 'btn ghost sm', title: 'Remove goal', onclick: () => confirmBox('Remove this goal?', 'It will be removed from this month\'s sheet.', 'Remove', () => { sh.goals.splice(sh.goals.indexOf(g), 1); rerender(); }, true) }, icon('trash', 15))),
      bindText(g, 'text', { placeholder: 'Be specific: "Read one non-fiction book and finish every chapter summary"', cls: 'goal-title bare', onInput: setQ }), q,
      h('div', { class: 'grid g2', style: { gap: '14px' } },
        h('div', null, h('div', { class: 'mini-label' }, 'Success criteria'), bindText(g, 'success', { placeholder: 'Present tense, as if the month has ended: "She reads independently for 20 minutes every school evening."' })),
        h('div', null, h('div', { class: 'mini-label' }, 'How parent helps'), bindText(g, 'parentHelps', { placeholder: 'A concrete action: "I will sit beside her for 15 minutes before she opens her phone."' })))),
    h('div', { class: 'goal-side' },
      h('div', null, h('div', { class: 'mini-label' }, icon('clock', 13), 'Mid-month check · day 14 to 16'), seg({ kind: 'status', options: MID, value: g.mid, onChange: v => { g.mid = g.mid === v ? 'none' : v; rerender(); } })),
      h('div', null, h('div', { class: 'mini-label' }, icon('checkCircle', 13), 'Month-end status'), seg({ kind: 'status', options: END, value: g.status, onChange: v => { g.status = v; rerender(); } })),
      h('div', null, h('div', { class: 'mini-label' }, 'Notes'), bindText(g, 'notes', { placeholder: 'What happened? What did the child say or do?' }))));
}

// how many previous consecutive months the same goal (area + text) was set and not Complete
function stuckCount(data, g, mk) {
  if (!g.text.trim()) return 0; let n = 0, k = mk;
  for (let i = 0; i < 2; i++) { k = shiftMonth(k, -1); const s = data.monthly[k]; const m = s && s.goals.find(x => x.area === g.area && norm(x.text) === norm(g.text)); if (m && m.status !== 'complete') n++; else break; }
  return n;
}

function closeOut(sh, mk, ctx, rerender, done, total) {
  const open = sh.goals.filter(g => g.status !== 'complete');
  const nextKey = shiftMonth(mk, 1);
  return sectionCard('Month-end reflection', 'Complete this on days 28 to 31 while the month is fresh.',
    h('div', { class: 'stack' },
      h('div', { class: 'grid g2' }, MONTH_REFLECT.map(([k, label]) => h('div', null, h('div', { class: 'mini-label' }, label), bindText(sh.reflection, k, { rows: 2, placeholder: 'Write freely…' })))),
      h('div', { class: 'callout gold' }, h('div', { class: 'ico' }, icon('info', 16)), h('div', { class: 'grow' }, h('div', { class: 't' }, 'Honesty rule'), h('div', { class: 'd' }, 'Mark the status you observe, not the status you hoped for. In Progress is not a failure: it is accurate information that the goal continues next month.'))),
      h('div', { class: 'row wrap' }, h('button', { class: 'btn gold', disabled: !open.length, onclick: () => carry(ctx, sh, nextKey, rerender) }, icon('rotate', 16), `Carry ${open.length} unfinished goal${open.length === 1 ? '' : 's'} into ${monthLabel(nextKey)}`),
        h('a', { class: 'btn', href: `#/goal-planning/monthly/${nextKey}` }, `Open ${monthLabel(nextKey)}`, icon('arrowR', 15)), h('a', { class: 'btn ghost', href: '#/goal-planning/monthly/heatmap' }, 'See annual heat map'))));
}
function carry(ctx, sh, nextKey, rerender) {
  const nx = sheetOf(ctx.data, nextKey); let n = 0;
  sh.goals.filter(g => g.status !== 'complete' && g.text.trim()).forEach(g => {
    if (nx.goals.some(x => x.area === g.area && norm(x.text) === norm(g.text))) return;
    if (nx.goals.filter(x => x.area === g.area).length >= 3) return;
    nx.goals.push({ ...g, id: uid('g'), mid: 'none', status: 'notstarted', notes: '' }); n++;
  });
  ctx.store.save(); toast(n ? `${n} goal${n > 1 ? 's' : ''} carried into ${monthLabel(nextKey)}` : 'Nothing new to carry forward'); rerender();
}

function bankDrawer(goals, rerender) {
  let area = AREAS[0].id; const list = h('div', { class: 'stack-sm' }), tabs = h('div', { class: 'row wrap', style: { marginBottom: '14px' } });
  const close = drawer({ title: 'Goal bank', body: h('div', null, h('p', { class: 'muted small', style: { marginBottom: '12px' } }, 'Tap an idea to add it to the sheet, then adapt it: add a number and a frequency.'), tabs, list) });
  function draw() {
    tabs.replaceChildren(...AREAS.map(a => h('button', { class: 'pill-btn' + (a.id === area ? ' on' : ''), onclick: () => { area = a.id; draw(); } }, h('span', { class: 'dot-area', style: { background: a.color } }), a.name)));
    list.replaceChildren(...GOAL_BANK[area].map(t => h('button', { class: 'btn', style: { height: 'auto', padding: '10px 12px', whiteSpace: 'normal', textAlign: 'left', justifyContent: 'flex-start' }, onclick: () => {
      if (goals.filter(g => g.area === area).length >= 3) { toast('That area already has 3 goals', 'info'); return; }
      goals.push({ id: uid('g'), area, text: t, priority: 'medium', success: '', parentHelps: '', mid: 'none', status: 'notstarted', notes: '' }); toast('Added to sheet'); close(); rerender(); } }, icon('plus', 15), t)));
  } draw();
}

// ---------------- Annual summary heat map
function heatmap(ctx) {
  const { data } = ctx; const t = today(); let year = ctx.store.state.settings.heatYear || t.getFullYear();
  const cell = (ar, m) => { const s = data.monthly[`${year}-${String(m + 1).padStart(2, '0')}`]; const gs = s ? s.goals.filter(g => g.area === ar.id && g.text.trim()) : []; if (!gs.length) return null; if (`${year}-${String(m + 1).padStart(2, '0')}` >= curMonthKey() && gs.every(g => (g.status || 'notstarted') === 'notstarted')) return null; return { p: pct(gs.filter(g => g.status === 'complete').length, gs.length), n: gs.length, d: gs.filter(g => g.status === 'complete').length }; };
  const rows = AREAS.map(ar => ({ ar, cells: Array.from({ length: 12 }, (_, m) => cell(ar, m)) }));
  const avg = r => { const v = r.cells.filter(Boolean); return v.length ? Math.round(v.reduce((a, c) => a + c.p, 0) / v.length) : null; };
  const tot = r => r.cells.reduce((a, c) => a + (c ? c.d : 0), 0);
  const tone = p => p >= 80 ? 'g' : p >= 50 ? 'a' : 'r';
  const grid = h('div', { class: 'heat' }, h('div'), MON.map(m => h('div', { class: 'hh' }, m)), h('div', { class: 'hh' }, 'Avg'),
    rows.flatMap(r => [h('div', { class: 'hl' }, areaDot(r.ar.id), r.ar.name),
      ...r.cells.map((c, m) => h('a', { class: 'hc ' + (c ? tone(c.p) : '') + (year === t.getFullYear() && m === t.getMonth() ? ' now' : ''), href: `#/goal-planning/monthly/${year}-${String(m + 1).padStart(2, '0')}`, title: c ? `${r.ar.name}, ${MON[m]}: ${c.d}/${c.n} complete` : 'No goals set' }, c ? c.p + '%' : '·')),
      h('div', { class: 'hc ' + (avg(r) != null ? tone(avg(r)) : ''), style: { fontWeight: 800 } }, avg(r) != null ? avg(r) + '%' : '·')]));
  const ranked = rows.filter(r => avg(r) != null).sort((a, b) => avg(b) - avg(a));
  const blanks = rows.filter(r => { const monthsWithSheet = Array.from({ length: 12 }, (_, m) => data.monthly[`${year}-${String(m + 1).padStart(2, '0')}`]).filter(s => s && s.goals.some(g => g.text.trim())).length; return monthsWithSheet >= 3 && r.cells.filter(c => !c).length >= Math.max(3, monthsWithSheet - 1) && monthsWithSheet > 0 && r.cells.filter(Boolean).length < monthsWithSheet / 2; });
  const maxTot = Math.max(1, ...rows.map(tot));
  return h('div', null,
    pageHead({ eyebrow: 'Goal Planner OS · Monthly Goal Sheet', title: `Annual summary ${year}`, sub: 'Completion across all ten life areas and twelve months. Patterns become visible without reading a single goal.',
      actions: [views('heat', curMonthKey()), h('div', { class: 'row', style: { gap: '4px' } }, h('button', { class: 'btn sm', onclick: () => { ctx.store.state.settings.heatYear = year - 1; ctx.store.save(); ctx.rerender(); } }, icon('chevL', 16)), h('button', { class: 'btn sm', onclick: () => { ctx.store.state.settings.heatYear = year + 1; ctx.store.save(); ctx.rerender(); } }, icon('chevR', 16)))] }),
    h('div', { class: 'card pad' }, h('div', { class: 'scroll-x' }, grid),
      h('div', { class: 'legend', style: { marginTop: '16px' } }, h('span', null, h('i', { style: { background: '#BDE6D1' } }), '80 to 100% Strong'), h('span', null, h('i', { style: { background: '#FBE3A7' } }), '50 to 79% Moderate'), h('span', null, h('i', { style: { background: '#F6C4C4' } }), '1 to 49% Weak'), h('span', null, h('i', { style: { background: 'var(--grey-bg)' } }), 'No goals set'))),
    h('div', { class: 'grid g2', style: { marginTop: '20px' } },
      sectionCard('What the pattern says', null, ranked.length ? h('div', { class: 'stack' },
        h('div', { class: 'row start' }, h('span', { class: 'badge green' }, 'Strongest'), h('div', null, h('b', null, ranked[0].ar.name), h('span', { class: 'muted' }, ` averages ${avg(ranked[0])}%. Working systems: move goals from maintenance to growth.`))),
        ranked.length > 1 ? h('div', { class: 'row start' }, h('span', { class: 'badge red' }, 'Needs work'), h('div', null, h('b', null, ranked.at(-1).ar.name), h('span', { class: 'muted' }, ` averages ${avg(ranked.at(-1))}%. ${avg(ranked.at(-1)) < 50 ? 'Restructure: a different type of goal, a higher priority, or a more specific parent commitment.' : 'Usually a support problem, not a goal problem. Fix the inconsistency.'}`))) : null,
        blanks.length ? h('div', { class: 'row start' }, h('span', { class: 'badge' }, 'Neglected'), h('div', null, h('b', null, blanks.map(b => b.ar.name).join(', ')), h('span', { class: 'muted' }, ' have repeated blank months. Systematic blanks signal genuine neglect.'))) : null)
        : emptyState('grid', 'No data yet', 'Mark month-end status on a monthly sheet and the heat map fills in.')),
      sectionCard('Goals achieved by life area', 'Year-end total', h('div', { class: 'stack-sm' }, rows.map(r => h('div', { class: 'row' }, h('div', { style: { width: '96px', fontSize: '13px', fontWeight: 600 } }, r.ar.name), h('div', { class: 'grow progress thin' }, h('i', { style: { width: pct(tot(r), maxTot) + '%', background: r.ar.color } })), h('b', { style: { width: '24px', textAlign: 'right' } }, tot(r))))))));
}
