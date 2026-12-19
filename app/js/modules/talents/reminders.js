import { today, parse, diffDays } from '../../lib/dates.js';
import { tal, colOf, yrOf } from './model.js';

export function talentReminders(data, role, child) {
  if (!data.talents || role === 'child') return [];
  tal(data);
  const out = [], t = today(), c = (k, n) => colOf(data, k, n), yr = String(t.getFullYear());
  if (child && child.dob && !c('inventory', 'years').some(y => yrOf(y.date) === yr)) {
    const dob = parse(child.dob), bd = new Date(dob); bd.setFullYear(t.getFullYear());
    if (Math.abs(diffDays(t, bd)) <= 14) out.push({ k: 'iv' + yr, tone: 'gold', icon: 'compass', title: 'Interest Inventory time', text: 'Birthday week is the time. Watch for a week, then complete the twelve domains.', href: '#/talents/inventory/years' });
  }
  const open = c('auditions', 'feedback').filter(f => f.action === 'Not yet acted on');
  if (open.length) out.push({ k: 'af' + open.length, tone: 'amber', icon: 'flag', title: 'Audition feedback not yet acted on', text: `${open.length} piece${open.length === 1 ? '' : 's'} of feedback still need a plan.`, href: '#/talents/auditions/feedback' });
  const nx = c('showcase', 'events').filter(e => e.status !== 'Performed' && e.date && diffDays(parse(e.date), t) >= 0 && diffDays(parse(e.date), t) <= 84).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (nx) out.push({ k: 'sc' + nx.id, tone: 'blue', icon: 'calendar', title: `Countdown: ${nx.name}`, text: `${diffDays(parse(nx.date), t)} days to go. Check this week on the twelve-week plan.`, href: '#/talents/showcase/countdown' });
  return out;
}
