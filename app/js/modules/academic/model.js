// Academic Command Center: data model and calculations (pure functions, no DOM).
import { uid } from '../../lib/dom.js';
import { parse, iso, today, addDays, diffDays, mondayOf } from '../../lib/dates.js';

/* ---------- grading ---------- */
export const COMPONENTS = [
  { id: 'assign', label: 'Assignments', short: 'HW', weight: 20 },
  { id: 'test', label: 'Tests & quizzes', short: 'Test', weight: 25 },
  { id: 'mid', label: 'Mid-term exam', short: 'Mid', weight: 25 },
  { id: 'final', label: 'Final exam', short: 'Final', weight: 30 },
];
export const BANDS = [
  { min: 90, letter: 'A', name: 'Distinction', gpa: 4.0, note: 'Exceptional, well above expectations' },
  { min: 80, letter: 'B', name: 'Merit', gpa: 3.5, note: 'Strong, well above average for the year group' },
  { min: 70, letter: 'C', name: 'Credit', gpa: 3.0, note: 'Good and solid, meeting expectations' },
  { min: 60, letter: 'D', name: 'Pass', gpa: 2.0, note: 'Adequate but below potential. Monitor closely' },
  { min: 40, letter: 'E', name: 'Below threshold', gpa: 1.0, note: 'Struggling. A structured plan is needed' },
  { min: 0, letter: 'F', name: 'Failing', gpa: 0, note: 'Immediate action. Consider specialist or school escalation' },
];
export const band = p => p == null ? null : BANDS.find(b => p >= b.min);
export const r1 = n => Math.round(n * 10) / 10;

export const DEFAULT_SUBJECTS = [
  ['English Language', 'Core'], ['Mathematics', 'Core'], ['Science', 'Core'], ['History', 'Core'], ['Geography', 'Core'],
  ['Spanish', 'Languages'], ['French', 'Languages'], ['Art & Design', 'Arts & PE'], ['Music', 'Arts & PE'], ['Physical Education', 'Arts & PE'],
];
export const GROUPS = ['Core', 'Languages', 'Arts & PE', 'Other'];

export const HW_SUBJECTS = ['Maths', 'English', 'Science', 'History', 'Geography', 'Languages', 'Art/Design', 'Computing', 'RE/PSHE', 'Other'];
export const subjectColor = name => { const i = Math.max(0, HW_SUBJECTS.indexOf(name)); const t = i / 9; const L = (a, b) => Math.round(a + (b - a) * t); return `rgb(245,${L(120, 35)},${L(30, 144)})`; };

export function acad(data) {
  const a = data.academic || (data.academic = {});
  if (!a.subjects) a.subjects = DEFAULT_SUBJECTS.map(([name, group]) => ({ id: uid('s'), name, group, teacher: '', threshold: 60, target: 85, action: '' }));
  a.entries = a.entries || []; a.comments = a.comments || [];
  a.weights = a.weights || Object.fromEntries(COMPONENTS.map(c => [c.id, c.weight]));
  a.homework = a.homework || { weeks: {}, long: [], rules: [], rulesOwn: ['', '', '', ''] };
  a.exams = a.exams || []; a.meetings = a.meetings || [];
  return a;
}

/* ---------- terms (UK style: Autumn Sep-Dec, Spring Jan-Mar, Summer Apr-Aug) ---------- */
export function termOf(dateIso) {
  const d = parse(dateIso), m = d.getMonth(), y = d.getFullYear();
  const idx = m >= 8 ? 0 : m <= 2 ? 1 : 2, ay = m >= 8 ? y : y - 1;
  const name = ['Autumn', 'Spring', 'Summer'][idx];
  return { key: `${ay}-${idx}`, order: ay * 3 + idx, label: `${name} ${m >= 8 ? y : y}`, name, ay };
}
export const curTerm = () => termOf(iso(today()));

/* ---------- statistics ---------- */
export const entryPct = e => e.max > 0 ? (e.marks / e.max) * 100 : null;
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;

