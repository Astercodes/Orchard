import { today, iso, parse, diffDays, mondayOf } from '../../lib/dates.js';
import { rev, colOf } from './model.js';

export function reviewReminders(data, role, child) {
  if (!data.review) return [];
  rev(data);
  const out = [], t = today(), c = (k, n) => colOf(data, k, n), wk = iso(mondayOf(t)), ym = iso(t).slice(0, 7), yr = t.getFullYear(), m = t.getMonth(), d = t.getDate();
  if (c('weekly', 'weeks').length && !c('weekly', 'weeks').some(w => w.week === wk) && (t.getDay() === 0 || t.getDay() === 6)) out.push({ k: 'rw' + wk, tone: 'blue', icon: 'calendar', title: 'Weekly review', text: 'Ten minutes, same place. One honest sentence per area.', href: '#/review/weekly/weeks' });
  if (c('monthly', 'months').length && !c('monthly', 'months').some(x => (x.date || '').slice(0, 7) === ym) && d >= 26) out.push({ k: 'rm' + ym, tone: 'blue', icon: 'calendar', title: 'Monthly review', text: 'Start by reading last month\'s intention together.', href: '#/review/monthly/months' });
  if (role === 'child') return out;
  const q = Math.floor(m / 3) + 1;
  if (c('quarterly', 'quarters').length && (m % 3 === 2 && d >= 15) && !c('quarterly', 'quarters').some(x => x.q === 'Q' + q && +x.year === yr)) out.push({ k: 'rq' + yr + q, tone: 'amber', icon: 'layers', title: `Q${q} review is due`, text: 'End of term: ratings, four questions per area and the pattern review.', href: '#/review/quarterly/quarters' });
  if (m === 0 && c('family', 'family').length && !c('family', 'family').some(x => +x.year === yr - 1)) out.push({ k: 'rf' + yr, tone: 'amber', icon: 'home', title: 'Family annual review', text: 'Review every child, then the whole family. The heartbeat of the system.', href: '#/review/family/children' });
  if (child && child.dob && c('annual', 'years').length) { const bd = parse(child.dob); bd.setFullYear(yr); const gap = diffDays(t, bd); if (gap >= -14 && gap <= 14 && !c('annual', 'years').some(x => +x.year === yr)) out.push({ k: 'ra' + yr, tone: 'gold', icon: 'trophy', title: 'Annual child review', text: 'Around the birthday: two to three hours, six questions per area. Archive it in the Vault.', href: '#/review/annual/years' }); }
  return out;
}
