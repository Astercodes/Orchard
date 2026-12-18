import { today, iso, parse, diffDays } from '../../lib/dates.js';
import { cog } from './model.js';
import { dueChecks } from './journals3.js';

export function cognitiveReminders(data, role) {
  if (!data.cognitive) return [];
  const c = cog(data), out = [], t = today(), ym = iso(t).slice(0, 7), done = (c.brain.done[ym] || {})[t.getDate()];
  if (!done || !done.done) out.push({ k: 'bc' + iso(t), tone: 'blue', icon: 'brain', title: 'Today\'s brain challenge', text: 'One challenge, five to fifteen minutes. Open today\'s card.', href: '#/cognitive/brain/today' });
  const m = (c.journals.memory || { cols: { sessions: [] } }).cols.sessions, due = dueChecks(m);
  if (due.length && role !== 'child') out.push({ k: 'mem' + due.length, tone: 'amber', icon: 'clock', title: `${due.length} memory check${due.length === 1 ? '' : 's'} due`, text: 'A retention check not done is a session that did not fully happen.', href: '#/cognitive/memory/checks' });
  const pr = (c.journals.problem || { cols: { log: [] } }).cols.log; if (role !== 'child' && pr.length && diffDays(t, parse([...pr].sort((a, b) => b.date.localeCompare(a.date))[0].date)) > 45) out.push({ k: 'ps', tone: 'blue', icon: 'puzzle', title: 'No problems logged for a while', text: 'Log the next problem the child works through, big or small.', href: '#/cognitive/problem/log' });
  return out;
}
