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
  const rs = readStats(booksOf(l, y)); if (l.books.length && t.getMonth() >= 5 && rs.n < 4) out.push({ k: 'rlow', tone: 'blue', icon: 'book', title: 'Reading has been quiet this year', text: `${rs.n} book${rs.n === 1 ? '' : 's'} logged so far. A library visit could restart it.`, href: '#/learning/reading/dashboard' });
  return out;
}
