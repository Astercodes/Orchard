import { today, iso, parse, diffDays, mondayOf, MONTHS } from '../../lib/dates.js';
import { fin, colOf } from './model.js';

export function financeReminders(data, role, child) {
  if (!data.finance) return [];
  fin(data);
  const out = [], t = today(), c = (k, n) => colOf(data, k, n), J = data.finance.journals, wk = iso(mondayOf(t)), age = child && child.dob ? Math.floor((t - parse(child.dob)) / 3.156e10) : 10;
  const W = c('allowance', 'weeks');
  if (W.length && !W.some(w => w.date === wk) && (t.getDay() === 0 || t.getDay() === 1)) out.push({ k: 'al' + wk, tone: 'blue', icon: 'layers', title: 'Log this week\'s money', text: 'Split it into save, give and spend before it is spent.', href: '#/finance/allowance/week' });
  const inv = (J.invest || {}).c || {}, doneM = Object.values(inv).filter(x => x.done && (x.date || '').startsWith(iso(t).slice(0, 7))).length;
  if (age >= 10 && role === 'child' && !doneM && t.getDate() >= 15) out.push({ k: 'iv' + iso(t).slice(0, 7), tone: 'blue', icon: 'activity', title: 'This month\'s investing concept', text: 'One idea a month. Research it, do the exercise and ask a parent.', href: '#/finance/invest/map' });
  const cw = (J.career || {}).w || {};
  if (age >= 10 && !cw[String(t.getFullYear())] && t.getMonth() >= 8) out.push({ k: 'cr' + t.getFullYear(), tone: 'blue', icon: 'flag', title: 'Annual career exploration worksheet', text: 'One copy a year from age 10. Compare across years to watch the thinking evolve.', href: '#/finance/career/worksheet' });
  if (role === 'child') return out;
  const S = (J.fund || {}).setup;
  if (S && S.reviewMonth && S.reviewMonth.toLowerCase() === MONTHS[t.getMonth()].toLowerCase() && !c('fund', 'valuations').some(v => (v.date || '').startsWith(String(t.getFullYear())))) out.push({ k: 'fd' + t.getFullYear(), tone: 'amber', icon: 'trophy', title: 'College fund annual review', text: 'Record this year\'s statement value and check the plan is on track.', href: '#/finance/fund/valuations' });
  const goal = c('savings', 'goals').find(g => g.status === 'Active' && g.target && (g.dep || []).reduce((s, d) => s + (+d.amount || 0), 0) >= +g.target);
  if (goal) out.push({ k: 'sg' + goal.id, tone: 'green', icon: 'trophy', title: `Savings goal reached: ${goal.name}`, text: 'Celebrate it, then ask what the next goal is.', href: '#/finance/savings/sheets' });
  return out;
}
