import { today, parse, diffDays, addDays, iso } from '../../lib/dates.js';
import { colOf } from './model.js';
import { colOf as hcol } from '../health/model.js';

export function lifeReminders(data, role, child) {
  if (role === 'child' || !data) return [];
  const out = [], t = today();
  if (data.lifestages) {
    colOf(data, 'idvault', 'docs').filter(d => d.expiry).forEach(d => { const n = diffDays(parse(d.expiry), t); if (n <= 120) out.push({ k: 'doc' + d.id, tone: n < 0 ? 'red' : 'amber', icon: 'lock', title: `${d.type}${d.name ? ' · ' + d.name : ''} ${n < 0 ? 'has expired' : 'expires in ' + n + ' days'}`, text: 'Renewals take weeks. Update the record once it is done.', href: '#/lifestages/idvault/docs' }); });
    const trip = colOf(data, 'travel', 'trips').filter(x => x.depart && x.status !== 'Cancelled' && x.status !== 'Taken' && diffDays(parse(x.depart), t) >= 0 && diffDays(parse(x.depart), t) <= 60).sort((a, b) => a.depart.localeCompare(b.depart))[0];
    if (trip) { const todo = colOf(data, 'docs', 'docs'); out.push({ k: 'trip' + trip.id, tone: 'blue', icon: 'plane', title: `${diffDays(parse(trip.depart), t)} days to ${trip.topic || trip.dest}`, text: 'Check passports, vaccines, insurance and the consent letter.', href: '#/lifestages/travel' }); }
    const age = child && child.dob ? Math.floor((t - parse(child.dob)) / 3.156e10) : null;
    if (age != null && age <= 5) { const due = colOf(data, 'early', 'reviews').filter(r => r.status === 'Due').length; if (due >= 3) out.push({ k: 'early' + due, tone: 'gold', icon: 'cake', title: 'Early years health checks to book', text: `${due} reviews are still marked due, including the 2-year check.`, href: '#/lifestages/early/reviews' }); }
  }
  [['dental', 6, 'Dental check-up'], ['vision', 24, 'Eye test']].forEach(([k, m, name]) => { const rows = hcol(data, 'senses', k).filter(r => r.date); if (!rows.length) return; const last = rows.sort((a, b) => b.date.localeCompare(a.date))[0], due = last.next || iso(addDays(parse(last.date), Math.round(m * 30.4))), n = diffDays(parse(due), t); if (n < 0) out.push({ k: 'sn' + k, tone: 'amber', icon: 'eye', title: `${name} overdue`, text: `Last recorded ${last.date}. Book the next one.`, href: '#/health/senses' }); });
  return out;
}
