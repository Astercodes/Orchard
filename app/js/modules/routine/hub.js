import { h, icon, callout } from '../../lib/dom.js';
import { today, iso, diffDays, parse } from '../../lib/dates.js';
import { MODULES } from '../registry.js';
import { signedIn, routineOverview } from '../../lib/cloud.js';
import { reminders } from '../goal-planning/reminders.js';
import { rou } from './model.js';

export function render({ child, data, role }) {
  const R = rou(data), J = R.journals, first = child.name.split(' ')[0], col = (k, n) => ((J[k] || { cols: {} }).cols[n]) || [], t = today();
  const done = R.rt.child[iso(t)] || { morning: {}, evening: {} }, ds = Object.values(done.morning).filter(Boolean).length + Object.values(done.evening).filter(Boolean).length;
  const praise = col('praise', 'daily').filter(x => x.date && diffDays(t, parse(x.date)) <= 30 && diffDays(t, parse(x.date)) >= 0).length, inc = col('incident', 'incidents').filter(x => x.date && diffDays(t, parse(x.date)) <= 30 && diffDays(t, parse(x.date)) >= 0).length;
  const info = { routine: `${R.rt.morning.length + R.rt.evening.length} steps`, schedule: `${R.sched.acts ? R.sched.acts.length : 0} commitments`, chores: `${col('chores', 'assignments').length} chores`, household: `${col('household', 'inventory').filter(x => x.owner).length} assigned`, sticker: `${col('sticker', 'tracks').length} goals`, praise: `${col('praise', 'daily').length} observations`, incident: `${col('incident', 'incidents').length} logged`, meeting: `${col('meeting', 'meetings').length} meetings`, charter: `v${R.charter.version}${R.charter.signed.length ? ' signed' : ''}`, screen: R.screen.date ? 'Agreed' : 'Not yet agreed' };
  // Totals worked out by the server from the Routine tables in the cloud account.
  const srv = h('div');
  if (signedIn() && role !== 'child') routineOverview(child.id).then(o => {
    if (!o.routineTasks && !o.praise30 && !o.incidents30 && !o.stars) return;
    const wk = o.weekChecks;
    srv.append(h('div', { class: 'card pad', style: { marginBottom: '18px' } }, h('div', { class: 'row between' }, h('div', { class: 'h3' }, 'Totals from your cloud account'), h('span', { class: 'badge green' }, 'Calculated on the server')),
      h('div', { class: 'grid g4', style: { marginTop: '10px' } }, [[wk && wk.total ? Math.round(100 * wk.done / wk.total) + '%' : '·', 'routine steps done, last 7 days'], [o.praiseToIncident != null ? o.praiseToIncident + ' : 1' : o.praise30 + ' : 0', `praise to incidents, last 30 days (${o.praise30} and ${o.incidents30})`], [o.stars, 'stickers earned'], [o.openActions, 'open family-meeting actions']].map(([b, lab]) => h('div', null, h('div', { class: 'strong', style: { fontSize: '22px' } }, b), h('div', { class: 'muted small' }, lab))))));
  }).catch(() => {});
  const mod = MODULES.find(m => m.id === 'routine'), rem = reminders(child.id).filter(r => /^#\/routine/.test(r.href)).slice(0, 3), feats = mod.features.filter(f => role !== 'child' || f.childOk);
  return h('div', null,
    h('div', { class: 'hero' }, h('div', { class: 'eyebrow' }, h('i'), 'Module 5 · Routine & Discipline Hub'),
      h('h1', null, role === 'child' ? 'Your day, your routine.' : `The structure behind ${first}'s days`),
      h('p', null, role === 'child' ? 'Tick off your routine, earn your stickers and see your jobs at home.' : 'Routines, schedules, chores, rewards, discipline and family culture: the architecture that makes daily life calmer and a child more independent.'),
      h('div', { class: 'hero-meta' }, [h('div', null, h('b', null, ds), h('span', null, 'ROUTINE STEPS TODAY')), h('div', null, h('b', null, inc ? (praise / inc).toFixed(1) + ':1' : praise ? 'All+' : '·'), h('span', null, 'POSITIVE TO CORRECTIVE')), h('div', null, h('b', null, col('meeting', 'meetings').length), h('span', null, 'FAMILY MEETINGS'))])),
    rem.length ? h('div', { class: 'stack-sm', style: { marginBottom: '22px' } }, rem.map(r => h('a', { href: r.href }, callout(r.tone, r.icon, r.title, r.text, h('div', { style: { alignSelf: 'center', color: 'var(--ink-2)' } }, icon('arrowR', 16)))))) : null,
    srv,
    h('div', { class: 'row between', style: { marginBottom: '14px' } }, h('h2', { class: 'h2' }, 'Features')),
    h('div', { class: 'grid g3' }, feats.map(f => h('a', { class: 'card feat-card', href: `#/routine/${f.id}` }, h('div', { class: 'row between' }, h('div', { class: 'fc-ico', style: { background: f.color } }, icon(f.icon, 20)), h('span', { class: 'badge gold' }, info[f.id])), h('div', null, h('h3', null, f.name), h('p', { class: 'muted small', style: { marginTop: '4px' } }, f.blurb)), h('div', { class: 'tags' }, f.tags.map(x => h('span', { class: 'badge' }, x))), h('div', { class: 'go' }, 'Open', icon('arrowR', 15))))),
    role === 'child' ? null : h('div', { class: 'card pad', style: { marginTop: '22px' } }, h('div', { class: 'h3', style: { marginBottom: '4px' } }, 'How the features connect'), h('p', { class: 'muted small', style: { marginBottom: '14px' } }, 'The charter sets the values; routines and schedules build the day; rewards and praise reinforce; the log finds patterns; the family meeting brings it together.'),
      h('div', { class: 'flow' }, ...[['Family Charter', 'Who we are'], ['Routines & Schedule', 'The structure'], ['Chores & Rewards', 'Contribution and recognition'], ['Praise & Discipline Logs', 'Noticing and patterns'], ['Family Meeting', 'Where it all comes together']].flatMap((n, i, arr) => [h('div', { class: 'node' }, h('b', null, n[0]), h('span', null, n[1])), i < arr.length - 1 ? h('div', { class: 'arrow' }, icon('arrowR', 18)) : null]))));
}
