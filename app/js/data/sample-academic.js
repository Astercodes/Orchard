// Demo data for the Academic Command Center, relative to today.
import { uid } from '../lib/dom.js';
import { today, iso, addDays, mondayOf } from '../lib/dates.js';
import { acad, newExam, generateSchedule, newMeeting, newSemester, newProject, termOf, curTerm } from '../modules/academic/model.js';
import { PROJECT_TASKS, PROJECT_MATERIALS } from '../modules/academic/bank.js';

// score sequences per subject: oldest to newest, this term
const SEQ = {
  'English Language': [84, 88, 86, 90, 87, 89, 88], Mathematics: [91, 94, 92, 96, 93, 95, 97], Science: [82, 80, 78, 79, 74, 71, 66], History: [83, 85, 82, 84, 86, 85, 87],
  Geography: [72, 68, 66, 62, 60, 58, 54], Spanish: [88, 90, 89, 92, 91, 93, 92], French: [74, 58, 77, 61, 72, 64, 70], 'Art & Design': [94, 96, 93, 95, 97, 95, 96], Music: [85, 87, 86, 88, 87, 89, 90], 'Physical Education': [88, 90, 89, 91, 90, 92, 91],
};
const PREV = { 'English Language': 84, Mathematics: 91, Science: 79, History: 82, Geography: 66, Spanish: 87, French: 70, 'Art & Design': 93, Music: 85, 'Physical Education': 88 };
const TASKS = ['Fractions test', 'Chapter quiz', 'Reading response', 'Lab write-up', 'Source analysis', 'Vocabulary quiz', 'Unit test'];

