import { today, parse, diffDays } from '../../lib/dates.js';
import { mem, colOf } from './model.js';

export function memoryReminders(data, role, child) {
  if (!data.memory || role === 'child') return [];
  mem(data);
  const out = [], t = today(), c = (k, n) => colOf(data, k, n), dob = child && child.dob ? parse(child.dob) : null;
  if (dob) {
    const a = Math.floor((t - dob) / 3.156e10), bd = new Date(dob); bd.setFullYear(dob.getFullYear() + a);
    const since = diffDays(t, bd);
    if (a >= 2 && a <= 18 && since >= 0 && since <= 14 && !c('favourites', 'years').some(y => String(y.age) === String(a))) out.push({ k: 'fv' + a, tone: 'gold', icon: 'gift', title: `Favourite Things at ${a}`, text: 'Birthday week is the time. Capture it while the answers belong to this age.', href: '#/memory/favourites/years' });
    if (a >= 17) { const L = ((data.memory.journals.legacy || {}).l) || {}, n = Object.keys(L).filter(k => /^s\d+$/.test(k) && (L[k] || '').trim()).length; if (n < 11) out.push({ k: 'lg' + a, tone: 'amber', icon: 'pen', title: 'Start the Legacy Letter', text: `${n} of 11 sections written. Allow two to four weeks before the 18th birthday.`, href: '#/memory/legacy/letter' }); }
  }
  const L = c('milestones', 'letters');
  if (L.length) { const last = L.map(l => l.date).sort().pop(); if (last && diffDays(t, parse(last)) > 150) out.push({ k: 'ms' + last, tone: 'blue', icon: 'mail', title: 'A milestone worth a letter?', text: 'It has been a while since the last one. Write within 48 hours of the moment.', href: '#/memory/milestones/map' }); }
  const cap = c('capsule', 'items').filter(x => x.status !== 'Opened' && x.open && diffDays(parse(x.open), t) <= 0);
  if (cap.length) out.push({ k: 'tc' + cap[0].id, tone: 'gold', icon: 'gift', title: 'A time capsule is ready to open', text: cap[0].what + (cap.length > 1 ? ` and ${cap.length - 1} more` : ''), href: '#/memory/capsule/items' });
  if (child && child.dob && t.getMonth() >= 10 && !c('voice', 'answers').some(x => String(x.year) === String(t.getFullYear()))) out.push({ k: 'vo' + t.getFullYear(), tone: 'blue', icon: 'message', title: 'Yearly interview: In Their Own Words', text: 'Ask a few questions before the year ends and write the answers word for word.', href: '#/memory/voice/answers' });
  return out;
}
