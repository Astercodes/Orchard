import { h, icon, pageHead, callout, pct } from '../../lib/dom.js';
import { store } from '../../lib/store.js';
import { today, parse, diffDays, curMonthKey, quarterKey, quarterOf, monthLabel } from '../../lib/dates.js';
import { MODULES } from '../registry.js';
import { reminders } from './reminders.js';
import { AREAS } from '../../data/areas.js';
import { signedIn, goalOverview } from '../../lib/cloud.js';

export function render({ child, data, role, go }) {
  const t = today(), mk = curMonthKey(), y = t.getFullYear();
  const first = child.name.split(' ')[0];
  const sheet = data.monthly[mk], goals = sheet ? sheet.goals : [];
  const done = goals.filter(g => g.status === 'complete').length;
  const an = data.annual[y]; const word = an && an.vision && an.vision.word;
  const sp = data.sprints[quarterKey(y, quarterOf(t))];
  const spWeek = sp && sp.start ? Math.min(13, Math.max(1, Math.floor(diffDays(t, parse(sp.start)) / 7) + 1)) : null;
  const hk = data.habits[mk]; const hsel = hk ? hk.selected || [] : [];
  const todayN = hsel.filter(x => (hk.ticks[x.id] || []).includes(t.getDate())).length;
  const next = (data.milestones || []).map(m => ({ m, d: diffDays(parse(m.date), t) })).filter(x => x.d >= 0).sort((a, b) => a.d - b.d)[0];
  const rem = reminders(child.id);
  const stats = {
    monthly: [goals.length ? `${done}/${goals.length} complete` : 'Not started', monthLabel(mk)],
    annual: [an && an.vision && an.vision.become ? 'Vision written' : 'Vision pending', word ? `Word: ${word}` : String(y)],
    sprint: [sp && sp.start ? `Week ${spWeek} of 13` : 'No sprint', sp && sp.theme || 'Set up this quarter'],
    habits: [hsel.length ? `${todayN}/${hsel.length} today` : 'Not set up', hsel.length ? 'Tap to tick' : 'Choose habits'],
    milestone: [next ? `${next.d} days` : 'None planned', next ? next.m.name : 'Plan backwards'],
  };
  const mod = MODULES[0];
  // Totals worked out by the server from the Goal Planner tables in the cloud account.
  const srv = h('div');
  if (signedIn()) goalOverview(child.id).then(o => {
    const g = o.months.reduce((a, m) => a + m.goals, 0), c = o.months.reduce((a, m) => a + m.complete, 0), t = o.habits.reduce((a, m) => a + m.ticks, 0), nx = o.milestones[0];
    if (!g && !t) return;
    srv.append(h('div', { class: 'card pad', style: { marginBottom: '18px' } }, h('div', { class: 'row between' }, h('div', { class: 'h3' }, 'Totals from your cloud account'), h('span', { class: 'badge green' }, 'Calculated on the server')),
      h('div', { class: 'grid g4', style: { marginTop: '10px' } }, [[o.months.length, 'months planned'], [`${g ? Math.round(100 * c / g) : 0}%`, `of ${g} goals completed`], [t, 'habit ticks recorded'], [nx ? nx.days + 'd' : '·', nx ? nx.name : 'no milestone ahead']].map(([b, l]) => h('div', null, h('div', { class: 'strong', style: { fontSize: '22px' } }, b), h('div', { class: 'muted small' }, l))))));
  }).catch(() => {});
  return h('div', null,
    h('div', { class: 'hero' },
      h('div', { class: 'eyebrow' }, h('i'), 'Module 1 · Goal Planner OS'),
      h('h1', null, `What does ${first} need from me right now?`),
      h('p', null, 'The planning backbone of ORCHARDS. Every other module takes its direction from the goals, sprints, habits and milestones set here.'),
      h('div', { class: 'hero-meta' },
        h('div', null, h('b', null, goals.length ? pct(done, goals.length) + '%' : '·'), h('span', null, 'MONTH COMPLETE')),
        h('div', null, h('b', null, word || '·'), h('span', null, 'WORD OF THE YEAR')),
        h('div', null, h('b', null, spWeek ? `W${spWeek}` : '·'), h('span', null, 'SPRINT WEEK')),
        h('div', null, h('b', null, next ? next.d + 'd' : '·'), h('span', null, 'NEXT MILESTONE')))),
    rem.length ? h('div', { class: 'stack-sm', style: { marginBottom: '22px' } }, rem.slice(0, 3).map(r => h('a', { href: r.href }, callout(r.tone === 'red' ? 'red' : r.tone === 'amber' ? 'amber' : 'blue', r.icon, r.title, r.text, h('div', { style: { alignSelf: 'center', color: 'var(--ink-2)' } }, icon('arrowR', 16)))))) : null,
    srv,
    h('div', { class: 'row between', style: { marginBottom: '14px' } }, h('h2', { class: 'h2' }, 'Features')),
    h('div', { class: 'grid g3' }, mod.features.filter(f => role !== 'child' || f.childOk).map(f => {
      const s = stats[f.id === 'habits' ? 'habits' : f.id];
      return h('a', { class: 'card feat-card', href: `#/goal-planning/${f.id}` },
        h('div', { class: 'row between' }, h('div', { class: 'fc-ico', style: { background: f.color } }, icon(f.icon, 20)), h('span', { class: 'badge gold' }, s[0])),
        h('div', null, h('h3', null, f.name), h('p', { class: 'muted small', style: { marginTop: '4px' } }, f.blurb)),
        h('div', { class: 'tags' }, f.tags.map(x => h('span', { class: 'badge' }, x))),
        h('div', { class: 'go' }, 'Open', icon('arrowR', 15)));
    })),
    h('a', { href: '#/memory/bucket' }, callout('gold', 'flag', 'Bucket List by Age', 'Goals for the things worth doing together before each age passes. 377 ideas across six age phases, with photos and memory notes. Open the Bucket List')),
    h('div', { class: 'card pad', style: { marginTop: '22px' } },
      h('div', { class: 'h3', style: { marginBottom: '4px' } }, 'How the five features connect'),
      h('p', { class: 'muted small', style: { marginBottom: '14px' } }, 'Direction flows down from the annual vision. Evidence flows back up from the daily habits.'),
      h('div', { class: 'flow' },
        ...[['Annual Goal Planner', 'Who they are becoming'], ['90-Day Sprint', 'Where to go deep this quarter'], ['Monthly Goal Sheet', 'All 10 areas, every month'], ['Habit Tracker', 'The daily identity work']].flatMap((n, i, a) => [h('div', { class: 'node' }, h('b', null, n[0]), h('span', null, n[1])), i < a.length - 1 ? h('div', { class: 'arrow' }, icon('arrowR', 18)) : null]))),
    h('div', { class: 'card pad', style: { marginTop: '16px' } }, h('div', { class: 'h3', style: { marginBottom: '12px' } }, 'The 10 life areas'),
      h('div', { class: 'row wrap' }, AREAS.map(a => h('span', { class: 'badge', style: { background: a.color + '1A', color: a.color, height: '26px' } }, h('span', { class: 'pip' }), a.name)))));
}