export function subjectStats(a, sid, termKey) {
  let es = a.entries.filter(e => e.subject === sid && entryPct(e) != null);
  if (termKey) es = es.filter(e => termOf(e.date).key === termKey);
  es.sort((x, y) => x.date.localeCompare(y.date));
  const comps = {};
  COMPONENTS.forEach(c => { const v = es.filter(e => e.type === c.id).map(entryPct); comps[c.id] = v.length ? avg(v) : null; });
  const present = COMPONENTS.filter(c => comps[c.id] != null);
  const wsum = present.reduce((s, c) => s + (a.weights[c.id] || 0), 0);
  const overall = present.length ? (wsum ? present.reduce((s, c) => s + comps[c.id] * (a.weights[c.id] || 0), 0) / wsum : avg(present.map(c => comps[c.id]))) : null;
  const series = es.map(entryPct);
  return { es, comps, overall, count: es.length, series, last: es.at(-1) || null };
}
export function previousTermAvg(a, sid) {
  const ct = curTerm(); const keys = new Set(a.entries.filter(e => e.subject === sid).map(e => termOf(e.date))); const prev = [...keys].filter(t => t.order < ct.order).sort((x, y) => y.order - x.order)[0];
  if (!prev) return null; const s = subjectStats(a, sid, prev.key); return s.overall == null ? null : { term: prev, avg: s.overall };
}

export function alertOf(sub, st) {
  if (st.overall == null) return { level: 'none', why: 'No grades logged yet' };
  const thr = sub.threshold ?? 60, s = st.series, n = s.length;
  const recent = st.es.at(-1), drop = n >= 2 ? s[n - 2] - s[n - 1] : 0;
  const lastTwoClose = n >= 2 && diffDays(parse(recent.date), parse(st.es[n - 2].date)) <= 14;
  if (st.overall < thr) return { level: 'red', why: `Weighted average ${r1(st.overall)}% is below your ${thr}% threshold` };
  if (lastTwoClose && drop >= 15) return { level: 'red', why: `Dropped ${r1(drop)} points in the latest assessment` };
  if (st.overall < thr + 10) return { level: 'amber', why: `Within 10 points of your ${thr}% threshold` };
  if (n >= 3 && s[n - 3] > s[n - 2] && s[n - 2] > s[n - 1]) return { level: 'amber', why: 'Down for two consecutive assessments' };
  return { level: 'green', why: 'Above threshold and steady' };
}
export const LEVELS = { green: { label: 'On track', tone: 'green' }, amber: { label: 'Monitor', tone: 'amber' }, red: { label: 'Intervene', tone: 'red' }, none: { label: 'No data', tone: 'grey' } };

export function trendOf(a, sid) {
  const cur = subjectStats(a, sid, curTerm().key), prev = previousTermAvg(a, sid);
  if (cur.overall != null && prev) return { delta: cur.overall - prev.avg, prev: prev.avg };
  const s = cur.series; if (s.length >= 4) { const h = Math.floor(s.length / 2); return { delta: avg(s.slice(h)) - avg(s.slice(0, h)), prev: null }; }
  return { delta: null, prev: null };
}

