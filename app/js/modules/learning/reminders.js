import { today, iso, parse, diffDays, mondayOf } from '../../lib/dates.js';
import { learn, mentorFlags, booksOf, readStats } from './model.js';

export function learningReminders(data, role) {
  if (!data.learning) return [];
  const l = learn(data), out = [], t = today(), y = t.getFullYear();
  const wk = ((l.journals || {}).week || {}).cols, dow = t.getDay(), thisMon = iso(mondayOf(t));
  if ((dow === 0 || dow >= 5) && !(wk && wk.entries.some(x => iso(mondayOf(parse(x.date))) === thisMon))) out.push({ k: 'wk' + thisMon, tone: 'blue', icon: 'calendar', title: 'Sunday ritual: what did you learn this week?', text: 'Five prompts, five minutes. Add this week\'s entry.', href: '#/learning/week/entries' });
  const gaps = ((l.journals || {}).gk || {}).cols; if (role !== 'child' && gaps && gaps.gaps.filter(g => g.status === 'Open' && (+g.wrong || 1) >= 3).length) out.push({ k: 'gkg', tone: 'amber', icon: 'bulb', title: 'Knowledge gaps keep coming back', text: 'A few topics have been wrong three times or more. Try a different way in.', href: '#/learning/gk/gaps' });
  const jx = k => (l.journals || {})[k], fz = jx('readlevel') && jx('readlevel').cols.fluency;
  if (fz && fz.length) { const lf = [...fz].sort((a, b) => b.date.localeCompare(a.date))[0]; if (diffDays(t, parse(lf.date)) > 42) out.push({ k: 'fl' + lf.id, tone: 'blue', icon: 'clock', title: 'Time for a fluency check', text: 'It has been six weeks. A relaxed words-per-minute reading takes five minutes.', href: '#/learning/readlevel/fluency' }); }
  const ls = jx('style') && jx('style').cols.assess; if (role !== 'child' && ls && ls.length) { const la = [...ls].sort((a, b) => b.date.localeCompare(a.date))[0]; if (diffDays(t, parse(la.date)) > 730) out.push({ k: 'ls' + la.id, tone: 'blue', icon: 'compass', title: 'Re-take the learning style quiz', text: 'It has been two years. Styles shift as children grow.', href: '#/learning/style/take' }); }
  if (role === 'child') {
    const last = [...l.books].sort((a, b) => (b.finished || '').localeCompare(a.finished || ''))[0];
    if (last && last.finished && diffDays(t, parse(last.finished)) > 21) out.push({ k: 'rd', tone: 'blue', icon: 'book', title: 'What are you reading next?', text: 'It has been a few weeks since you finished a book. Add the next one to your log.', href: '#/learning/reading/log' });
    return out;
  }
  if (!l.interest.some(i => i.year === y) && l.interest.length) out.push({ k: 'iv' + y, tone: 'blue', icon: 'compass', title: `${y} Interest Inventory not started`, text: 'Run it on or near the birthday, after a week of watching free-choice behaviour.', href: '#/learning/interest/new' });
  l.mentors.forEach(m => { const f = mentorFlags(m)[0]; if (f && m.status === 'active' && (m.quality || []).length >= 2) out.push({ k: 'mn' + m.id, tone: 'amber', icon: 'users', title: `Mentor check: ${m.name}`, text: f, href: `#/learning/mentors/${m.id}/quality` }); });
  l.shows.forEach(s => { const d = diffDays(parse(s.date), t);
    if (d >= 0 && d <= 14) out.push({ k: 'sh' + s.id, tone: d <= 3 ? 'red' : 'amber', icon: 'flag', title: `${s.name}: ${d} day${d === 1 ? '' : 's'} to go`, text: 'Check the readiness scores, the equipment list and the mental preparation log.', href: `#/learning/showcase/${s.id}/${d <= 2 ? 'ready' : 'countdown'}` });
    if (d < 0 && d >= -2 && !s.debrief.well) out.push({ k: 'sd' + s.id, tone: 'blue', icon: 'edit', title: `Debrief ${s.name}`, text: 'Complete the post-event debrief within 48 hours, while it is fresh.', href: `#/learning/showcase/${s.id}/ready` }); });
  l.events.forEach(e => { const d = diffDays(t, parse(e.date)); if (!e.upcoming && d >= 0 && d <= 2 && !e.well) out.push({ k: 'ev' + e.id, tone: 'amber', icon: 'clock', title: `Reflect on ${e.name}`, text: 'The first 24 hours decide whether an event becomes a lesson. Complete the reflection and journal.', href: `#/learning/performance/${e.id}/reflection` }); });
  const rs = readStats(booksOf(l, y)); if (l.books.length && t.getMonth() >= 5 && rs.n < 4) out.push({ k: 'rlow', tone: 'blue', icon: 'book', title: 'Reading has been quiet this year', text: `${rs.n} book${rs.n === 1 ? '' : 's'} logged so far. A library visit could restart it.`, href: '#/learning/reading/dashboard' });
  return out;
}
