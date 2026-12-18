import { today, iso, parse, diffDays } from '../../lib/dates.js';
import { hea, colOf } from './model.js';

export function healthReminders(data, role) {
  if (!data.health || role === 'child') return [];
  hea(data);
  const out = [], t = today(), c = (k, n) => colOf(data, k, n);
  c('allergy', 'devices').filter(d => d.expiry && diffDays(parse(d.expiry), t) <= 60).forEach(d => out.push({ k: 'dev' + d.id, tone: 'red', icon: 'syringe', title: 'Auto-injector expiring', text: `${d.device} (${d.where || ''}) expires ${d.expiry}. Order a replacement.`, href: '#/health/allergy/devices' }));
  const r = c('meds', 'refills').filter(x => x.next && diffDays(parse(x.next), t) <= Math.max(5, (+x.lead || 2) + 3)).sort((a, b) => a.next.localeCompare(b.next))[0];
  if (r) out.push({ k: 'rf' + r.id + r.next, tone: r.cd === 'Controlled drug' ? 'red' : 'amber', icon: 'pill', title: `Refill due: ${r.med}`, text: r.cd === 'Controlled drug' ? 'Controlled drug: allow 5 to 7 working days.' : `Order ${r.lead || 2} working days ahead.`, href: '#/health/meds/refills' });
  const v = c('vacc', 'schedule').filter(x => x.status === 'Overdue' || x.status === 'Due now'); if (v.length) out.push({ k: 'vc' + v.length, tone: 'amber', icon: 'syringe', title: `${v.length} vaccine${v.length > 1 ? 's' : ''} to book`, text: `${v[0].vac} (${v[0].dose})`, href: '#/health/vacc/schedule' });
  const a = c('specialist', 'actions').filter(x => x.status !== 'Done' && x.due && parse(x.due) < t); if (a.length) out.push({ k: 'sa' + a.length, tone: 'amber', icon: 'flag', title: `${a.length} specialist action${a.length > 1 ? 's' : ''} overdue`, text: a[0].action, href: '#/health/specialist/actions' });
  c('contacts', 'insurance').filter(x => x.renewal && diffDays(parse(x.renewal), t) <= 30 && diffDays(parse(x.renewal), t) >= 0).forEach(x => out.push({ k: 'in' + x.id, tone: 'blue', icon: 'shield', title: 'Policy renewing', text: `${x.provider} renews ${x.renewal}.`, href: '#/health/contacts/insurance' }));
  return out;
}