export function patterns(a) {
  const out = [];
  a.subjects.forEach(sub => {
    const st = subjectStats(a, sub.id, curTerm().key), s = st.series, n = s.length; if (n < 3) return;
    const l3 = s.slice(-3), name = sub.name;
    if (n >= 3 && l3.every(v => v >= 80)) out.push({ sid: sub.id, tone: 'green', kind: 'Consistent strength', title: `${name}: holding ${Math.round(Math.min(...l3))}% or above`, action: 'Find out exactly what is working (environment, tutor, teacher relationship) and apply it to weaker subjects.' });
    else if (l3[0] < l3[1] && l3[1] < l3[2] && l3[2] - l3[0] >= 4) out.push({ sid: sub.id, tone: 'green', kind: 'Steady improvement', title: `${name}: rising across the last three assessments`, action: 'Identify what changed and keep it going. Steady improvement running well should be left to run.' });
    if (l3[0] > l3[1] && l3[1] > l3[2] && l3[0] - l3[2] >= 6) out.push({ sid: sub.id, tone: 'amber', kind: 'Gradual decline', title: `${name}: falling for three assessments in a row`, action: 'Intervene now, not at week six. Book a teacher check-in, review gaps and add 20 minutes of targeted practice a week.' });
    if (n >= 2 && s[n - 2] - s[n - 1] >= 15) out.push({ sid: sub.id, tone: 'red', kind: 'Sudden drop', title: `${name}: down ${Math.round(s[n - 2] - s[n - 1])} points in one assessment`, action: 'Check the context first (exam or coursework, new topic). One data point is not a pattern, but if another drop follows within two weeks, respond.' });
    const w = s.slice(-6); if (w.length >= 5 && Math.max(...w) - Math.min(...w) >= 25 && !(l3[0] > l3[1] && l3[1] > l3[2])) out.push({ sid: sub.id, tone: 'amber', kind: 'Inconsistency', title: `${name}: scores swing between ${Math.round(Math.min(...w))}% and ${Math.round(Math.max(...w))}%`, action: 'This is almost always topic-specific. Map the last six assessments by topic to find the two or three that drag the average down.' });
  });
  const declining = a.subjects.filter(sub => { const es = subjectStats(a, sub.id).es.filter(e => diffDays(today(), parse(e.date)) <= 28); if (es.length < 2) return false; const v = es.map(entryPct), h = Math.ceil(v.length / 2); return avg(v.slice(h)) < avg(v.slice(0, h)) - 3; });
  if (declining.length >= 3) out.unshift({ sid: null, tone: 'red', kind: 'Cross-subject decline', title: `${declining.length} subjects are declining at the same time`, action: 'This is rarely academic. Skip the tutoring and have a calm, private conversation about friendships, sleep, stress or home. The grades will follow wellbeing.', subjects: declining.map(x => x.name) });
  return out;
}

export function termSummary(a, termKey) {
  const rows = a.subjects.map(sub => ({ sub, st: subjectStats(a, sub.id, termKey) })).filter(r => r.st.overall != null);
  const overall = rows.length ? avg(rows.map(r => r.st.overall)) : null;
  return { rows, overall, gpa: rows.length ? avg(rows.map(r => band(r.st.overall).gpa)) : null };
}
export function allTerms(a) {
  const m = new Map(); a.entries.forEach(e => { const t = termOf(e.date); m.set(t.key, t); }); m.set(curTerm().key, curTerm());
  return [...m.values()].sort((x, y) => x.order - y.order);
}

