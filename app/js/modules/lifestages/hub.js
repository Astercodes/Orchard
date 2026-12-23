import { h, icon, callout } from '../../lib/dom.js';
import { today, parse } from '../../lib/dates.js';
import { MODULES } from '../registry.js';
import { reminders } from '../goal-planning/reminders.js';
import { life } from './model.js';
import { signedIn, lifestagesOverview } from '../../lib/cloud.js';

export function render({ child, data, role }) {
  life(data);
  const first = child.name.split(' ')[0], age = child.dob ? Math.floor((today() - parse(child.dob)) / 3.156e10) : 9, mod = MODULES.find(m => m.id === 'lifestages'), rem = reminders(child.id).filter(r => /^#\/(lifestages|health\/senses)/.test(r.href)).slice(0, 3);
  const fit = f => !f.ages || (age >= f.ages[0] && age <= f.ages[1]), all = mod.features.filter(f => role !== 'child' || f.childOk), mine = all.filter(fit), rest = all.filter(f => !fit(f));
  // Totals worked out by the server from the Life Stages tables in the cloud account.
  const srv = h('div');
  if (signedIn() && role !== 'child') lifestagesOverview(child.id).then(o => {
    if (!o.milestones.total && !o.incidents.total && !o.careers.count && !o.ids.total && !o.trips.upcoming) return;
    const idl = o.ids.expired ? `${o.ids.expired} expired` : o.ids.expiringSoon ? `${o.ids.expiringSoon} expiring within 6 months` : o.ids.nextExpiry ? `next expires ${o.ids.nextExpiry}` : 'none expiring';
    srv.append(h('div', { class: 'card pad', style: { marginBottom: '18px' } }, h('div', { class: 'row between' }, h('div', { class: 'h3' }, 'Totals from your cloud account'), h('span', { class: 'badge green' }, 'Calculated on the server')),
      h('div', { class: 'grid g4', style: { marginTop: '10px' } }, [[`${o.milestones.achieved} / ${o.milestones.total}`, 'early milestones achieved'], [o.incidents.open, `open digital incidents (${o.incidents.total} logged)`], [o.trips.upcoming, `upcoming trips${o.trips.next ? ` · next ${o.trips.next}` : ''}${o.trips.budget ? ` · £${Math.round(o.trips.budget).toLocaleString('en-GB')} budgeted` : ''}`], [o.ids.total, `identity documents · ${idl}`]].map(([n, l]) => h('div', null, h('div', { class: 'h2' }, String(n)), h('div', { class: 'muted small' }, l))))));
  }).catch(() => {});
  const card = (f, dim) => h('a', { class: 'card feat-card', style: dim ? { opacity: .72 } : null, href: `#/lifestages/${f.id}` }, h('div', { class: 'row between' }, h('div', { class: 'fc-ico', style: { background: f.color } }, icon(f.icon, 20)), f.ages && (f.ages[0] > 0 || f.ages[1] < 18) ? h('span', { class: 'badge gold' }, `Ages ${f.ages[0]} to ${f.ages[1]}`) : h('span', { class: 'badge' }, 'All ages')), h('h3', { class: 'h3' }, f.name), h('p', { class: 'muted small' }, f.blurb), h('div', { class: 'go' }, 'Open', icon('arrowR', 15)));
  return h('div', null,
    h('div', { class: 'hero' }, h('div', { class: 'eyebrow' }, h('i'), 'Module 14 · Life Stages & Family Essentials'), h('h1', null, `The right tools for ${first} at ${age}`), h('p', null, 'Tools that fit each stage, from the first words to the first job, plus the family basics every household needs on paper.'),
      h('div', { class: 'hero-meta' }, [h('div', null, h('b', null, age), h('span', null, 'AGE')), h('div', null, h('b', null, mine.length), h('span', null, 'FIT NOW')), h('div', null, h('b', null, all.length), h('span', null, 'TOOLS'))])),
    rem.length ? h('div', { class: 'stack-sm', style: { marginBottom: '22px' } }, rem.map(r => h('a', { href: r.href }, callout(r.tone, r.icon, r.title, r.text)))) : null,
    srv,
    h('div', { class: 'row between', style: { marginBottom: '14px' } }, h('h2', { class: 'h2' }, `Recommended at ${age}`)), h('div', { class: 'grid g3' }, mine.map(f => card(f))),
    rest.length ? h('div', null, h('div', { class: 'row between', style: { margin: '28px 0 14px' } }, h('h2', { class: 'h2' }, 'For other ages')), h('div', { class: 'grid g3' }, rest.map(f => card(f, true)))) : null);
}
