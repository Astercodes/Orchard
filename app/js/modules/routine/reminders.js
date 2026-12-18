import { today, iso, parse, diffDays } from '../../lib/dates.js';
import { rou } from './model.js';

export function routineReminders(data, role) {
  if (!data.routine) return [];
  const R = rou(data), out = [], t = today(), J = R.journals, col = (k, n) => ((J[k] || { cols: {} }).cols[n]) || [];
  const dn = R.rt.child[iso(t)], steps = R.rt.morning.length;
  if (role === 'child') { if (!dn || Object.values(dn.morning).filter(Boolean).length < steps) out.push({ k: 'rt' + iso(t), tone: 'blue', icon: 'clock', title: 'Your routine today', text: 'Tick off each step as you go.', href: '#/routine/routine/today' }); return out; }
  const m = [...col('meeting', 'meetings')].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (m && diffDays(t, parse(m.date)) > 9) out.push({ k: 'fm' + m.id, tone: 'amber', icon: 'users', title: 'Family meeting is overdue', text: 'Same time every week, thirty minutes. Schedule this week\'s.', href: '#/routine/meeting/meetings' });
  const open = col('meeting', 'actions').filter(a => a.status !== 'Done' && a.due && parse(a.due) < t); if (open.length) out.push({ k: 'fa' + open.length, tone: 'amber', icon: 'flag', title: `${open.length} family action${open.length === 1 ? '' : 's'} overdue`, text: open[0].action, href: '#/routine/meeting/actions' });
  const p = [...col('praise', 'daily')].sort((a, b) => b.date.localeCompare(a.date))[0]; if (!p || diffDays(t, parse(p.date)) > 2) out.push({ k: 'pr' + iso(t), tone: 'blue', icon: 'heart', title: 'Notice something good today', text: 'One specific, positive observation. It takes a minute.', href: '#/routine/praise/daily' });
  const c = R.charter; if (c.review && diffDays(parse(c.review), t) <= 30) out.push({ k: 'ch' + c.version, tone: 'blue', icon: 'flag', title: 'Family charter review is due', text: 'Re-read it together and re-sign.', href: '#/routine/charter/sign' });
  return out;
}
