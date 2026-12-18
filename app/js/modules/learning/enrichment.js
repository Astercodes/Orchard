import { h, icon, pageHead, bindText, callout, emptyState, field, selectEl, toast, confirmBox } from '../../lib/dom.js';
import { bars } from '../../lib/charts.js';
import { parse, fmt, MON, today } from '../../lib/dates.js';
import { stat, sectionCard, featureLayout } from '../goal-planning/common.js';
import { learn, ENRICH_CATS, ENRICH_SUBJECTS, SKILLS, ENRICH_HIGH, newEnrich, enrichStats, alignment, yearOf, domain, suggestTop3, SUBJECT_DOMAIN, termKeyOf } from './model.js';

const EY = 'Knowledge & Learning OS · Enrichment Tracker';
const catIcon = c => (ENRICH_CATS.find(x => x[0] === c) || [0, 'sparkles'])[1];
const stars = (n, on) => h('div', { class: 'rate' }, [1, 2, 3, 4, 5].map(k => h('button', { type: 'button', class: 'rate-dot star' + (n >= k ? ' on' : ''), onclick: on ? () => on(n === k ? 0 : k) : null }, icon('star', 13))));

export function render(ctx) {
  const l = learn(ctx.data), st = ctx.store.state.settings, sec = ctx.parts[0] || 'dashboard', cy = new Date().getFullYear();
  const years = [...new Set([cy, ...l.enrich.map(i => +yearOf(i.date))])].sort((a, b) => b - a), y = st.enrichYear && years.includes(st.enrichYear) ? st.enrichYear : cy, items = l.enrich.filter(i => yearOf(i.date) === String(y)), s = enrichStats(items), save = () => { ctx.store.save(); ctx.rerender(); };
  const steps = [{ id: 'dashboard', label: 'Dashboard', group: 'Overview', state: s.n ? 'done' : 0 }, { id: 'log', label: 'Activity log', group: 'The record', badge: s.n || null }, { id: 'skills', label: 'Skills profile', state: Object.values(s.skills).some(x => x.n) ? 'done' : 0 }, { id: 'portfolio', label: 'Annual portfolio', group: 'Year end', state: l.enrichHigh[y] && l.enrichHigh[y].proud ? 'done' : 0 }];
  const view = { dashboard, log, skills, portfolio }[sec] || dashboard;
  const sel = h('select', { class: 'select sm', onchange: e => { st.enrichYear = +e.target.value; save(); } }, years.map(v => h('option', { value: v, selected: v === y }, v)));
  return h('div', null, pageHead({ eyebrow: EY, title: 'Extra Credit & Enrichment Tracker', sub: 'Unrecorded learning is invisible learning. Every museum, course, competition and self-directed project, built into a portfolio.', actions: [h('div', { class: 'row small' }, 'Year', sel)] }),
    featureLayout({ base: 'learning/enrichment', steps, current: sec, content: view(ctx, l, y, items, s, save) }));
}

