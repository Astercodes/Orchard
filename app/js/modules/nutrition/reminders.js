import { today, iso, parse, diffDays } from '../../lib/dates.js';
import { nut, colOf, ageMonths } from './model.js';

export function nutritionReminders(data, role, child) {
  if (!data.nutrition || role === 'child') return [];
  nut(data);
  const out = [], t = today(), c = (k, n) => colOf(data, k, n);
  const ms = c('growth', 'measurements').filter(x => x.date).sort((a, b) => b.date.localeCompare(a.date)), am = child ? ageMonths(child.dob) : 96, gap = am < 12 ? 31 : am < 60 ? 183 : am < 144 ? 365 : 183;
  if (!ms.length || diffDays(t, parse(ms[0].date)) > gap) out.push({ k: 'gr' + iso(t).slice(0, 7), tone: 'blue', icon: 'activity', title: 'Time to measure', text: ms.length ? `Last measured ${ms[0].date}. Add height and weight.` : 'Add the first height and weight.', href: '#/nutrition/growth/measurements' });
  const sup = c('supps', 'stock').filter(s => s.perDay && Math.floor((s.left || 0) / s.perDay) <= (s.reorder || 14)); if (sup.length) out.push({ k: 'sp' + sup.length + sup[0].name, tone: 'amber', icon: 'leaf', title: 'Supplement running low', text: `${sup[0].name}: about ${Math.floor((sup[0].left || 0) / (sup[0].perDay || 1))} days left.`, href: '#/nutrition/supps/stock' });
  const w = c('food', 'allergens').filter(a => a.clear === 'Watching (3 days)' && a.date && diffDays(t, parse(a.date)) <= 3); if (w.length) out.push({ k: 'fw' + w[0].id, tone: 'amber', icon: 'clock', title: 'Allergen watch window', text: `${w[0].allergen}: no new foods until three days have passed.`, href: '#/nutrition/food/rule' });
  const sc = c('intolerance', 'school').filter(s => s.review && diffDays(parse(s.review), t) <= 30); if (sc.length) out.push({ k: 'ns' + sc[0].id, tone: 'amber', icon: 'users', title: 'Allergy plan review due', text: sc[0].setting, href: '#/nutrition/intolerance/school' });
  const X = (data.nutrition.journals.meals || {}), pl = (X.plans || {}), dow = (t.getDay() + 6) % 7; if (dow >= 4) { const nk = iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() + (7 - dow))); const p = pl[nk]; if (!p || !Object.values(p.slots || {}).some(a => a.some(Boolean))) out.push({ k: 'mp' + nk, tone: 'blue', icon: 'calendar', title: 'Plan next week\'s meals', text: 'Fill the planner before the weekend shop.', href: '#/nutrition/meals/plan' }); }
  return out;
}
