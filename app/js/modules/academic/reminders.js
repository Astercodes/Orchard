import { today, iso, parse, diffDays, addDays } from '../../lib/dates.js';
import { acad, subjectStats, alertOf, curTerm, effectiveStatus, examDaysTo, projectStats, weekOf } from './model.js';

export function academicReminders(data, role) {
  if (!data.academic) return [];
  const a = acad(data), out = [], t = today(), now = iso(t);
  if (role !== 'child') {
    a.subjects.forEach(s => { const al = alertOf(s, subjectStats(a, s.id, curTerm().key)); if (al.level === 'red') out.push({ k: 'gr' + s.id, tone: 'red', icon: 'flame', title: `${s.name} is in the red`, text: al.why + '. Book a teacher meeting within five school days.', href: `#/academic/grades/subject/${s.id}` }); else if (al.level === 'amber') out.push({ k: 'ga' + s.id, tone: 'amber', icon: 'activity', title: `${s.name} needs watching`, text: al.why + '.', href: `#/academic/grades/subject/${s.id}` }); });
    a.meetings.filter(m => m.flag.on && !m.flag.resolved).forEach(m => out.push({ k: 'mf' + m.id, tone: 'red', icon: 'flag', title: `Open concern: ${m.teacher || 'parent-teacher meeting'}`, text: m.flag.reason || 'Flagged for follow-up until resolved.', href: `#/academic/meetings/${m.id}/reflect` }));
    (a.semesters || []).forEach(s => { const d = diffDays(parse(s.mid), t); if (d <= 0 && d >= -14 && !s.midRef.strong) out.push({ k: 'sm' + s.id, tone: 'amber', icon: 'target', title: `Mid-semester review: ${s.name}`, text: 'A goal off track at the midpoint can still be won.', href: `#/academic/semester/${s.id}/mid` }); });
    if (!a.entries.some(e => diffDays(t, parse(e.date)) <= 8) && a.entries.length) out.push({ k: 'gw', tone: 'blue', icon: 'edit', title: 'Sunday ritual: log this week\'s grades', text: 'No grades logged in the last week. Ten minutes keeps the tracker useful.', href: '#/academic/grades/log' });
  }
  a.exams.forEach(ex => { const d = examDaysTo(ex); if (d >= 0 && d <= 14) out.push({ k: 'ex' + ex.id, tone: d <= 3 ? 'red' : 'amber', icon: 'hourglass', title: `${ex.name} in ${d} day${d === 1 ? '' : 's'}`, text: 'Check the revision calendar and the exam day checklist.', href: `#/academic/exams/${ex.id}/calendar` }); });
  const wk = a.homework.weeks[weekOf(t)];
  if (wk) { const over = wk.items.filter(i => effectiveStatus(i) === 'overdue').length, dueToday = wk.items.filter(i => i.status !== 'done' && i.due === now).length;
    if (over) out.push({ k: 'hwo', tone: 'red', icon: 'clock', title: `${over} homework task${over > 1 ? 's' : ''} overdue`, text: 'Clear the red tasks first on the Priority Board.', href: '#/academic/homework/board' });
    if (dueToday) out.push({ k: 'hwd', tone: 'amber', icon: 'edit', title: `${dueToday} due today`, text: 'Start with the Must do first section.', href: '#/academic/homework/week' }); }
  (a.projects || []).forEach(p => { const s = projectStats(p); if (s.days >= 0 && s.days <= 7 && s.pct < 100) out.push({ k: 'pj' + p.id, tone: s.days <= 3 ? 'red' : 'amber', icon: 'layers', title: `${p.title}: ${s.days} day${s.days === 1 ? '' : 's'} left`, text: `${s.total - s.done} tasks still open. Submit at least 24 hours before the deadline.`, href: `#/academic/projects/${p.id}/hub` }); });
  return out;
}
