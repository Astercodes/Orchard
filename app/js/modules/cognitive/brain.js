// Monthly Brain Challenge Calendar: one cognitive challenge a day, three age bands, ten skills.
import { h, icon, pageHead, bindText, callout, toast } from '../../lib/dom.js';
import { radar } from '../../lib/charts.js';
import { today, iso, parse, fmt, addDays } from '../../lib/dates.js';
import { stat, sectionCard, featureLayout } from '../goal-planning/common.js';
import { cog } from './model.js';
import { BRAIN, BRAIN_SKILLS } from './bank.js';

const BANDS = { a: ['Ages 2–4', 'Early cognition'], b: ['Ages 5–8', 'Foundational skills'], c: ['Ages 9–12', 'Advanced reasoning'] };
const SKILLS = BRAIN_SKILLS.map(s => s[0]);
const ym = d => iso(d).slice(0, 7);
const age = c => c.dob ? Math.floor((today() - parse(c.dob)) / 3.156e10) : 8;
const autoBand = a => a <= 4 ? 'a' : a <= 8 ? 'b' : 'c';
const dim = (y, m) => new Date(y, m + 1, 0).getDate();
const tone = d => d === 'Easy' ? 'green' : d === 'Medium' ? 'amber' : 'red';
const REACT = ['Loved it', 'Liked it', 'Tough', 'Skipped'];