function dashboard(ctx, l, y, items, s) {
  const iv = [...l.interest].sort((a, b) => b.year - a.year)[0], top = iv ? (iv.top.filter(t => t.d).map(t => t.d).length ? iv.top.filter(t => t.d).map(t => t.d) : suggestTop3(iv)) : [], al = top.length ? alignment(items, top) : null;
  return h('div', { class: 'stack-lg' },
    h('div', { class: 'grid g4' }, stat('Activities', s.n, `${s.thisMonth} this month`, 'sparkles'), stat('Hours invested', s.h, 'beyond the curriculum', 'clock'), stat('Categories used', `${s.cats}/10`, 'breadth of exploration', 'grid'), stat('Five-star', s.five, `${s.reflected} with a reflection`, 'star')),
    items.length ? h('div', { class: 'grid g2' }, sectionCard('Hours by category', null, h('div', { class: 'stack-sm' }, ENRICH_CATS.map(c => { const x = s.cat[c[0]], mx = Math.max(1, ...Object.values(s.cat).map(v => v.h)); return h('div', { class: 'bar-row' }, h('span', { class: 'bl' }, h('span', { class: 'bl-ico' }, icon(c[1], 13)), c[0]), h('div', { class: 'bar' }, h('i', { style: { width: 100 * x.h / mx + '%' } })), h('span', { class: 'bv' }, x.n ? `${x.h}h` : '·')); }))), sectionCard('Hours by month', null, bars({ labels: MON, series: [s.monthly], colors: ['#F52390'], w: 520, h: 230 }))) : h('div', { class: 'card' }, emptyState('sparkles', 'Nothing logged this year', 'Log a museum visit, a course, a home experiment or a competition.', h('a', { class: 'btn gold', href: '#/learning/enrichment/log' }, icon('plus', 16), 'Log an activity'))),
    al ? sectionCard('Alignment with interests', 'Does enrichment follow what the child is drawn to?', h('div', { class: 'stack' }, h('div', { class: 'row between' }, h('div', { class: 'big-num' }, al.share + '%'), h('p', { class: 'muted small grow', style: { paddingLeft: '16px' } }, `of enrichment hours fall in the top three interests from the ${iv.year} Interest Inventory.`)), h('div', { class: 'row wrap' }, top.map(id => { const d = domain(id); return h('span', { class: 'badge', style: { borderColor: d.color, color: d.color } }, d.name, ' · ', (al.byDom[id] || 0) + 'h'); })), al.gaps.length ? callout('amber', 'compass', 'Interests with no enrichment yet', al.gaps.map(id => domain(id).name).join(', ') + '. A museum visit, club or course here would feed what the child is drawn to.') : callout('green', 'check', 'Every top interest has enrichment', 'The portfolio is following the child\'s curiosity.'))) : null);
}

function log(ctx, l, y, items, s, save) {
  const d = newEnrich(), inp = (k, ph, o = {}) => h('input', { class: 'input', placeholder: ph, ...o, value: d[k], oninput: e => d[k] = o.type === 'number' ? +e.target.value : e.target.value });
  const q = ctx.store.state.settings.enrichCat || '', rows = [...items].filter(i => !q || i.cat === q).sort((a, b) => b.date.localeCompare(a.date));
  const chips = h('div', { class: 'row wrap' }, SKILLS.map(sk => h('button', { type: 'button', class: 'pill-btn', onclick: e => { const k = d.skills.indexOf(sk); k < 0 ? d.skills.push(sk) : d.skills.splice(k, 1); e.currentTarget.classList.toggle('on', k < 0); } }, sk)));
  return h('div', { class: 'stack-lg' },
    sectionCard('Log an activity', 'Log it on the day. The reflection is the part that makes it count.', h('div', { class: 'stack' }, h('div', { class: 'grid g3' }, field('Activity title', inp('title', 'e.g. Natural History Museum: dinosaurs')), field('Date', inp('date', '', { type: 'date' })), field('Hours', inp('hours', '1', { type: 'number', min: 0, step: .5 }))),
      h('div', { class: 'grid g3' }, field('Category', selectEl(ENRICH_CATS.map(c => c[0]), d.cat, v => d.cat = v)), field('Subject area', selectEl(ENRICH_SUBJECTS, d.subject, v => d.subject = v)), field('Rating', h('div', { class: 'add-rate' }, stars(0, v => { d.rating = v; document.querySelectorAll('.add-rate .rate-dot').forEach((el, i) => el.classList.toggle('on', v > i)); })))),
      field('What was learned or produced', inp('learned', 'The key learning')), field('Skills developed', chips, 'Tags accumulate into the skills profile'), field('Reflection: why it mattered', inp('reflection', 'In the child\'s words'), null, true),
      h('div', null, h('button', { class: 'btn primary', onclick: () => { if (!d.title.trim()) { toast('Add a title first', 'info'); return; } l.enrich.push(d); ctx.store.save(); toast('Activity logged'); ctx.rerender(); } }, icon('plus', 16), 'Add to portfolio')))),
    sectionCard(`${y} activity log`, `${rows.length} of ${items.length} shown`, h('div', { class: 'stack' }, h('div', { class: 'row wrap' }, h('button', { class: 'pill-btn' + (!q ? ' on' : ''), onclick: () => { ctx.store.state.settings.enrichCat = ''; ctx.store.save(); ctx.rerender(); } }, 'All'), ENRICH_CATS.map(c => h('button', { class: 'pill-btn' + (q === c[0] ? ' on' : ''), onclick: () => { ctx.store.state.settings.enrichCat = c[0]; ctx.store.save(); ctx.rerender(); } }, c[0]))),
      rows.length ? rows.map(i => h('div', { class: 'enrich-row' }, h('div', { class: 'er-ico' }, icon(catIcon(i.cat), 18)), h('div', { class: 'grow stack-sm' }, h('div', { class: 'row between wrap' }, h('div', null, h('div', { class: 'strong' }, i.title), h('div', { class: 'muted small' }, `${i.cat} · ${i.subject} · ${i.hours}h · ${fmt(parse(i.date), { day: 'numeric', month: 'short', year: 'numeric' })}`)), stars(i.rating, v => { i.rating = v; save(); })),
        i.learned ? h('p', { class: 'small' }, i.learned) : null, i.reflection ? h('p', { class: 'quote' }, '“' + i.reflection + '”') : null, i.skills.length ? h('div', { class: 'row wrap' }, i.skills.map(x => h('span', { class: 'badge' }, x))) : null),
        h('button', { class: 'btn ghost sm', onclick: () => confirmBox('Remove this activity?', i.title, 'Remove', () => { l.enrich = l.enrich.filter(x => x.id !== i.id); save(); }, true) }, icon('trash', 14)))) : h('p', { class: 'muted' }, 'Nothing here yet.'))));
}

