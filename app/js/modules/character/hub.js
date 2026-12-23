import { h, icon, callout } from '../../lib/dom.js';
import { today, iso, mondayOf, parse, diffDays } from '../../lib/dates.js';
import { MODULES } from '../registry.js';
import { reminders } from '../goal-planning/reminders.js';
import { chr, colOf } from './model.js';
import { signedIn, characterOverview } from '../../lib/cloud.js';

export function render({ child, data, role }) {
  chr(data);
  const first = child.name.split(' ')[0], c = (k, n) => colOf(data, k, n), L = (data.character.journals.letter || {}).letters || [], y = String(today().getFullYear());
  const hrs = c('service', 'log').reduce((s, x) => s + (+x.hours || 0), 0), anon = c('kindness', 'acts').filter(x => x.anon === 'Yes').length;
  const info = { virtue: `${new Set(c('virtue', 'weeks').map(x => (x.virtue || '').toLowerCase())).size} virtues`, gratitude: `${c('gratitude', 'daily').length} entries`, kindness: `${c('kindness', 'acts').length} acts`, service: `${hrs} hours`, faith: `${c('faith', 'worldview').length} worldview entries`, integrity: role === 'child' ? `${c('integrity', 'entries').length} private entries` : 'Private to your child', letter: `${L.length} letters` };
  // Totals worked out by the server from the Character tables in the cloud account.
  const srv = h('div');
  if (signedIn() && role !== 'child') characterOverview(child.id).then(o => {
    if (!o.kindness.count && !o.service.sessions && !o.gratitude.count && !o.integrity.count) return;
    srv.append(h('div', { class: 'card pad', style: { marginBottom: '18px' } }, h('div', { class: 'row between' }, h('div', { class: 'h3' }, 'Totals from your cloud account'), h('span', { class: 'badge green' }, 'Calculated on the server')),
      h('div', { class: 'grid g4', style: { marginTop: '10px' } }, [[o.service.hours, `service hours across ${o.service.sessions} sessions${o.serviceGoal ? ` · goal ${o.serviceGoal}` : ''}`], [o.kindness.count, `kind acts (${o.kindness.last30} in the last 30 days, ${o.kindness.anonymous} anonymous)`], [o.gratitude.count, `gratitude entries (${o.gratitude.last30} in the last 30 days)`], [o.integrity.count, `integrity entries · ${o.integrity.repaired} repaired${o.virtueRating != null ? ` · virtue growth ${o.virtueRating}/5` : ''}`]].map(([n, l]) => h('div', null, h('div', { class: 'h2' }, String(n)), h('div', { class: 'muted small' }, l))))));
  }).catch(() => {});
  const mod = MODULES.find(m => m.id === 'character'), rem = reminders(child.id).filter(r => /^#\/character/.test(r.href)).slice(0, 3), feats = mod.features.filter(f => role !== 'child' || f.childOk);
  return h('div', null,
    h('div', { class: 'hero' }, h('div', { class: 'eyebrow' }, h('i'), 'Module 9 · Character & Values OS'),
      h('h1', null, role === 'child' ? 'Who you are becoming.' : `${first}'s character`),
      h('p', null, role === 'child' ? 'Practise one virtue a week, notice what you are grateful for, do good when no one is watching and write to the person you will be.' : 'Virtues, gratitude, kindness, service, faith and integrity. Character is not who a child is on their best day: it is who they are when it costs something and no one is watching.'),
      h('div', { class: 'hero-meta' }, [h('div', null, h('b', null, c('virtue', 'sunday').length), h('span', null, 'VIRTUE REFLECTIONS')), h('div', null, h('b', null, anon), h('span', null, 'ANONYMOUS KINDNESSES')), h('div', null, h('b', null, hrs), h('span', null, 'SERVICE HOURS'))])),
    rem.length ? h('div', { class: 'stack-sm', style: { marginBottom: '22px' } }, rem.map(r => h('a', { href: r.href }, callout(r.tone, r.icon, r.title, r.text, h('div', { style: { alignSelf: 'center', color: 'var(--ink-2)' } }, icon('arrowR', 16)))))) : null,
    srv,
    h('div', { class: 'row between', style: { marginBottom: '14px' } }, h('h2', { class: 'h2' }, 'Features')),
    h('div', { class: 'grid g3' }, feats.map(f => h('a', { class: 'card feat-card', href: `#/character/${f.id}` }, h('div', { class: 'row between' }, h('div', { class: 'fc-ico', style: { background: f.color } }, icon(f.icon, 20)), h('span', { class: 'badge gold' }, info[f.id])), h('div', null, h('h3', null, f.name), h('p', { class: 'muted small', style: { marginTop: '4px' } }, f.blurb)), h('div', { class: 'tags' }, f.tags.map(x => h('span', { class: 'badge' }, x))), h('div', { class: 'go' }, 'Open', icon('arrowR', 15))))),
    role === 'child' ? null : h('div', { class: 'card pad', style: { marginTop: '22px' } }, h('div', { class: 'h3', style: { marginBottom: '4px' } }, 'How the features connect'), h('p', { class: 'muted small', style: { marginBottom: '14px' } }, 'The virtue gives the week a focus; gratitude, kindness and service turn it into practice; faith holds the big questions; integrity is where it is tested in private; the letter keeps who the child is right now.'),
      h('div', { class: 'flow' }, ...[['Virtue of the week', 'The focus'], ['Gratitude & kindness', 'The daily practice'], ['Service', 'The wider world'], ['Faith & worldview', 'The big questions'], ['Integrity log', 'The private test'], ['Letter to self', 'The record']].flatMap((n, i, arr) => [h('div', { class: 'node' }, h('b', null, n[0]), h('span', null, n[1])), i < arr.length - 1 ? h('div', { class: 'arrow' }, icon('arrowR', 18)) : null]))));
}
