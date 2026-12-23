import { h, icon, callout } from '../../lib/dom.js';
import { MODULES } from '../registry.js';
import { reminders } from '../goal-planning/reminders.js';
import { tal, colOf } from './model.js';
import { signedIn, talentsOverview } from '../../lib/cloud.js';

const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export function render({ child, data, role }) {
  tal(data);
  const first = child.name.split(' ')[0], c = (k, n) => colOf(data, k, n), J = data.talents.journals;
  const doms = ((J.ladders || {}).dom || []), levels = doms.reduce((s, d) => s + d.levels.filter(l => l.date).length, 0);
  const info = { inventory: pl(c('inventory', 'years').length, 'assessment'), activities: pl(c('activities', 'log').length, 'activity').replace('activitys', 'activities'), ladders: pl(doms.length, 'ladder'), auditions: pl(c('auditions', 'log').length, 'audition'), performances: pl(c('performances', 'log').length, 'event'), showcase: pl(c('showcase', 'events').length, 'showcase'), coaches: pl(c('coaches', 'profiles').length, 'mentor'), wall: pl(c('wall', 'log').length, 'award') };
  // Totals worked out by the server from the Talents tables in the cloud account.
  const srv = h('div');
  if (signedIn() && role !== 'child') talentsOverview(child.id).then(o => {
    if (!o.activities.total && !o.auditions.total && !o.performances.total && !o.wall) return;
    srv.append(h('div', { class: 'card pad', style: { marginBottom: '18px' } }, h('div', { class: 'row between' }, h('div', { class: 'h3' }, 'Totals from your cloud account'), h('span', { class: 'badge green' }, 'Calculated on the server')),
      h('div', { class: 'grid g4', style: { marginTop: '10px' } }, [[o.activities.active, `active activities (${o.activities.total} in all)`], [`${o.auditions.selected} / ${o.auditions.total}`, 'auditions with a positive outcome'], [o.performances.total, `performances and competitions · ${o.performances.last90} in the last 90 days${o.disciplines.length ? ` · most in ${o.disciplines[0]}` : ''}`], [o.wall, `achievements on the wall${o.mentors.rating != null ? ` · mentors rated ${o.mentors.rating}/5` : ''}`]].map(([n, l]) => h('div', null, h('div', { class: 'h2' }, String(n)), h('div', { class: 'muted small' }, l))))));
  }).catch(() => {});
  const mod = MODULES.find(m => m.id === 'talents'), rem = reminders(child.id).filter(r => /^#\/talents/.test(r.href)).slice(0, 3), feats = mod.features.filter(f => role !== 'child' || f.childOk);
  return h('div', null,
    h('div', { class: 'hero' }, h('div', { class: 'eyebrow' }, h('i'), 'Module 13 · Talents & Interests Discovery'),
      h('h1', null, role === 'child' ? 'Find what lights you up.' : `${first}'s talents and interests`),
      h('p', null, role === 'child' ? 'Try things, keep a record, and watch yourself get better at what you love.' : 'Observe what the child reaches for, keep the record of every activity, skill, audition and performance, and see which interests are becoming strengths.'),
      h('div', { class: 'hero-meta' }, [h('div', null, h('b', null, c('activities', 'log').length), h('span', null, 'ACTIVITIES')), h('div', null, h('b', null, levels), h('span', null, 'LEVELS REACHED')), h('div', null, h('b', null, c('wall', 'log').length), h('span', null, 'ON THE WALL'))])),
    rem.length ? h('div', { class: 'stack-sm', style: { marginBottom: '22px' } }, rem.map(r => h('a', { href: r.href }, callout(r.tone, r.icon, r.title, r.text, h('div', { style: { alignSelf: 'center', color: 'var(--ink-2)' } }, icon('arrowR', 16)))))) : null,
    role === 'child' ? null : h('a', { href: '#/learning', style: { display: 'block', marginBottom: '18px', textDecoration: 'none', color: 'inherit' } }, callout('blue', 'compass', 'Books, enrichment and curiosity projects live in Knowledge & Learning', 'One home for each feature, so nothing is recorded twice.', h('div', { style: { alignSelf: 'center' } }, 'Open Knowledge & Learning'))),
    srv,
    h('div', { class: 'row between', style: { marginBottom: '14px' } }, h('h2', { class: 'h2' }, 'Features')),
    h('div', { class: 'grid g3' }, feats.map(f => h('a', { class: 'card feat-card', href: `#/talents/${f.id}` }, h('div', { class: 'row between' }, h('div', { class: 'fc-ico', style: { background: f.color } }, icon(f.icon, 20)), h('span', { class: 'badge gold' }, info[f.id])), h('div', null, h('h3', null, f.name), h('p', { class: 'muted small', style: { marginTop: '4px' } }, f.blurb))))),
    role === 'child' ? null : h('div', { class: 'card pad', style: { marginTop: '22px' } }, h('div', { class: 'h3', style: { marginBottom: '4px' } }, 'How the features connect'), h('p', { class: 'muted small', style: { marginBottom: '14px' } }, 'The inventory points at interests, the activity log tests them, ladders and mentors deepen them, and the performance features and wall record the proof.'),
      h('div', { class: 'flow' }, ...[['Interest inventory', 'What draws them'], ['Activities', 'What they try'], ['Skills and mentors', 'How they grow'], ['Auditions and performances', 'Where it is tested'], ['Wall', 'What it adds up to']].flatMap((x, i, arr) => [h('div', { class: 'node' }, h('b', null, x[0]), h('span', null, x[1])), i < arr.length - 1 ? h('div', { class: 'arrow' }, icon('arrowR', 18)) : null]))));
}