/* ---------- homework ---------- */
export const DAYS = [['mon', 'Mon'], ['tue', 'Tue'], ['wed', 'Wed'], ['thu', 'Thu'], ['fri', 'Fri'], ['wkd', 'Wknd']];
export const PRIORITIES = [
  { value: 'must', label: 'Must do first', short: 'Must', tone: 'red', rank: 0, board: 'Do first' },
  { value: 'today', label: 'Do today', short: 'Today', tone: 'amber', rank: 1, board: 'Do soon' },
  { value: 'wait', label: 'Can wait', short: 'Wait', tone: 'green', rank: 2, board: 'Do later' },
  { value: 'optional', label: 'Optional', short: 'Optional', tone: 'grey', rank: 3, board: 'Optional' },
];
export const HW_STATUS = [{ value: 'notstarted', label: 'Not started', color: 'grey' }, { value: 'started', label: 'Started', color: 'amber' }, { value: 'done', label: 'Done', color: 'green' }, { value: 'overdue', label: 'Overdue', color: 'red' }];
export const EST = [5, 10, 15, 20, 30, 45, 60, 90, 120];
export const estLabel = m => m >= 120 ? '2+ hours' : m >= 60 ? (m === 60 ? '1 hour' : `${m / 60} hours`) : `${m} min`;
export const weekOf = d => iso(mondayOf(d));
export const hwWeek = (a, wk) => a.homework.weeks[wk] || (a.homework.weeks[wk] = { goal: '', items: [] });
export function effectiveStatus(it, now = today()) { if (it.status === 'done') return 'done'; if (it.due && parse(it.due) < now) return 'overdue'; return it.status || 'notstarted'; }
export function hwStats(a, weekKeys) {
  const items = weekKeys.flatMap(k => (a.homework.weeks[k] || { items: [] }).items);
  const bySub = HW_SUBJECTS.map(s => { const it = items.filter(i => i.subject === s); const done = it.filter(i => i.status === 'done').length; return { subject: s, set: it.length, done, pct: it.length ? Math.round(done / it.length * 100) : null, mins: it.reduce((t, i) => t + (i.est || 0), 0) }; });
  return { items, bySub, set: items.length, done: items.filter(i => i.status === 'done').length };
}
// Reads the tick pattern the guide teaches parents to look for.
export function tickPattern(items) {
  const rows = items.filter(i => Object.values(i.days || {}).some(Boolean)); if (!rows.length) return null;
  const tot = rows.map(i => DAYS.filter(([d]) => i.days[d]).length);
  const onlyLate = rows.filter(i => DAYS.filter(([d]) => i.days[d]).every(([d]) => d === 'fri' || d === 'wkd')).length;
  if (onlyLate / rows.length >= .6) return { tone: 'amber', title: 'Mostly last-minute', text: 'Most work happens on Friday or the weekend. Habit to build: choose one task on Monday and start it, even for 15 minutes.' };
  if (tot.filter(t => t >= 2).length / rows.length >= .5) return { tone: 'green', title: 'Work is spread across the week', text: 'Ticks on several days per task is the distributed-effort habit that carries into exams. Name it and celebrate it.' };
  return { tone: 'blue', title: 'Scattered pattern', text: 'No consistent rhythm yet. The Priority Board should be the first thing opened at the start of every homework session.' };
}
export const RULES = [
  ['Do the hardest thing first.', 'The task you are least looking forward to goes at the top. Always. Do it before anything else.'],
  ['Phone goes away before homework starts.', 'Put it in another room. Not face-down on the desk. You can have it back when the work is done.'],
  ['One task at a time. Finish it before starting the next.', 'Half-finished homework is the same as not done. A task that is 80% complete still has a red tick.'],
  ['Write every homework down the day it is set.', 'Not tonight, not when you remember. The moment your teacher sets it, it goes in the planner.'],
  ['Never lie to yourself about how long something takes.', 'If it took 45 minutes last time, it will take 45 minutes this time. Plan for the real time.'],
  ['Done means done properly, not done quickly.', 'Rushed work has to be done again, or it embeds mistakes.'],
];