function skills(ctx, l, y, items, s) {
  const rows = SKILLS.map(k => [k, s.skills[k]]).sort((a, b) => b[1].n - a[1].n), mx = Math.max(1, rows[0][1].n);
  return h('div', { class: 'stack-lg' }, callout('gold', 'rocket', 'A skills profile that builds itself', 'Every skill tag on an activity adds to this chart, split by term, so you can see which capabilities enrichment is actually building.'),
    sectionCard(`${y} skills developed`, 'Activities per skill, by term', h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Skill', 'Autumn', 'Spring', 'Summer', 'Total', ''].map(t => h('th', null, t)))), h('tbody', null, rows.map(([k, v]) => h('tr', null, h('td', null, h('b', null, k)), h('td', null, v.Autumn || '·'), h('td', null, v.Spring || '·'), h('td', null, v.Summer || '·'), h('td', null, v.n), h('td', { style: { width: '30%' } }, h('div', { class: 'bar' }, h('i', { style: { width: 100 * v.n / mx + '%' } }))))))))),
    rows.filter(r => !r[1].n).length ? callout('blue', 'compass', 'Skills not yet exercised', rows.filter(r => !r[1].n).map(r => r[0]).slice(0, 5).join(', ')) : null);
}

function portfolio(ctx, l, y, items, s, save) {
  const g = l.enrichHigh[y] || (l.enrichHigh[y] = {}), best = [...items].filter(i => i.rating >= 4).sort((a, b) => b.hours - a.hours).slice(0, 4), topCat = Object.entries(s.cat).sort((a, b) => b[1].h - a[1].h)[0], topSkills = SKILLS.map(k => [k, s.skills[k].n]).sort((a, b) => b[1] - a[1]).filter(x => x[1]).slice(0, 3);
  const text = `${ctx.child.name.split(' ')[0]}'s ${y} enrichment portfolio: ${s.n} activities, ${s.h} hours across ${s.cats} categories.${topCat && topCat[1].n ? ` Most time went to ${topCat[0]} (${topCat[1].h}h).` : ''}${topSkills.length ? ` Strongest skills: ${topSkills.map(x => x[0]).join(', ')}.` : ''}`;
  return h('div', { class: 'stack-lg' },
    sectionCard(`${y} portfolio summary`, 'Generated from the log', h('div', { class: 'stack' }, h('p', { class: 'yir' }, text), best.length ? h('div', { class: 'stack-sm' }, h('div', { class: 'strong small' }, 'Standout activities'), best.map(i => h('div', { class: 'row small' }, icon(catIcon(i.cat), 14), h('b', null, i.title), h('span', { class: 'muted' }, `${i.hours}h · ${i.cat}`)))) : null, h('div', null, h('button', { class: 'btn', onclick: () => { navigator.clipboard && navigator.clipboard.writeText(text); toast('Summary copied'); } }, icon('copy', 15), 'Copy summary')))),
    sectionCard('Annual highlights and intellectual portfolio', 'Archived in the Memory & Legacy Vault', h('div', { class: 'stack' }, ENRICH_HIGH.map(([k, t, sub]) => field(t, bindText(g, k, { rows: 2, placeholder: sub }))))));
}
