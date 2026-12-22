import { h, icon, callout } from '../../lib/dom.js';
import { MODULES } from '../registry.js';
import { signedIn, healthOverview } from '../../lib/cloud.js';
import { reminders } from '../goal-planning/reminders.js';
import { hea, colOf, activeMeds, allergens } from './model.js';

export function render({ child, data, role }) {
  hea(data);
  const first = child.name.split(' ')[0], c = (k, n) => colOf(data, k, n), al = allergens(data), meds = activeMeds(data), vs = c('vacc', 'schedule'), given = vs.filter(x => x.status === 'Given').length, tot = vs.filter(x => !['Not applicable', 'Declined or deferred'].includes(x.status)).length;
  const info = { master: `${c('master', 'diagnoses').length} diagnoses`, vacc: `${given} of ${tot} given`, allergy: `${al.length} allergens`, meds: `${meds.length} active`, specialist: `${c('specialist', 'visits').length} visits`, contacts: `${c('contacts', 'providers').length} providers` };
  // Totals worked out by the server from the Health tables in the cloud account.
  const srv = h('div');
  if (signedIn() && role !== 'child') healthOverview(child.id).then(o => {
    if (!o.vaccinesGiven && !o.activeMeds && !o.sleep.nights && !o.fitness.sessions) return;
    srv.append(h('div', { class: 'card pad', style: { marginBottom: '18px' } }, h('div', { class: 'row between' }, h('div', { class: 'h3' }, 'Totals from your cloud account'), h('span', { class: 'badge green' }, 'Calculated on the server')),
      h('div', { class: 'grid g4', style: { marginTop: '10px' } }, [[o.sleep.hours != null ? o.sleep.hours + ' h' : '·', `average sleep, last 14 days (${o.sleep.nights} nights)`], [o.fitness.minutes, 'active minutes, last 7 days'], [o.activeMeds, `active medication${o.activeMeds === 1 ? '' : 's'}`], [o.vaccinesDue, 'vaccinations due and not booked']].map(([b, lab]) => h('div', null, h('div', { class: 'strong', style: { fontSize: '22px' } }, b), h('div', { class: 'muted small' }, lab))))));
  }).catch(() => {});
  const mod = MODULES.find(m => m.id === 'health'), rem = reminders(child.id).filter(r => /^#\/health/.test(r.href)).slice(0, 3);
  return h('div', null,
    h('div', { class: 'hero' }, h('div', { class: 'eyebrow' }, h('i'), 'Module 6 · Health Vault'),
      h('h1', null, `${first}'s medical record, always to hand`),
      h('p', null, 'One secure place for the medical history, vaccines, allergies, medication, specialist notes and contacts that a parent needs in a hurry. Built to be opened at every appointment and handed to every new provider.'),
      h('div', { class: 'hero-meta' }, [h('div', null, h('b', null, al.length), h('span', null, 'KNOWN ALLERGENS')), h('div', null, h('b', null, meds.length), h('span', null, 'ACTIVE MEDICATIONS')), h('div', null, h('b', null, tot ? Math.round(100 * given / tot) + '%' : '·'), h('span', null, 'VACCINE SCHEDULE'))])),
    al.length ? callout('red', 'alert', 'Allergy alert', al.map(a => a.allergen).join(' · ')) : null,
    rem.length ? h('div', { class: 'stack-sm', style: { margin: '14px 0 22px' } }, rem.map(r => h('a', { href: r.href }, callout(r.tone, r.icon, r.title, r.text, h('div', { style: { alignSelf: 'center', color: 'var(--ink-2)' } }, icon('arrowR', 16)))))) : null,
    srv,
    h('div', { class: 'row between', style: { margin: '18px 0 14px' } }, h('h2', { class: 'h2' }, 'Features')),
    h('div', { class: 'grid g3' }, mod.features.map(f => h('a', { class: 'card feat-card', href: `#/health/${f.id}` }, h('div', { class: 'row between' }, h('div', { class: 'fc-ico', style: { background: f.color } }, icon(f.icon, 20)), h('span', { class: 'badge gold' }, info[f.id])), h('div', null, h('h3', null, f.name), h('p', { class: 'muted small', style: { marginTop: '4px' } }, f.blurb)), h('div', { class: 'tags' }, f.tags.map(x => h('span', { class: 'badge' }, x))), h('div', { class: 'go' }, 'Open', icon('arrowR', 15))))),
    h('div', { class: 'card pad', style: { marginTop: '22px' } }, h('div', { class: 'h3', style: { marginBottom: '4px' } }, 'How the features connect'), h('p', { class: 'muted small', style: { marginBottom: '14px' } }, 'Allergies and medications feed the emergency card and the one-page summary, so a single update keeps every page current.'),
      h('div', { class: 'flow' }, ...[['Master History', 'Who the child is'], ['Allergies & Medication', 'What keeps them safe'], ['Vaccines', 'What protects them'], ['Specialist Notes', 'What was agreed'], ['Contacts & Card', 'Who to call']].flatMap((n, i, arr) => [h('div', { class: 'node' }, h('b', null, n[0]), h('span', null, n[1])), i < arr.length - 1 ? h('div', { class: 'arrow' }, icon('arrowR', 16)) : null]))));
}