/* ---------- exams ---------- */
export const EXAM_TYPES = ['End-of-term exam', 'Mock exam', 'Entrance exam', 'National / board exam', 'Class test', 'Other'];
export const PHASES = [
  { id: 'early', name: 'Early revision', tag: 'Build foundations', text: 'Cover every subject once and identify weak areas.', tone: '#F5781E' },
  { id: 'intensive', name: 'Intensive', tag: 'Go deep on gaps', text: 'Target the lowest-confidence topics and begin timed past papers.', tone: '#F74C5E' },
  { id: 'final', name: 'Final push', tag: 'Consolidate and rest', text: 'Past papers under timed conditions, light review, protect sleep.', tone: '#F52390' },
];
export const TOPICS = {
  Maths: ['Algebra', 'Geometry', 'Statistics', 'Number', 'Problem solving'], English: ['Essay writing', 'Comprehension', 'Poetry', 'Shakespeare', 'Spoken language'],
  Science: ['Cell biology', 'Chemistry', 'Physics', 'Ecosystems', 'Experiments'], History: ['Causes & effects', 'Source analysis', 'Chronology', 'Key figures', 'Essay'],
  Geography: ['Climate', 'Rivers', 'Urban', 'Fieldwork', 'Case studies'], Languages: ['Grammar', 'Vocabulary', 'Translation', 'Speaking', 'Writing'],
  'Art/Design': ['Drawing', 'Colour theory', 'Textiles', 'Digital', '3D work'], Computing: ['Algorithms', 'Programming', 'Data', 'Networks', 'Cyber security'],
  'RE/PSHE': ['World faiths', 'Ethics', 'Philosophy', 'Key texts', 'RS essay'], Other: ['Custom topic 1', 'Custom topic 2', 'Custom topic 3'],
};
export const EXAM_CHECKLISTS = [
  { id: 'week', title: 'The week before', items: ['Confirm exam date, time and location. Do not rely on memory.', 'Check what identification and materials are required.', 'Complete and review all past papers. No new material after this point.', 'Prepare all stationery: 2 pens, pencils, ruler, eraser, calculator if allowed.', 'Confirm the travel plan: route, timing and a backup.', 'Decide what your child needs from you on exam day.'] },
  { id: 'night', title: 'The night before', items: ['Pack the bag with all required materials. Check the list twice.', 'Lay out clothes and shoes. Nothing new. Comfort over appearance.', 'Set two alarms with generous buffer time.', 'Light review only: key facts, formulas, topic summaries. Nothing new.', 'Eat a good meal. Nothing heavy or unfamiliar.', 'In bed at curfew. Sleep is the final act of preparation.', 'Write a short note of encouragement and leave it where they will find it.'] },
  { id: 'morning', title: 'Exam morning', items: ['Wake up with plenty of time. No rushing, no tension.', 'Good breakfast: protein and complex carbs. No sugar crash.', 'Check the bag one final time.', 'Leave early. Arrive with at least 20 minutes to spare.', 'Offer a calm word before entering. Focus on effort, not outcome.', 'No last-minute revision outside the hall. It builds anxiety, not marks.'] },
  { id: 'after', title: 'Immediately after', items: ['Ask one question: "How did that feel?" Listen fully.', 'Avoid asking what they got right or wrong. Let the feelings settle.', 'Celebrate the effort before any result is known.', 'Give them time to decompress before any next-step conversation.', 'Note anything worth capturing for future preparation.', 'Go to the celebration planned in advance.'] },
];
export const EXAM_REFLECTION = [
  { group: 'How it went', items: [['feel', 'How I felt going in, honestly'], ['best', 'The section or question that went best'], ['hard', 'The section or question that was hardest'], ['enough', 'Was my preparation sufficient? What did I wish I had done more of?']] },
  { group: 'What I learned', items: [['how', 'What I know now about how I revise best'], ['change', 'What I would change about my preparation next time'], ['proud', 'What I am most proud of about how I prepared']] },
  { group: 'The result (when known)', items: [['result', 'Result, grade or score'], ['rfeel', 'How I feel about the result'], ['next', 'What this result tells me about my next steps']] },
  { group: 'From the parent', parent: true, items: [['pobs', 'What I observed about how this child prepared'], ['pproud', 'What I am most proud of: not the result, the process'], ['pdiff', 'What we will do differently together next time'], ['pmsg', 'A message to this child about what this exam proved about them']] },
];
export const PAPER_CONDITIONS = ['Full timed conditions', 'Timed, notes allowed', 'Untimed', 'Section only'];