export const render = ctx => {
  const b = cog(ctx.data).brain, [sec = 'today'] = ctx.parts, save = () => { ctx.store.save(); ctx.rerender(); }, st = ctx.store.state.settings;
  const band = b.band || autoBand(age(ctx.child)), list = BRAIN[band], t = today(), key = st.brainYm || ym(t), [Y, M] = key.split('-').map(Number), done = b.done[key] || (b.done[key] = {}), month = b.months[key] || (b.months[key] = { theme: '', weeks: {}, hl: {} });
  const isNow = key === ym(t), curDay = isNow ? t.getDate() : (st.brainDay || 1), sel = Math.min(st.brainDay || curDay, 31), ch = d => list[(d - 1) % list.length];
  const nDone = Object.values(done).filter(x => x.done).length, days = dim(Y, M - 1);
  let streak = 0; for (let d = isNow ? t.getDate() : days; d >= 1 && done[d] && done[d].done; d--) streak++;
  const steps = [{ id: 'today', label: 'Today\'s challenge', group: 'This month' }, { id: 'calendar', label: 'Calendar' }, { id: 'skills', label: 'Skill balance' }, { id: 'review', label: 'Monthly review', group: 'Reflect' }, { id: 'library', label: 'Challenge library', group: 'Reference' }, { id: 'index', label: 'Skills index' }];
  const cur = steps.some(s => s.id === sec) ? sec : 'today';
  const monthName = fmt(new Date(Y, M - 1, 1), { month: 'long', year: 'numeric' });
  const nav = h('div', { class: 'row wrap', style: { gap: '8px' } }, h('button', { class: 'btn sm', onclick: () => { st.brainYm = ym(new Date(Y, M - 2, 1)); save(); } }, icon('chevL', 14)), h('b', null, monthName), h('button', { class: 'btn sm', onclick: () => { st.brainYm = ym(new Date(Y, M, 1)); save(); } }, icon('chevR', 14)), !isNow ? h('button', { class: 'btn ghost sm', onclick: () => { st.brainYm = null; save(); } }, 'This month') : null,
    h('span', { class: 'grow' }), h('span', { class: 'badge gold' }, `${BANDS[band][0]} · ${BANDS[band][1]}`), ['a', 'b', 'c'].map(k => h('button', { class: 'pill-btn' + (band === k ? ' on' : ''), onclick: () => { b.band = k; save(); } }, BANDS[k][0])));
  const card = d => {
    const c = ch(d), r = done[d] || {}, bind = r.n === undefined && (r.n = '');
    return h('div', { class: 'card pad stack challenge' }, h('div', { class: 'row between wrap' }, h('div', { class: 'row' }, h('span', { class: 'badge gold' }, `Day ${d}`), h('span', { class: 'badge' }, c[2]), h('span', { class: 'badge ' + tone(c[4]) }, c[4]), h('span', { class: 'badge' }, c[5])), r.done ? h('span', { class: 'badge green' }, icon('check', 12), 'Completed') : null),
      h('h2', { class: 'h1', style: { fontSize: '30px' } }, c[1]), h('p', { style: { fontSize: '16px' } }, c[3]),
      h('div', { class: 'grid g2' }, h('div', null, h('div', { class: 'tiny muted' }, 'MATERIALS'), h('div', { class: 'small' }, c[6])), h('div', null, h('div', { class: 'tiny muted' }, 'FACILITATION TIP'), h('div', { class: 'small' }, c[7]))),
      h('div', { class: 'row wrap' }, h('span', { class: 'tiny muted' }, 'How did it go?'), REACT.map(x => h('button', { class: 'pill-btn' + (r.react === x ? ' on' : ''), onclick: () => { done[d] = { ...r, react: x }; save(); } }, x))),
      h('div', null, bindText(r, 'n', { rows: 2, placeholder: 'A note on what the child said or did' })),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: () => { done[d] = { ...r, done: !r.done, on: iso(t) }; toast(r.done ? 'Marked not done' : 'Challenge complete'); save(); } }, icon('check', 16), r.done ? 'Mark as not done' : 'Mark complete')));
  };
  const content = cur === 'today' ? h('div', { class: 'stack-lg' }, nav,
      h('div', { class: 'grid g4' }, stat('Completed', `${nDone}/${days}`, monthName, 'check'), stat('Current streak', streak, streak === 1 ? 'day' : 'days in a row', 'flame'), stat('Skills covered', new Set(Object.keys(done).filter(d => done[d].done).map(d => ch(+d)[2])).size + '/10', 'this month', 'brain'), stat('Loved it', Object.values(done).filter(x => x.react === 'Loved it').length, 'favourite challenges', 'star')),
      h('div', { class: 'progress' }, h('i', { style: { width: 100 * nDone / days + '%' } })),
      card(sel), h('div', { class: 'row between' }, h('button', { class: 'btn', disabled: sel <= 1, onclick: () => { st.brainDay = sel - 1; save(); } }, icon('chevL', 14), 'Previous day'), h('button', { class: 'btn', disabled: sel >= days, onclick: () => { st.brainDay = sel + 1; save(); } }, 'Next day', icon('chevR', 14))))
    : cur === 'calendar' ? h('div', { class: 'stack-lg' }, nav, sectionCard('Month theme', null, bindText(month, 'theme', { placeholder: 'Monthly focus theme, e.g. Logic and patterns', multiline: false })),
      h('div', { class: 'brain-grid' }, Array.from({ length: days }, (_, i) => i + 1).map(d => { const c = ch(d), r = done[d] || {}; return h('a', { class: 'brain-day' + (r.done ? ' done' : '') + (isNow && d === t.getDate() ? ' now' : ''), href: '#/cognitive/brain/today', onclick: () => { st.brainDay = d; ctx.store.save(); } }, h('div', { class: 'row between' }, h('b', null, d), r.done ? icon('check', 13) : null), h('div', { class: 'small' }, c[1]), h('div', { class: 'tiny muted' }, c[2])); })))
    : cur === 'skills' ? (() => { const tl = SKILLS.map(s => Object.keys(done).filter(d => done[d].done && ch(+d)[2] === s).length), mx = Math.max(1, ...tl), gaps = SKILLS.filter((s, i) => !tl[i]);
      return h('div', { class: 'stack-lg' }, nav, h('div', { class: 'grid g2' }, sectionCard('Skill balance this month', 'Completed challenges per skill', radar({ labels: SKILLS.map(s => s.split(' ')[0]), values: tl.map(v => v / mx), size: 300 })), sectionCard('Monthly skill tally', null, h('div', { class: 'stack-sm' }, SKILLS.map((s, i) => h('div', { class: 'bar-row' }, h('span', { class: 'bl' }, s), h('div', { class: 'bar' }, h('i', { style: { width: 100 * tl[i] / mx + '%' } })), h('span', { class: 'bv' }, tl[i])))))), nDone ? (gaps.length ? callout('amber', 'target', `Not yet exercised: ${gaps.slice(0, 3).join(', ')}${gaps.length > 3 ? '…' : ''}`, 'A good month covers every skill. Choose these as next month\'s focus.') : callout('green', 'check', 'Every skill exercised', 'Balanced coverage across all ten cognitive skill areas.')) : null); })()
    : cur === 'review' ? h('div', { class: 'stack-lg' }, nav, sectionCard('Weekly challenge log', null, h('div', { class: 'stack' }, [[1, 7], [8, 14], [15, 21], [22, 28], [29, 31]].map(([a, z], i) => { const w = month.weeks[i + 1] || (month.weeks[i + 1] = { strong: '', hard: '', react: '', carry: '' }), n = Array.from({ length: z - a + 1 }, (_, k) => a + k).filter(d => done[d] && done[d].done).length; return h('div', { class: 'card pad stack-sm' }, h('div', { class: 'row between' }, h('b', null, `Week ${i + 1} (days ${a}–${z})`), h('span', { class: 'badge gold' }, `${n}/${Math.min(z, days) - a + 1} done`)), h('div', { class: 'grid g2' }, ['strong:Strongest skill', 'hard:Hardest challenge', 'react:Child\'s reaction', 'carry:What to carry forward'].map(f => { const [k, l] = f.split(':'); return h('div', { class: 'field' }, h('label', null, l), bindText(w, k, { multiline: false })); }))); }))),
      sectionCard('Monthly highlights', null, h('div', { class: 'stack' }, [['eng', 'Challenge of the month: the one that produced the most engagement'], ['improved', 'Most improved skill'], ['next', 'Next month\'s focus'], ['obs', 'Parent observation: one note on the child\'s thinking this month']].map(([k, l]) => h('div', { class: 'field' }, h('label', null, l), bindText(month.hl, k, { rows: 2 }))))))
    : cur === 'library' ? h('div', { class: 'stack-lg' }, nav, h('div', { class: 'stack-sm' }, list.map(c => h('details', { class: 'j-row' }, h('summary', null, h('span', { class: 'badge gold' }, c[0]), h('div', { class: 'grow' }, h('div', { class: 'strong' }, c[1]), h('div', { class: 'muted small' }, `${c[2]} · ${c[4]} · ${c[5]}`)), icon('chevR', 14, 'j-chev')), h('div', { class: 'stack-sm j-body' }, h('p', null, c[3]), h('div', { class: 'small' }, h('b', null, 'Materials: '), c[6]), h('div', { class: 'small' }, h('b', null, 'Tip: '), c[7]))))))
    : h('div', { class: 'stack-lg' }, h('div', { class: 'grid g2' }, BRAIN_SKILLS.map(s => sectionCard(s[0], `Introduced ${s[2]} · core ${s[3]} · advanced ${s[4]}`, h('div', { class: 'stack-sm' }, h('p', { class: 'small' }, s[1]), h('p', { class: 'small muted' }, s[5]))))), h('p', { class: 'quote' }, '"The mind is not a vessel to be filled but a fire to be kindled." Plutarch'));
  return h('div', null, pageHead({ eyebrow: 'Cognitive Growth Lab · Monthly Brain Challenge', title: 'Monthly Brain Challenge Calendar', sub: 'One cognitive challenge a day, five to fifteen minutes, across ten skills. Brief, consistent, varied practice builds the mind more than occasional long sessions.' }), featureLayout({ base: 'cognitive/brain', steps, current: cur, content }));
};
