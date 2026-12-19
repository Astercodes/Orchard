import { today, iso, parse, diffDays, mondayOf } from '../../lib/dates.js';
import { chr, colOf } from './model.js';

export function characterReminders(data, role) {
  if (!data.character) return [];
  chr(data);
  const out = [], t = today(), c = (k, n) => colOf(data, k, n), wk = iso(mondayOf(t)), J = data.character.journals, L = (J.letter || {}).letters || [];
  const ready = L.filter(l => !l.opened && diffDays(parse(l.openOn), t) <= 0);
  if (ready.length) out.push({ k: 'lt' + ready[0].id, tone: 'green', icon: 'mail', title: 'A letter to a future self is ready to open', text: role === 'child' ? 'Read it alone first, then share it if you choose.' : 'Your child has a letter ready to open. They open it first.', href: '#/character/letter/archive' });
  if (role === 'child') {
    const w = c('virtue', 'weeks').find(x => x.begin === wk);
    if (!w) out.push({ k: 'vw' + wk, tone: 'blue', icon: 'compass', title: 'Pick this week\'s virtue', text: 'One virtue, three questions a day.', href: '#/character/virtue/bank' });
    else if (t.getDay() === 0 && !c('virtue', 'sunday').some(s => s.week === wk)) out.push({ k: 'vs' + wk, tone: 'amber', icon: 'pen', title: 'Sunday virtue reflection', text: `Look back at ${w.virtue} and answer honestly.`, href: '#/character/virtue/sunday' });
    const lt = c('gratitude', 'letters'); if (!lt.some(x => (x.date || '').startsWith(iso(t).slice(0, 7))) && t.getDate() >= 20) out.push({ k: 'gl' + iso(t).slice(0, 7), tone: 'blue', icon: 'mail', title: 'Monthly gratitude letter', text: 'Write to someone you have never properly thanked.', href: '#/character/gratitude/letters' });
    return out;
  }
  const w = c('virtue', 'weeks').find(x => x.begin === wk);
  if (!w) out.push({ k: 'vw' + wk, tone: 'blue', icon: 'compass', title: 'No virtue chosen this week', text: 'Offer one, or let your child choose.', href: '#/character/virtue/bank' });
  const sv = c('service', 'log'), last = [...sv].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (sv.length && last && diffDays(t, parse(last.date)) > 60) out.push({ k: 'sv' + iso(t).slice(0, 7), tone: 'blue', icon: 'heart', title: 'Service has gone quiet', text: 'Nothing logged for two months. Small regular sessions build the habit.', href: '#/character/service/log' });
  const mo = c('service', 'monthly'); if (sv.length && t.getDate() <= 7 && !mo.some(x => x.year === t.getFullYear() && x.month === ['January','February','March','April','May','June','July','August','September','October','November','December'][t.getMonth()])) out.push({ k: 'sm' + iso(t).slice(0, 7), tone: 'amber', icon: 'edit', title: 'Monthly service review', text: 'Review last month together: what did service teach them?', href: '#/character/service/monthly' });
  return out;
}