export function examDaysTo(ex) { return diffDays(parse(ex.date), today()); }
export function examHours(ex) { return ex.subjects.map(s => ({ ...s, hours: Math.round((ex.hours || 0) * (s.weight || 0)) / 100 })); }
const slotHrs = ex => Math.max(0.25, Math.round((ex.prefs.session || 45) / 60 * 100) / 100);
export function phaseOfDay(ex, dateIso) { const d = diffDays(parse(ex.date), parse(dateIso)); return d > 28 ? PHASES[0] : d > 14 ? PHASES[1] : PHASES[2]; }
export function feasibility(ex) {
  const rest = ex.prefs.rest, restIdx = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'None'].indexOf(rest);
  const start = addDays(parse(ex.date), -42), from = start < today() ? today() : start; let days = 0;
  for (let d = from; d < parse(ex.date); d = addDays(d, 1)) if (d.getDay() !== restIdx) days++;
  const perDay = Math.min(3, Math.floor((ex.prefs.maxHours * 60) / (ex.prefs.session || 45)) || 1) * slotHrs(ex);
  const cap = Math.round(days * perDay * 10) / 10; return { days, perDay, capacity: cap, need: ex.hours || 0, ok: cap >= (ex.hours || 0), spare: Math.round((cap - (ex.hours || 0)) * 10) / 10 };
}
export function generateSchedule(ex) {
  const restIdx = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'None'].indexOf(ex.prefs.rest);
  const hrs = slotHrs(ex), slots = Math.min(3, Math.floor((ex.prefs.maxHours * 60) / (ex.prefs.session || 45)) || 1);
  const need = Object.fromEntries(examHours(ex).filter(s => s.name).map(s => [s.name, s.hours]));
  const diff = Object.fromEntries(ex.subjects.map(s => [s.name, s.difficulty || 3]));
  const topicsFor = n => ex.topics.filter(t => t.subject === n);
  const cursor = {}; const days = {};
  const start = addDays(parse(ex.date), -42), from = start < today() ? today() : start;
  const dayList = []; for (let d = from; d < parse(ex.date); d = addDays(d, 1)) if (d.getDay() !== restIdx) dayList.push(d);
  dayList.forEach((d, di) => {
    const key = iso(d), last = di === dayList.length - 1, used = new Set(), sess = [];
    const n = last ? 1 : slots;
    for (let s = 0; s < n; s++) {
      const cand = Object.keys(need).filter(k => need[k] > 0.01 && !used.has(k)).sort((x, y) => need[y] * (1 + diff[y] / 10) - need[x] * (1 + diff[x] / 10));
      if (!cand.length) break;
      const sub = cand[0]; used.add(sub);
      const ts = topicsFor(sub).slice().sort((x, y) => (x.before || 3) - (y.before || 3)); const i = cursor[sub] = (cursor[sub] || 0);
      const topic = last ? 'Light review of key facts only' : ts.length ? ts[i % ts.length].topic : (ex.subjects.find(x => x.name === sub) || {}).weakest || 'Topic review'; cursor[sub] = i + 1;
      const h = Math.min(hrs, need[sub]); need[sub] -= h; sess.push({ subject: sub, topic, hrs: Math.round(h * 100) / 100, status: 'planned' });
    }
    days[key] = { sessions: sess, note: '' };
  });
  return days;
}
export function newExam(f) {
  const ex = { id: uid('ex'), name: f.name, type: f.type, date: f.date, hours: Number(f.hours) || 60, created: iso(today()),
    subjects: f.subjects.map(n => ({ id: uid('es'), name: n, weight: Math.round(100 / f.subjects.length), difficulty: 3, weakest: '' })),
    prefs: { start: '17:00', maxHours: 3, rest: 'Sunday', session: 45, brk: 15 }, days: {}, topics: [], papers: [], checklist: {}, reflection: {} };
  ex.subjects.forEach(s => (TOPICS[s.name] || []).forEach(t => ex.topics.push({ id: uid('t'), subject: s.name, topic: t, before: 0, hours: 0, after: 0, revised: false, notes: '' })));
  return ex;
}

/* ---------- parent-teacher meetings ---------- */
export const MEETING_TYPES = ['Parents evening', 'Requested by school', 'Requested by parent', 'Review meeting', 'SEND / EHCP review', 'Pastoral / wellbeing', 'Academic concern', 'Other'];
export const RATING_DIMS = [['attain', 'Academic attainment', 'Current level vs age or year-group expectations'], ['progress', 'Rate of progress', 'Improvement since the last review or report'], ['attitude', 'Attitude to learning', 'Engagement, enthusiasm and curiosity'], ['homework', 'Homework', 'Completion rate, quality and submission timing'],
  ['behaviour', 'Classroom behaviour', 'Conduct, focus and respect in lessons'], ['participation', 'Participation', 'Asking questions, contributing answers, volunteering'], ['independent', 'Independent work', 'Working without teacher prompting'], ['organisation', 'Organisation', 'Arrives prepared, manages materials and deadlines']];
