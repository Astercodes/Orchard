import { h, icon, callout, pct } from '../../lib/dom.js';
import { today } from '../../lib/dates.js';
import { MODULES } from '../registry.js';
import { signedIn, academicOverview } from '../../lib/cloud.js';
import { reminders } from '../goal-planning/reminders.js';
import { acad, termSummary, curTerm, subjectStats, alertOf, hwWeek, weekOf, examDaysTo, band, r1, projectStats } from './model.js';

export function render({ child, data, role, go }) {
  const a = acad(data), first = child.name.split(' ')[0], t = curTerm(), sum = termSummary(a, t.key);
  const lv = { red: 0, amber: 0 }; a.subjects.forEach(s => { const l = alertOf(s, subjectStats(a, s.id, t.key)).level; if (lv[l] != null) lv[l]++; });
  const wk = a.homework.weeks[weekOf(today())], hwDone = wk && wk.items.length ? pct(wk.items.filter(i => i.status === 'done').length, wk.items.length) : null;
  const nextExam = a.exams.map(e => ({ e, d: examDaysTo(e) })).filter(x => x.d >= 0).sort((x, y) => x.d - y.d)[0];
  const concerns = a.meetings.filter(m => m.flag.on && !m.flag.resolved).length, openProj = (a.projects || []).filter(p => projectStats(p).pct < 100).length;
  const mod = MODULES.find(m => m.id === 'academic'), rem = reminders(child.id).filter(r => /^#\/academic/.test(r.href)).slice(0, 3);
  // Subject averages worked out by the server from the Academic tables in the cloud account.
  const srv = h('div');
  if (signedIn() && role !== 'child') academicOverview(child.id).then(o => {
    if (!o.subjects.length) return;
    const low = o.subjects.filter(x => x.below).length;
    srv.append(h('div', { class: 'card pad', style: { marginBottom: '18px' } }, h('div', { class: 'row between' }, h('div', { class: 'h3' }, 'Totals from your cloud account'), h('span', { class: 'badge green' }, 'Calculated on the server')),
      h('div', { class: 'grid g4', style: { marginTop: '10px' } }, [[o.overall + '%', 'average across subjects'], [low, 'subjects below threshold'], [o.homework.set ? Math.round(100 * o.homework.done / o.homework.set) + '%' : '·', 'homework done, last 5 weeks'], [o.exams[0] ? o.exams[0].days + 'd' : '·', o.exams[0] ? o.exams[0].name : 'no exam ahead']].map(([b, l]) => h('div', null, h('div', { class: 'strong', style: { fontSize: '22px' } }, b), h('div', { class: 'muted small' }, l))))));
  }).catch(() => {});
  const feats = mod.features.filter(f => role !== 'child' || f.childOk);
  const info = { grades: sum.overall != null ? `${r1(sum.overall)}% average` : 'Log first grade', semester: `${(a.semesters || []).length} semester${(a.semesters || []).length === 1 ? '' : 's'}`, homework: hwDone != null ? `${hwDone}% done this week` : 'Nothing set', exams: nextExam ? `${nextExam.d} days to ${nextExam.e.name}` : 'No exam planned', meetings: concerns ? `${concerns} open concern${concerns > 1 ? 's' : ''}` : `${a.meetings.length} on record`, projects: openProj ? `${openProj} in progress` : 'No projects' };
  return h('div', null,
    h('div', { class: 'hero' }, h('div', { class: 'eyebrow' }, h('i'), 'Module 2 · Academic Command Center'),
      h('h1', null, role === 'child' ? 'Your homework and projects, in one place.' : `Where does ${first} really stand?`),
      h('p', null, role === 'child' ? 'Enter homework the day it is set, clear the red tasks first, and keep every project moving.' : 'Grades, homework, exams, teacher meetings and projects in one live picture, so nothing declines unnoticed between school reports.'),
      h('div', { class: 'hero-meta' }, role === 'child' ? [h('div', null, h('b', null, hwDone != null ? hwDone + '%' : '·'), h('span', null, 'HOMEWORK DONE')), h('div', null, h('b', null, openProj), h('span', null, 'OPEN PROJECTS'))] :
        [h('div', null, h('b', null, sum.overall != null ? r1(sum.overall) + '%' : '·'), h('span', null, 'TERM AVERAGE')), h('div', null, h('b', null, lv.red + lv.amber), h('span', null, 'SUBJECTS TO WATCH')), h('div', null, h('b', null, hwDone != null ? hwDone + '%' : '·'), h('span', null, 'HOMEWORK DONE')), h('div', null, h('b', null, nextExam ? nextExam.d + 'd' : '·'), h('span', null, 'NEXT EXAM'))])),
    rem.length ? h('div', { class: 'stack-sm', style: { marginBottom: '22px' } }, rem.map(r => h('a', { href: r.href }, callout(r.tone, r.icon, r.title, r.text, h('div', { style: { alignSelf: 'center', color: 'var(--ink-2)' } }, icon('arrowR', 16)))))) : null,
    srv,
    h('div', { class: 'row between', style: { marginBottom: '14px' } }, h('h2', { class: 'h2' }, 'Features')),
    h('div', { class: 'grid g3' }, feats.map(f => h('a', { class: 'card feat-card', href: `#/academic/${f.id}` }, h('div', { class: 'row between' }, h('div', { class: 'fc-ico', style: { background: f.color } }, icon(f.icon, 20)), h('span', { class: 'badge gold' }, info[f.id])), h('div', null, h('h3', null, f.name), h('p', { class: 'muted small', style: { marginTop: '4px' } }, f.blurb)), h('div', { class: 'tags' }, f.tags.map(x => h('span', { class: 'badge' }, x))), h('div', { class: 'go' }, 'Open', icon('arrowR', 15))))),
    role === 'child' ? null : h('div', { class: 'card pad', style: { marginTop: '22px' } }, h('div', { class: 'h3', style: { marginBottom: '4px' } }, 'How the six features connect'), h('p', { class: 'muted small', style: { marginBottom: '14px' } }, 'Meetings feed teacher comments into grades. Grades inform semester targets. Homework and projects produce the next grades.'),
      h('div', { class: 'flow' }, ...[['Semester Goal Sheet', 'Where we want each subject to land'], ['Grade Tracker', 'Where each subject really is'], ['Homework and Projects', 'The daily work that moves it'], ['Exam Prep', 'Preparing for the big checkpoints'], ['Teacher Notes', 'Evidence and agreed actions']].flatMap((n, i, arr) => [h('div', { class: 'node' }, h('b', null, n[0]), h('span', null, n[1])), i < arr.length - 1 ? h('div', { class: 'arrow' }, icon('arrowR', 18)) : null]))));
}