export function seedAcademic(d, rnd) {
  const a = acad(d), t = today(), ct = curTerm();
  a.subjects.forEach(s => {
    s.teacher = { 'English Language': 'Mrs Thompson', Mathematics: 'Mr Okafor', Science: 'Ms Patel', History: 'Mr Davidson', Geography: 'Mrs Chen', Spanish: 'Sra López', French: 'Mme Dubois', 'Art & Design': 'Ms Nkosi', Music: 'Mr Bello', 'Physical Education': 'Coach Adeyemi' }[s.name] || '';
    // previous term baseline
    const pt = addDays(t, -150); a.entries.push({ id: uid('e'), subject: s.id, type: 'final', title: 'Summer exam', date: iso(pt), marks: PREV[s.name], max: 100, unverified: false });
    const seq = SEQ[s.name]; seq.forEach((v, i) => {
      const dt = addDays(t, -(seq.length - i) * 8 + 2), type = i === 3 ? 'mid' : i % 3 === 2 ? 'test' : 'assign';
      a.entries.push({ id: uid('e'), subject: s.id, type, title: type === 'mid' ? 'Mid-term exam' : TASKS[(i + s.name.length) % TASKS.length], date: iso(dt), marks: v, max: 100, unverified: false });
    });
  });
  const sci = a.subjects.find(s => s.name === 'Science'), geo = a.subjects.find(s => s.name === 'Geography');
  a.comments.push({ id: uid('c'), subject: sci.id, date: iso(addDays(t, -20)), text: 'Understands the ideas but is not showing working in practical write-ups.' }, { id: uid('c'), subject: geo.id, date: iso(addDays(t, -12)), text: 'Needs to revise case studies; map skills are secure.' });
  geo.action = 'Review the last three case studies together on Sundays and book a meeting with Mrs Chen.';

  // homework: this week and last
  const wk = iso(mondayOf(t)), pw = iso(addDays(mondayOf(t), -7)), ws = (k, goal, items) => { a.homework.weeks[k] = { goal, items: items.map(([subject, task, dueOff, est, priority, days, status]) => ({ id: uid('hw'), subject, task, due: iso(addDays(parse0(k), dueOff)), est, priority, days: Object.fromEntries(days.map(x => [x, true])), status, notes: '' })) }; };
  ws(pw, 'Finish every task before Friday', [['Maths', 'Page 34 to 38, questions 1 to 10', 2, 30, 'today', ['mon', 'tue'], 'done'], ['English', 'Reading response chapter 4, 200 words', 3, 45, 'today', ['tue', 'wed'], 'done'], ['Science', 'Lab write-up: method and results', 4, 60, 'must', ['thu', 'fri'], 'done'], ['Geography', 'Label the river map', 4, 20, 'wait', [], 'notstarted']]);
  ws(wk, 'Start one task on Monday and tick it before Friday', [['Maths', 'Fractions worksheet B, all questions', 1, 30, 'must', ['mon'], 'started'], ['English', 'Persuasive paragraph: school uniforms, 150 words', 2, 45, 'today', ['tue', 'wed'], 'done'], ['Science', 'Revise cells chapter for Friday quiz', 4, 60, 'must', ['wed'], 'started'], ['History', 'Read pages 60 to 64 and make notes', 3, 30, 'wait', [], 'notstarted'], ['Spanish', 'Learn 15 new vocabulary words', 4, 20, 'today', ['mon', 'tue', 'wed'], 'done'], ['Geography', 'Case study: Nile flooding', 3, 45, 'wait', [], 'notstarted'], ['Art/Design', 'Finish colour wheel (optional extension)', 5, 30, 'optional', [], 'notstarted']]);
  a.homework.long.push({ id: uid('lt'), subject: 'History', title: 'Roman Empire research essay', set: iso(addDays(t, -14)), due: iso(addDays(t, 12)), priority: 'today', progress: 'progress', next: 'Write the introduction paragraph, 300 words, by Wednesday evening', notes: '' },
    { id: uid('lt'), subject: 'Science', title: 'Plant growth experiment report', set: iso(addDays(t, -5)), due: iso(addDays(t, 24)), priority: 'wait', progress: 'notstarted', next: 'Set up the seeds and take the day-one photo', notes: '' });
  a.homework.rulesOwn = ['Snack first, then start straight away.', 'Timer on for 25 minutes, then a 5 minute break.', '', ''];

  // exam
  const ex = newExam({ name: 'Spring mock exams', type: 'Mock exam', date: iso(addDays(t, 37)), hours: 60, subjects: ['Maths', 'English', 'Science', 'Geography', 'History'] });
  [[25, 4, 'Algebra and equations'], [20, 3, 'Essay writing'], [20, 4, 'Chemistry reactions'], [20, 4, 'Case studies'], [15, 3, 'Source analysis']].forEach(([w, df, wk2], i) => Object.assign(ex.subjects[i], { weight: w, difficulty: df, weakest: wk2 }));
  ex.topics.forEach(tp => { tp.before = [2, 3, 4, 3, 2, 4, 3, 5, 3][tp.topic.length % 9] || 3; });
  ex.days = generateSchedule(ex);
  ex.papers.push({ id: uid('pp'), subject: 'Maths', paper: '2025 Paper 1', done: iso(addDays(t, -9)), score: 62, mins: 62, cond: 'Full timed conditions', improve: 'Ran out of time on algebra' }, { id: uid('pp'), subject: 'Maths', paper: '2025 Paper 2', done: iso(addDays(t, -2)), score: 71, mins: 58, cond: 'Full timed conditions', improve: 'Show working on every line' });
  a.exams.push(ex);

  // meetings
  const m1 = newMeeting(); Object.assign(m1, { date: iso(addDays(t, -40)), teacher: 'Mrs Chen', role: 'Geography teacher', subject: 'Geography', type: 'Parents evening', school: 'Riverside Primary', attended: 'Ada and Mara', follow: 'Email', fed: false });
  ['Does Mara contribute in class?', 'Is the homework level right?'].forEach(q => m1.prep.push({ id: uid('q'), text: q, answer: 'Quiet but accurate when asked. Homework level is fine.' }));
  [4, 3, 3, 3, 5, 2, 3, 4].forEach((v, i) => { m1.ratings[['attain', 'progress', 'attitude', 'homework', 'behaviour', 'participation', 'independent', 'organisation'][i]] = { score: v, comment: '' }; });
  Object.assign(m1.narrative, { comment: 'Mara is capable but her case-study answers lack detail. Map skills are strong.', strengths: 'Map skills, neat presentation', work: 'Extended written answers' });
  m1.targets[0] = { text: 'Write one full case-study answer a week, reviewed every Friday', by: 'Together', review: iso(addDays(t, 14)), measure: 'Marks on the weekly answer' };
  m1.actions = { parent: 'Practise one case study each Sunday.', teacher: 'Give feedback on each written answer.', child: 'Bring the marked answer home.' };
  m1.reflection = { impression: 'Mrs Chen was open and specific.', quality: 4, support: 'Mostly yes' }; m1.flag = { on: true, reason: 'Geography has fallen for three assessments. Follow up in two weeks.', resolved: false };
  const m2 = newMeeting(); Object.assign(m2, { date: iso(addDays(t, -95)), teacher: 'Mr Okafor', role: 'Maths teacher', subject: 'Mathematics', type: 'Review meeting', school: 'Riverside Primary' });
  m2.narrative.comment = 'Excellent term. Ready for extension work.'; m2.reflection = { impression: 'Short and positive.', quality: 5, support: 'Yes, fully' }; [5, 4, 5, 4, 5, 4, 5, 4].forEach((v, i) => { m2.ratings[['attain', 'progress', 'attitude', 'homework', 'behaviour', 'participation', 'independent', 'organisation'][i]] = { score: v, comment: '' }; });
  a.meetings.push(m1, m2);

  // semester
  a.semesters = a.semesters || [];
  const sem = newSemester(a, { name: `Autumn ${t.getFullYear()}`, school: 'Riverside Primary', yearGroup: 'Year 5', start: iso(addDays(t, -108)), mid: iso(addDays(t, -48)), end: iso(addDays(t, 6)) });
  const tg = { 'English Language': ['B', 'A'], Mathematics: ['A', 'A*'], Science: ['C', 'B'], History: ['B', 'B'], Geography: ['C', 'B'], Spanish: ['A', 'A'], French: ['C', 'C'], 'Art & Design': ['A', 'A*'], Music: ['A', 'A'], 'Physical Education': ['A', 'A'] };
  sem.subjects.forEach(s => { const [c, g] = tg[s.name] || ['B', 'B']; s.current = c; s.target = g; s.priority = ['Science', 'Geography'].includes(s.name) ? 'high' : 'medium'; s.plan = s.name === 'Science' ? 'Revise the unit summary for 20 minutes every Tuesday and Thursday.' : ''; s.success = s.plan ? 'Quiz scores at 75% or above for three weeks in a row.' : ''; s.midStatus = s.name === 'Geography' ? 'off' : s.name === 'Science' ? 'attention' : 'on'; });
  sem.goals[0] = Object.assign(sem.goals[0], { text: 'Read one non-fiction book in a curriculum subject each half term', area: 'Reading & Comprehension', why: 'Builds vocabulary for History and Science', success: 'Two books finished with a one-paragraph summary each', steps: 'Read 20 minutes before bed', parent: 'Visit the library fortnightly', midStatus: 'on' });
  a.semesters.push(sem);

  // project
  const pj = newProject({ title: 'Roman Empire poster', subject: 'History', type: 'Poster', teacher: 'Mr Davidson', assigned: iso(addDays(t, -10)), due: iso(addDays(t, 18)), mode: 'Solo' }, PROJECT_TASKS, PROJECT_MATERIALS);
  pj.vision = { about: 'A poster showing how the Roman Empire was run and why it fell.', great: 'Clear sections, three sources cited, a labelled map and a timeline.', hard: 'Fitting everything on one poster. I will sketch the layout first.' };
  pj.phases.research.tasks.forEach((tk, i) => { tk.status = i < 7 ? 'done' : i < 9 ? 'progress' : 'notstarted'; }); pj.phases.planning.tasks.slice(0, 3).forEach(tk => { tk.status = 'done'; });
  pj.materials.slice(0, 4).forEach(m => { m.got = true; });
  a.projects = a.projects || []; a.projects.push(pj);
}
const parse0 = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
