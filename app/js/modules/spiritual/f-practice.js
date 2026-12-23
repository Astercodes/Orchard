// Prayer, Meditation & Reflection: a daily check-in, a 28-day heat map and a weekly rhythm.
import { h, icon, page, cols, saver, form, uid, todayISO, dm, del, empty, bar, today, iso, addDays, parse, ago, nf, tally, chips, toast } from './ui.js';
import { stat, sectionCard } from '../goal-planning/common.js';
import { callout } from '../../lib/dom.js';
import { PRACTICES, PRACTICE_WITH } from './bank.js';

const FEEL = ['Peaceful', 'Thankful', 'Curious', 'Joyful', 'Restless', 'Sad', 'Unsure', 'Close to others'];
const quick = { type: 'Prayer', mins: 5, with: 'Alone', felt: 'Peaceful', calm: 7 };
export function render(ctx) {
  const C = cols(ctx, 'practice', ['log', 'rhythm']), L = C.log, R = C.rhythm, save = saver(ctx), t = today();
  const days = new Set(L.map(x => x.date)); let streak = 0, c = t; if (!days.has(iso(c))) c = addDays(c, -1); while (days.has(iso(c))) { streak++; c = addDays(c, -1); }
  const minsOn = d => L.filter(x => x.date === d).reduce((s, x) => s + nf(x.mins), 0);
  const sections = [{ id: 'today', label: 'Today', group: 'Practice' }, { id: 'rhythm', label: 'Weekly rhythm', badge: R.length || null }, { id: 'history', label: 'History', badge: L.length || null }];
  const doneToday = days.has(iso(t));
  const view = cur => {
    if (cur === 'today') {
      const heat = []; const start = addDays(t, -27); const pad = (start.getDay() + 6) % 7; for (let i = 0; i < pad; i++) heat.push(h('div', { style: { visibility: 'hidden' } }));
      for (let i = 0; i < 28; i++) { const d = addDays(start, i), m = minsOn(iso(d)); heat.push(h('div', { class: (m > 10 ? 'l3' : m > 4 ? 'l2' : m > 0 ? 'l1' : '') + (i === 27 ? ' today' : ''), title: `${dm(iso(d))}: ${m} min` }, d.getDate())); }
      return h('div', { class: 'stack-lg' },
        h('div', { class: 'card pad', style: { background: doneToday ? 'linear-gradient(135deg, rgba(245,120,30,.14), rgba(245,35,144,.12))' : '' } }, h('div', { class: 'row between' }, h('div', null, h('div', { class: 'h2' }, doneToday ? 'Practised today. Well done.' : 'A moment for today?'), h('div', { class: 'muted small' }, 'Two minutes counts. Pick what you did and tap Save.')), h('div', { class: 'row', style: { gap: '8px', alignItems: 'center' } }, icon('flame', 22), h('div', { class: 'h1' }, streak), h('span', { class: 'muted small' }, 'day streak'))),
          h('div', { class: 'stack-sm', style: { marginTop: '12px' } }, h('div', { class: 'tiny muted' }, 'What did you do?'), chips(PRACTICES, quick.type, v => quick.type = v), h('div', { class: 'tiny muted' }, 'With whom'), chips(PRACTICE_WITH, quick.with, v => quick.with = v), h('div', { class: 'tiny muted' }, 'How did it feel?'), chips(FEEL, quick.felt, v => quick.felt = v),
            h('div', { class: 'row', style: { gap: '16px', flexWrap: 'wrap' } }, h('label', { class: 'field', style: { width: '120px' } }, h('span', { class: 'label' }, 'Minutes'), h('input', { class: 'input', type: 'number', min: 1, value: quick.mins, oninput: e => quick.mins = +e.target.value })), h('label', { class: 'field', style: { flex: 1, minWidth: '180px' } }, h('span', { class: 'label' }, 'Calm afterwards: ', h('b', { id: 'sp-calm' }, quick.calm)), h('input', { type: 'range', min: 1, max: 10, value: quick.calm, oninput: e => { quick.calm = +e.target.value; document.getElementById('sp-calm').textContent = quick.calm; } }))),
            h('div', null, h('button', { class: 'btn primary', onclick: () => { L.push({ id: uid('sp'), date: todayISO(), type: quick.type, mins: quick.mins, with: quick.with, felt: quick.felt, calm: quick.calm, notes: '' }); toast('Saved'); save(); } }, icon('check', 16), 'I practised today')))),
        h('div', { class: 'grid g4' }, stat('Streak', streak, 'days in a row', 'flame'), stat('Last 7 days', [...Array(7)].filter((_, i) => days.has(iso(addDays(t, -i)))).length, 'days practised', 'calendar'), stat('Last 30 days', L.filter(x => ago(x.date) >= 0 && ago(x.date) < 30).reduce((s, x) => s + nf(x.mins), 0), 'minutes', 'clock'), stat('Average calm', L.filter(x => x.calm).length ? Math.round(10 * L.filter(x => x.calm).reduce((s, x) => s + nf(x.calm), 0) / L.filter(x => x.calm).length) / 10 + '/10' : '·', 'after practice', 'heart')),
        sectionCard('The last four weeks', 'Each square is a day. Darker means longer.', h('div', { class: 'stack-sm' }, h('div', { class: 'sp-heat' }, ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => h('div', { style: { background: 'none', aspectRatio: 'auto', opacity: .6 } }, d)), heat))));
    }
    if (cur === 'rhythm') {
      const wk = [...Array(7)].map((_, i) => iso(addDays(t, -((t.getDay() + 6) % 7) + i)));
      return h('div', { class: 'stack-lg' }, callout('blue', 'moon', 'A rhythm, not a rule', 'Choose how often each practice happens in a normal week. The squares fill in from the practice log.'),
        R.length ? sectionCard('This week', null, h('div', { class: 'sp-week' }, h('div'), ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => h('div', { class: 'hd' }, d)), ...R.flatMap(r => [h('div', null, h('div', { class: 'strong' }, r.practice), h('div', { class: 'tiny muted' }, `${wk.filter(d => L.some(x => x.date === d && x.type === r.practice)).length} of ${r.days || '?'}`)), ...wk.map(d => h('button', { class: L.some(x => x.date === d && x.type === r.practice) ? 'on' : '', disabled: true }, ''))]))) : null,
        form('r-add', [{ k: 'practice', label: 'Practice', t: 'sel', opts: PRACTICES }, { k: 'when', label: 'When', ph: 'Before bed' }, { k: 'days', label: 'Days a week', t: 'num', def: 5, min: 1, max: 7 }, { k: 'why', label: 'Why we chose it', t: 'area' }], { add: 'Add to the rhythm', onAdd: d => { R.push({ id: uid('sr'), ...d, status: 'Starting' }); save(); } }),
        R.map(r => h('div', { class: 'card pad row between' }, h('div', null, h('div', { class: 'strong' }, r.practice), h('div', { class: 'muted small' }, `${r.when || ''} · ${r.days || '?'} days a week${r.why ? ' · ' + r.why : ''}`)), ctx.role === 'child' ? null : del(r.practice, () => { R.splice(R.indexOf(r), 1); save(); }))));
    }
    return h('div', { class: 'stack-lg' }, L.length ? sectionCard('Everything logged', `${L.length} sessions`, h('div', { class: 'stack-sm' }, tally(L, x => x.type).map(([k, v]) => h('div', { class: 'bar-row' }, h('span', { class: 'bl' }, k), bar(v, L.length), h('span', { class: 'bv' }, v))))) : null,
      [...L].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60).map(x => h('div', { class: 'card pad row between' }, h('div', null, h('div', { class: 'strong' }, `${x.type} · ${x.mins || '?'} min`), h('div', { class: 'muted small' }, `${dm(x.date)} · ${x.with} · ${x.felt || ''}${x.calm ? ' · calm ' + x.calm + '/10' : ''}`)), del(x.type, () => { L.splice(L.indexOf(x), 1); save(); }))), L.length ? null : empty('moon', 'Nothing logged yet', 'Start on the Today page.'));
  };
  return page(ctx, 'practice', { eyebrow: 'Reflection Practice', title: 'Prayer, Meditation & Reflection Practice', sub: 'A small daily practice. Tap once when it is done, watch the month fill in, and keep a gentle weekly rhythm.', sections, view });
}