export const SUPPORT = ['Yes, fully', 'Mostly yes', 'Partially', 'Not adequately', 'No, action needed'];
export const PREP_STARTERS = ['What is my child\'s strongest area, and what is the one thing that would help most?', 'How does my child compare with the rest of the class, and how are they progressing?', 'Is there anything about their behaviour, friendships or wellbeing I should know?', 'Is homework the right amount and level of challenge?', 'What can we do at home to support this term\'s targets?'];
export function newMeeting(child) {
  return { id: uid('mt'), date: iso(today()), type: 'Parents evening', teacher: '', role: '', subject: '', school: '', attended: '', yearGroup: '', number: '', nextDate: '', follow: '',
    prep: [], ratings: {}, narrative: { comment: '', strengths: '', work: '' }, concerns: { teacher: '', parent: '', response: '' }, targets: [{}, {}, {}], actions: { parent: '', teacher: '', child: '' },
    quote: { text: '', who: 'The teacher' }, reflection: { impression: '', quality: 0, support: '' }, advocacy: { satisfied: '', concerned: '', feed: '' }, flag: { on: false, reason: '', resolved: false }, private: '', fed: false };
}
export const meetingAvg = m => { const v = Object.values(m.ratings || {}).map(r => r.score).filter(Boolean); return v.length ? r1(avg(v)) : null; };

/* ---------- semester goal sheet ---------- */
export const GRADE_LETTERS = ['A*', 'A', 'B', 'C', 'D', 'E', 'F'];
export const gradeNum = g => ({ 'A*': 9, A: 8, B: 7, C: 6, D: 5, E: 4, F: 3 }[g] || null);
export const EFFORT = ['1: Very low', '2: Low', '3: Adequate', '4: High', '5: Excellent'];
export const SKILL_AREAS = ['Writing & Communication', 'Reading & Comprehension', 'Mathematical Thinking', 'Study Skills & Organisation', 'Critical Thinking', 'Verbal Participation', 'Self-Management', 'Revision & Recall'];
export const REVIEW_STATUS = [{ value: 'none', label: 'Not reviewed', color: 'grey' }, { value: 'on', label: 'On track', color: 'green' }, { value: 'attention', label: 'Needs attention', color: 'amber' }, { value: 'off', label: 'Off track', color: 'red' }];
export const FINAL_STATUS = [{ value: 'none', label: 'Not started', color: 'grey' }, { value: 'achieved', label: 'Achieved', color: 'green' }, { value: 'progress', label: 'In progress', color: 'amber' }, { value: 'missed', label: 'Not achieved', color: 'red' }];
export function newSemester(a, f) {
  return { id: uid('sem'), name: f.name, school: f.school || '', yearGroup: f.yearGroup || '', start: f.start, end: f.end, mid: f.mid, word: '',
    subjects: a.subjects.map(s => ({ id: uid('ss'), name: s.name, teacher: s.teacher || '', current: '', target: '', priority: 'medium', effort: 3, success: '', plan: '', parent: '', midStatus: 'none', midWorks: '', midChange: '', actual: '', final: 'none', finalEffort: 3, why: '' })),
    goals: [0, 1, 2].map(() => ({ text: '', area: '', why: '', success: '', steps: '', parent: '', midStatus: 'none', midNotes: '', midAdjust: '', final: 'none', evidence: '', carry: '' })),
    midRef: { date: '', strong: '', urgent: '', parentChange: '', childChange: '' }, endRef: { date: '', proud: '', attention: '', progress: '', differently: '', carry: '', commit: '' } };
}
export function semesterProgress(sem) {
  const diff = sem.subjects.filter(s => gradeNum(s.target) && gradeNum(s.actual)).map(s => gradeNum(s.actual) - gradeNum(s.target));
  const set = sem.subjects.filter(s => s.target).length, planned = sem.subjects.filter(s => s.plan).length, met = diff.filter(x => x >= 0).length;
  return { set, planned, met, graded: diff.length, avgDiff: diff.length ? r1(avg(diff)) : null, goalsSet: sem.goals.filter(g => g.text).length };
}

