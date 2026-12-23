import { today, parse, diffDays } from '../../lib/dates.js';
import { spi, colOf } from './model.js';
import { statusOf, planDue } from './f-bible.js';
import { checked } from './f-community.js';

export function spiritReminders(data, role) {
  if (!data.spiritual || role === 'child') return [];
  spi(data);
  const out = [], t = today(), c = (k, n) => colOf(data, k, n);
  const open = c('questions', 'questions').filter(q => q.status === 'Open' && q.date && diffDays(t, parse(q.date)) >= 14);
  if (open.length) out.push({ k: 'sq' + open.length, tone: 'blue', icon: 'message', title: 'Big questions still waiting', text: `${open.length} question${open.length === 1 ? ' has' : 's have'} been open for two weeks. Pick one for a bedtime conversation.`, href: '#/spiritual/questions/questions' });
  const rite = [...c('rites', 'rites').filter(r => r.date && r.status !== 'Done' && r.status !== 'Not for us' && diffDays(parse(r.date), t) >= 0 && diffDays(parse(r.date), t) <= 56), ...c('rites', 'festivals').filter(f => f.date && diffDays(parse(f.date), t) >= 0 && diffDays(parse(f.date), t) <= 28)].sort((a, b) => a.date.localeCompare(b.date))[0];
  if (rite) out.push({ k: 'sr' + rite.id, tone: 'amber', icon: 'calendar', title: `Coming up: ${rite.name}`, text: `${diffDays(parse(rite.date), t)} days to go. Check the preparation and who will be there.`, href: '#/spiritual/rites' });
  const due = c('hard', 'loss').filter(l => l.checked && diffDays(parse(l.checked), t) >= 0 && diffDays(parse(l.checked), t) <= 7)[0];
  if (due) out.push({ k: 'sl' + due.id, tone: 'gold', icon: 'heart', title: 'A gentle check-in is due', text: `Time to ask how things are after ${due.who || 'the loss'}.`, href: '#/spiritual/hard/loss' });
  const unchecked = c('mentors', 'profiles').filter(p => p.status !== 'No longer' && p.tier !== 'Inner circle' && checked(p) < 3).length + c('community', 'people').filter(p => checked(p) < 3).length;
  if (unchecked) out.push({ k: 'ss' + unchecked, tone: 'amber', icon: 'shield', title: 'Safeguarding checks to finish', text: `${unchecked} adult${unchecked === 1 ? ' has' : 's have'} fewer than three checks ticked. Open the people page to finish them.`, href: '#/spiritual/community/people' });
  const iso0 = new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const dueV = c('bible', 'memory').flatMap(p => (p.steps || []).filter(s => !s.done && s.d <= iso0)).length, dueR = c('bible', 'plans').reduce((n, pl) => n + planDue(pl, iso0).length, 0);
  if (dueV + dueR) out.push({ k: 'sb' + dueV + '-' + dueR, tone: 'blue', icon: 'bookOpen', title: 'Bible tasks due', text: `${dueV ? dueV + ' verse step' + (dueV === 1 ? '' : 's') : ''}${dueV && dueR ? ' and ' : ''}${dueR ? dueR + ' chapter' + (dueR === 1 ? '' : 's') + ' to read' : ''} waiting.`, href: '#/spiritual/bible/today' });
  return out;
}
