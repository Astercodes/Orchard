import { h, icon, callout } from '../../lib/dom.js';
import { MODULES } from '../registry.js';
import { reminders } from '../goal-planning/reminders.js';
import { rev, colOf } from './model.js';
import { signedIn, reviewOverview } from '../../lib/cloud.js';

export function render({ child, data, role }) {
  rev(data);
  const first = child.name.split(' ')[0], c = (k, n) => colOf(data, k, n), W = c('weekly', 'weeks'), M = c('monthly', 'months'), Q = c('quarterly', 'quarters'), Y = c('annual', 'years'), F = c('family', 'family');
  const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, info = { weekly: pl(W.length, 'week'), monthly: pl(M.length, 'month'), quarterly: pl(Q.length, 'quarter'), annual: pl(Y.length, 'year'), family: pl(F.length, 'review') };
  // Totals worked out by the server from the Review tables in the cloud account.
  const srv = h('div');
  if (signedIn() && role !== 'child') reviewOverview(child.id).then(o => {
    if (!o.weekly && !o.monthly && !o.quarterly && !o.annual) return;
    const lq = o.latestQuarter, ly = o.latestYear;
    srv.append(h('div', { class: 'card pad', style: { marginBottom: '18px' } }, h('div', { class: 'row between' }, h('div', { class: 'h3' }, 'Totals from your cloud account'), h('span', { class: 'badge green' }, 'Calculated on the server')),
      h('div', { class: 'grid g4', style: { marginTop: '10px' } }, [[o.weekly, `weekly reviews · ${o.recentWeeks} in the last 8 weeks`], [o.weeklyAvg != null ? o.weeklyAvg + '/10' : '·', 'average weekly rating over the last 12 weeks'], [o.monthly + o.quarterly, `monthly (${o.monthly}) and quarterly (${o.quarterly}) reviews${lq ? ` · latest ${lq.label} ${lq.rating}/10` : ''}`], [o.annual, `annual reviews${ly ? ` · latest ${ly.label}: "${ly.word}" ${ly.rating}/10` : ''}`]].map(([n, l]) => h('div', null, h('div', { class: 'h2' }, String(n)), h('div', { class: 'muted small' }, l))))));
  }).catch(() => {});
  const mod = MODULES.find(m => m.id === 'review'), rem = reminders(child.id).filter(r => /^#\/review/.test(r.href)).slice(0, 3), feats = mod.features.filter(f => role !== 'child' || f.childOk);
  return h('div', null,
    h('div', { class: 'hero' }, h('div', { class: 'eyebrow' }, h('i'), 'Module 12 · Parent-Child Review System'),
      h('h1', null, role === 'child' ? 'Your voice, every week.' : `Reviewing ${first}'s life, together`),
      h('p', null, role === 'child' ? 'You lead. A few honest minutes each week, a bigger look each month and each term, and a full look back each year.' : 'The same ten life areas, reviewed at five rhythms, with the child leading and the parent listening. This is how every other module turns into a conversation.'),
      h('div', { class: 'hero-meta' }, [h('div', null, h('b', null, W.length), h('span', null, 'WEEKLY')), h('div', null, h('b', null, M.length), h('span', null, 'MONTHLY')), h('div', null, h('b', null, Q.length + Y.length), h('span', null, 'QUARTERLY & ANNUAL'))])),
    rem.length ? h('div', { class: 'stack-sm', style: { marginBottom: '22px' } }, rem.map(r => h('a', { href: r.href }, callout(r.tone, r.icon, r.title, r.text, h('div', { style: { alignSelf: 'center', color: 'var(--ink-2)' } }, icon('arrowR', 16)))))) : null,
    srv,
    h('div', { class: 'row between', style: { marginBottom: '14px' } }, h('h2', { class: 'h2' }, 'Features')),
    h('div', { class: 'grid g3' }, feats.map(f => h('a', { class: 'card feat-card', href: `#/review/${f.id}` }, h('div', { class: 'row between' }, h('div', { class: 'fc-ico', style: { background: f.color } }, icon(f.icon, 20)), h('span', { class: 'badge gold' }, info[f.id])), h('div', null, h('h3', null, f.name), h('p', { class: 'muted small', style: { marginTop: '4px' } }, f.blurb)), h('div', { class: 'tags' }, f.tags.map(x => h('span', { class: 'badge' }, x))), h('div', { class: 'go' }, 'Open', icon('arrowR', 15))))),
    role === 'child' ? null : h('div', { class: 'card pad', style: { marginTop: '22px' } }, h('div', { class: 'h3', style: { marginBottom: '4px' } }, 'How the features connect'), h('p', { class: 'muted small', style: { marginBottom: '14px' } }, 'Each review feeds the next: the weekly sentence becomes the monthly pattern, then the quarterly rating, the annual story and the family-wide picture.'),
      h('div', { class: 'flow' }, ...[['Weekly', '10 minutes'], ['Monthly', '30 to 45 minutes'], ['Quarterly', 'Ratings and patterns'], ['Annual', 'The year in full'], ['Family', 'Every child together']].flatMap((x, i, arr) => [h('div', { class: 'node' }, h('b', null, x[0]), h('span', null, x[1])), i < arr.length - 1 ? h('div', { class: 'arrow' }, icon('arrowR', 18)) : null]))));
}