/* ---------- school projects ---------- */
export const PROJECT_PHASES = [{ id: 'research', name: 'Research', ic: 'search', text: 'Understand the brief and gather reliable sources.' }, { id: 'planning', name: 'Planning', ic: 'layers', text: 'Structure the project and work backwards from the deadline.' }, { id: 'execution', name: 'Execution', ic: 'edit', text: 'Create every section and the first full draft.' }, { id: 'review', name: 'Review', ic: 'checkCircle', text: 'Check against the marking criteria, proofread, submit early.' }];
export const PROJECT_TYPES = ['Essay', 'Presentation', 'Poster', 'Model / build', 'Experiment / lab', 'Research report', 'Creative piece', 'Other'];
export const PROJ_STATUS = [{ value: 'notstarted', label: 'Not started', color: 'grey' }, { value: 'progress', label: 'In progress', color: 'amber' }, { value: 'done', label: 'Complete', color: 'green' }, { value: 'blocked', label: 'Blocked', color: 'red' }];
export const MAT_CATS = ['Stationery', 'Printouts', 'Technology', 'Art Supplies', 'Digital Resources', 'Books', 'Other'];
export const PROJECT_REFLECTION = [['one', 'The project in one sentence', 'Describe the completed project in a single honest sentence.'], ['proud', 'What I am most proud of', 'Not the grade: the effort, the breakthrough, the section that came out better than expected.'], ['harder', 'What was harder than expected', 'Where did I get stuck? What took longer than planned?'], ['best', 'The phase that went best, and why', 'Which of the four phases worked most smoothly?'], ['worst', 'The phase that needs improvement next time', 'Planning ahead, staying on schedule, or quality of execution?'], ['how', 'What I learned about how I work best', 'Morning or evening? Alone or with help? Short bursts or long sessions?'], ['advice', 'What I would tell myself at the start', 'One piece of honest advice for the next project.'], ['parent', 'From the parent: what I observed', 'The character shown through the process: effort, resilience, organisation, creativity.', true]];
export function newProject(f, tasks, materials) {
  const p = { id: uid('pj'), title: f.title, subject: f.subject, type: f.type, teacher: f.teacher || '', assigned: f.assigned, due: f.due, year: '', mode: f.mode || 'Solo', marks: '', grade: '', created: iso(today()),
    vision: { about: '', great: '', hard: '' }, phases: {}, materials: materials.map(m => ({ id: uid('m'), name: m.name, cat: m.cat, phase: m.phase, cost: '', got: false, where: '' })), team: { members: [], meetings: [] }, reflection: {} };
  const span = Math.max(4, diffDays(parse(f.due), parse(f.assigned))), q = span / 4;
  PROJECT_PHASES.forEach((ph, i) => {
    p.phases[ph.id] = { start: iso(addDays(parse(f.assigned), Math.round(q * i))), end: iso(addDays(parse(f.assigned), Math.round(q * (i + 1)) - 1)), goal: '',
      tasks: (tasks[ph.id] || []).map((text, k) => ({ id: uid('pt'), text, who: '', start: iso(addDays(parse(f.assigned), Math.round(q * i + (q * k) / (tasks[ph.id].length || 1)))), due: iso(addDays(parse(f.assigned), Math.min(span - 1, Math.round(q * i + (q * (k + 1)) / (tasks[ph.id].length || 1) - 1)))), priority: 'medium', status: 'notstarted', est: '1 hour', notes: '' })) };
  });
  return p;
}
export const projectTasks = p => PROJECT_PHASES.flatMap(ph => p.phases[ph.id].tasks.map(t => ({ ...t, phase: ph.id })));
export function projectStats(p) {
  const ts = projectTasks(p), done = ts.filter(t => t.status === 'done').length, blocked = ts.filter(t => t.status === 'blocked').length;
  const overdue = ts.filter(t => t.status !== 'done' && t.due && parse(t.due) < today()).length;
  return { total: ts.length, done, blocked, overdue, pct: ts.length ? Math.round(done / ts.length * 100) : 0, days: diffDays(parse(p.due), today()) };
}
