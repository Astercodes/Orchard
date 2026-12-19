import { today, iso, parse, diffDays } from '../../lib/dates.js';
import { soc, colOf } from './model.js';
import { qKey } from './journals9.js';

export function socialReminders(data, role) {
  if (!data.social) return [];
  soc(data);
  const out = [], t = today(), c = (k, n) => colOf(data, k, n);
  const pe = [...c('peer', 'entries')].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (role === 'child') { if (!pe || diffDays(t, parse(pe.date)) > 35) out.push({ k: 'pp' + iso(t).slice(0, 7), tone: 'blue', icon: 'shield', title: 'Peer pressure journal', text: 'One scenario this month. Pick one that makes you slightly uncomfortable.', href: '#/social/peer/bank' }); return out; }
  const Q = (data.social.journals.confidence || {}).q || {}, k = qKey(t); if (!Q[k] || !Object.values(Q[k].ctx || {}).some(x => x.c)) out.push({ k: 'sc' + k, tone: 'blue', icon: 'activity', title: 'Quarterly confidence rating', text: `Rate ${k.replace('-', ' ')}: child first, then parent.`, href: '#/social/confidence/rate' });
  if (!pe || diffDays(t, parse(pe.date)) > 35) out.push({ k: 'pp' + iso(t).slice(0, 7), tone: 'blue', icon: 'shield', title: 'Peer pressure journal is due', text: 'One scenario a month. Offer, do not insist.', href: '#/social/peer/bank' });
  const focus = c('skills', 'skills').filter(s => s.status === 'Current focus'), mo = c('skills', 'monthly'), ml = [...mo].sort((a, b) => b.id.localeCompare(a.id))[0];
  if (focus.length && (!ml || !String(ml.month || '').includes(String(t.getFullYear())) || diffDays(t, parse(iso(new Date(t.getFullYear(), t.getMonth(), 1)))) >= 20 && mo.length < 1)) out.push({ k: 'sk' + iso(t).slice(0, 7), tone: 'amber', icon: 'target', title: 'Monthly social skills review', text: `Focus: ${focus.map(s => s.skill).join(', ')}`, href: '#/social/skills/monthly' });
  const ppl = c('circle', 'people'); if (ppl.length) { const y = Math.max(...ppl.map(p => +p.year || 0)); if (y < t.getFullYear()) out.push({ k: 'fc' + t.getFullYear(), tone: 'blue', icon: 'heart', title: 'Time to redraw the friendship map', text: `The last map is from ${y}. The changes are the story.`, href: '#/social/circle/people' }); const fl = ppl.filter(p => +p.year === y && p.flag && p.flag !== 'None'); if (fl.length) out.push({ k: 'ff' + fl.length + y, tone: 'amber', icon: 'alert', title: 'A friendship is flagged', text: `${fl[0].name}: ${fl[0].flag}`, href: '#/social/circle/read' }); }
  return out;
}
