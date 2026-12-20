// Whole-family dashboard: every child side by side.
import { h, icon, pageHead, childAvatar, emptyState } from '../lib/dom.js';
import { ageOn, today } from '../lib/dates.js';
import { acad, termSummary, curTerm, subjectStats, alertOf } from './academic/model.js';
import { goals, health } from './dash/dash1.js';
import { talents } from './dash/dash2.js';
import { reminders } from './goal-planning/reminders.js';

const COLORS = ['#F5781E', '#F52390', '#F74C5E', '#101013'];
const val = (sec, label) => { const t = (sec.tiles || []).find(x => x.textContent.trim().startsWith(label)); const b = t && t.querySelector('.big-num'); return b ? b.textContent.trim() : '·'; };
const num = s => { const m = String(s).match(/[\d.]+/); return m ? +m[0] : null; };
const safe = (fn, d, c) => { try { return fn(d, c); } catch { return { tiles: [] }; } };

function metrics(c, d) {
  const a = acad(d), ts = termSummary(a, curTerm().key), watch = a.subjects.filter(s => { const l = alertOf(s, subjectStats(a, s.id)).level; return l === 'red' || l === 'amber'; }).length;
  const g = safe(goals, d, c), hl = safe(health, d, c), rem = reminders(c.id);
  return { grade: ts.overall, watch, habit: val(g, 'Habit consistency'), goals: val(g, 'Goals this month'), vacc: val(hl, 'Vaccinations'), meds: val(hl, 'Active medicines'), rem: rem.length, top: rem.slice(0, 3) };
}

export function render({ store, go, rerender }) {
  const kids = store.state.children, act = store.state.activeChildId;
  if (!kids.length) return h('div', null, pageHead({ title: 'Whole family' }), h('div', { class: 'card' }, emptyState('users', 'No children yet', 'Add a child to see the family together.')));
  const M = kids.map(c => ({ c, d: store.data(c.id), m: null })); M.forEach(x => { x.m = metrics(x.c, x.d); });
  const open = id => { store.setActive(id); store.state.settings.dashView = 'one'; store.save(); location.hash = '#/'; rerender(); };
  const bars = (title, sub, pick, fmt, max) => h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('div', { class: 'grow' }, h('h3', null, title), h('div', { class: 'sub' }, sub))),
    h('div', { style: { padding: '16px 20px' }, class: 'stack-sm' }, M.map((x, i) => { const v = pick(x.m); return h('div', { class: 'row', style: { gap: '12px' } }, h('div', { style: { width: '92px', fontWeight: 650, fontSize: '13px' } }, x.c.name.split(' ')[0]),
      h('div', { style: { flex: 1, height: '14px', borderRadius: '8px', background: 'var(--grey-bg)', overflow: 'hidden' } }, h('div', { style: { width: Math.max(2, Math.min(100, v == null ? 0 : 100 * v / max)) + '%', height: '100%', borderRadius: '8px', background: `linear-gradient(90deg,${COLORS[i % 4] === '#101013' ? '#8A8F9C' : COLORS[i % 4]},#F52390)` } })), h('div', { style: { width: '56px', textAlign: 'right', fontWeight: 700 } }, v == null ? '·' : fmt(v))); })));
  const rows = [['Average grade', m => m.grade == null ? '·' : Math.round(m.grade) + '%'], ['Subjects to watch', m => m.watch], ['Habit consistency', m => m.habit], ['Goals this month', m => m.goals], ['Vaccinations', m => m.vacc], ['Active medicines', m => m.meds], ['Reminders waiting', m => m.rem]];
  return h('div', null,
    pageHead({ eyebrow: 'Family', title: 'Whole family', sub: `All ${kids.length} ${kids.length === 1 ? 'child' : 'children'} side by side, so you can see who is thriving, who needs a conversation, and where the week is heavy.` }),
    h('div', { class: 'stack-lg' },
      h('div', { class: 'grid fam-grid', style: { gridTemplateColumns: `repeat(${Math.min(4, kids.length)},minmax(0,1fr))` } }, M.map((x, i) => h('div', { class: 'card pad stack fam-card', style: { borderTop: `4px solid ${COLORS[i % 4] === '#101013' ? '#8A8F9C' : COLORS[i % 4]}` } },
        h('div', { class: 'row', style: { gap: '12px' } }, childAvatar(x.c, 'xl'), h('div', { class: 'grow' }, h('div', { class: 'strong', style: { fontSize: '17px' } }, x.c.name.split(' ')[0]), h('div', { class: 'muted small' }, ageOn(x.c.dob) != null ? `Age ${ageOn(x.c.dob)}` : ''), x.c.id === act ? h('span', { class: 'badge green' }, 'Viewing') : null)),
        h('div', { class: 'stack-sm' }, x.m.top.length ? x.m.top.map(r => h('a', { class: 'small', href: r.href, onclick: () => store.setActive(x.c.id) }, '• ' + r.title)) : h('div', { class: 'small muted' }, 'Nothing needs attention.')),
        h('button', { class: 'btn sm', onclick: () => open(x.c.id) }, 'Open dashboard', icon('chevR', 14))))),
      h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('div', { class: 'grow' }, h('h3', null, 'Side by side'), h('div', { class: 'sub' }, 'The same measures for every child. Compare gently: ages and stages differ.'))),
        h('div', { style: { padding: '8px 20px 16px', overflowX: 'auto' } }, h('table', { class: 'fam-table' }, h('thead', null, h('tr', null, h('th', null, ''), M.map(x => h('th', null, x.c.name.split(' ')[0])))), h('tbody', null, rows.map(([k, f]) => h('tr', null, h('td', null, k), M.map(x => h('td', null, String(f(x.m)))))))))),
      h('div', { class: 'grid g2' },
        bars('Average grade', 'Current term, weighted across subjects.', m => m.grade, v => Math.round(v) + '%', 100),
        bars('Habit consistency', 'How often each child ticks their habits.', m => num(m.habit), v => v + '%', 100),
        bars('Reminders waiting', 'Open reminders per child. A long bar is a busy week.', m => m.rem, v => v, Math.max(5, ...M.map(x => x.m.rem))),
        bars('Subjects to watch', 'Subjects flagged amber or red.', m => m.watch, v => v, Math.max(3, ...M.map(x => x.m.watch))))));
}
