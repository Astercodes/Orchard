// Realistic demo family, generated relative to today so every feature has live-looking data.
import { store } from '../lib/store.js';
import { uid } from '../lib/dom.js';
import { today, iso, addDays, curMonthKey, shiftMonth, daysInMonth, quarterOf, quarterKey, quarterStart, parse, mondayOf } from '../lib/dates.js';
import { AREAS, GOAL_BANK } from './areas.js';
import { HABIT_LIBRARY } from './habits.js';
import { seedAcademic } from './sample-academic.js';
import { seedLearning, seedJournals } from './sample-learning.js';
import { seedCognitive } from './sample-cognitive.js';
import { seedRoutine } from './sample-routine.js';
import { seedHealth } from './sample-health.js';
import { seedNutrition } from './sample-nutrition.js';
import { seedSocial } from './sample-social.js';
import { seedCharacter } from './sample-character.js';
import { seedFinance } from './sample-finance.js';
import { seedTalents } from './sample-talents.js';
import { seedSpiritual } from './sample-spiritual.js';
import { seedMemory } from './sample-memory.js';
import { seedReview } from './sample-review.js';
import { FAMILY, personalise, deepen } from './sample-family.js';
import { seedLife } from './sample-life.js';
import { seedDocs } from './sample-docs.js';
import { defaultFocus, FOCUS_TASKS, DAY_LISTS } from './prompts.js';

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];

export const SAMPLE_V = 15;
// Browsers that saved an older demo (one child, no version stamp) get the current four-child family automatically.
export function refreshStaleSample() {
  const st = store.state, fam = new Set(FAMILY.map(f => f.first)), old = st.children.length > 0 && st.children.every(c => c.parent === 'Ada Okafor' && fam.has(c.name.split(' ')[0]));
  if (st.children.length && (st.sampleV ? st.sampleV < SAMPLE_V : old)) { store.reset(); seedSample(); return true; }
  return false;
}

export function seedSample() {
  FAMILY.forEach(p => seedOne(p));
  const mara = store.state.children.find(c => c.name.startsWith('Mara'));
  store.commit(s => { s.activeChildId = mara.id; s.sampleV = SAMPLE_V; });
}

function seedOne(prof) {
  seed = prof.seed;
  const t = today(), y = t.getFullYear();
  const dob = prof.dob ? new Date(t.getFullYear() - prof.dob[0], t.getMonth() - prof.dob[1], t.getDate() - prof.dob[2]) : new Date(t.getFullYear() - 9, t.getMonth() - 3, 14);
  const child = store.addChild({ name: prof.first + ' ' + prof.last, dob: iso(dob), parent: 'Ada Okafor', photo: prof.photo });
  const d = store.data(child.id);

  // ---- Monthly: five closed months + current
  const mk0 = curMonthKey();
  const goalsFor = (area, n, i) => GOAL_BANK[area].slice(i % 3, (i % 3) + n);
  for (let k = -4; k <= 0; k++) {
    const mk = shiftMonth(mk0, k), goals = [];
    AREAS.forEach((ar, ai) => { if (k < 0 && rnd() < .12) return; goalsFor(ar.id, ai % 3 === 0 ? 2 : 1, ai + (k < -1 ? 0 : 1)).forEach((text, gi) => {
      const bias = ar.id === 'academics' || ar.id === 'physical' ? .78 : ar.id === 'creativity' || ar.id === 'wellbeing' ? .42 : .6, r = rnd();
      goals.push({ id: uid('g'), area: ar.id, text, priority: gi === 0 && ai % 3 === 0 ? 'high' : ai % 2 ? 'medium' : 'low', success: 'Done every week without reminders, and Mara can tell me why it matters.', parentHelps: 'I will check in with her for 10 minutes every Sunday evening.',
        mid: k < 0 ? (r < .6 ? 'on' : r < .85 ? 'attention' : 'off') : (rnd() < .5 ? pick(['on', 'on', 'attention', 'off']) : 'none'),
        status: k < 0 ? (r < bias ? 'complete' : r < bias + .17 ? 'progress' : rnd() < .5 ? 'missed' : 'notstarted') : 'notstarted', notes: k < 0 && rnd() < .3 ? 'She surprised me with how much she wanted to keep going.' : '' }); }); });
    d.monthly[mk] = { focusWord: k === 0 ? 'Consistency' : pick(['Focus', 'Kindness', 'Curiosity', 'Grit']), goals, reflection: k < 0 ? { win: 'She finished her first chapter book without being asked.', challenge: 'Evenings were rushed when football practice ran late.', carry: 'Reading before bed, mental maths.', different: 'Protect the Sunday check-in.' } : {} };
  }

  // ---- Annual
  const vq = { become: 'A curious, steady child who finishes what she starts and is kind when no one is watching.', important: 'That she knows she is capable of hard things.', need: 'My phone away at homework time, and 15 unhurried minutes with her every evening.', hope: 'That she walks into secondary school excited rather than anxious.', concern: 'Her confidence drops fast when she gets something wrong in front of others.', goodYear: 'She reads for pleasure, has two close friends, and says "I can do this" more than "I can\'t".', word: 'Courage' };
  const quarter = Math.floor(t.getMonth() / 3) + 1;
  const ann = d.annual[y] = { profile: { stage: 'Preparing for the move to secondary school', strength: 'Persistence once she has started', challenge: 'Confidence in front of peers', describe: 'Thoughtful' }, vision: vq, areas: {}, wishes: { items: [{ text: 'Learn to swim a full length', area: 'physical', onPlan: 'yes', note: 'Booked lessons for Q1' }, { text: 'Write my own story book', area: 'creativity', onPlan: 'yes', note: '' }, { text: 'Make a new friend at the new school', area: 'social', onPlan: 'no', note: 'Add to Social goal' }, { text: 'Have a sleepover', area: 'social', onPlan: 'no', note: '' }], dream: 'To be on stage in the school play.', word: 'Brave' }, qreviews: { 1: { q0: 'Swimming started well; reading still inconsistent.', q1: 'Yes, but reduce reading to 15 minutes.', q2: 'Fixed Sunday check-in.' } }, review: {} };
  const annualGoals = { academics: ['Maintain a B+ average in Maths and read one chapter book per month', 'Reads independently for 20 minutes each evening', 'I will sit beside her for 15 minutes of reading every evening'], emotional: ['Use a feelings journal four days a week to name and manage worry', 'Names a difficult feeling out loud and picks a coping step', 'I will model naming my own feelings at dinner'], physical: ['Swim a full 25m length and attend football every week', 'Swims 25m without stopping and has not missed more than 3 sessions', 'I will take her to swimming every Saturday'], social: ['Invite one friend over each month and start one new conversation each week', 'Has two close friends she sees outside school', 'I will arrange the playdates and step back'], creativity: ['Write and illustrate a 10-page story', 'A bound story she reads aloud to the family', 'I will protect Sunday afternoons for it'], wellbeing: ['In bed by 8:45pm on 6 school nights out of 7', 'Wakes rested without being called more than once', 'I will start the wind-down at 8:00pm every night'] };
  AREAS.forEach(ar => { ann.areas[ar.id] = { why: '', goals: [] }; const g = annualGoals[ar.id]; if (!g) return; ann.areas[ar.id].why = 'This is where I see the biggest gap and the biggest opportunity this year.';
    ann.areas[ar.id].goals.push({ id: uid('ag'), text: g[0], success: g[1], parent: g[2], q: [0, 1, 2, 3].map(qi => ({ text: ['Routine in place', 'Visible progress', 'Hold through summer', 'Complete and reflect'][qi], status: qi + 1 < quarter ? pick(['done', 'done', 'partial']) : 'pending' })) }); });

  // ---- Sprint
  const qk = quarterKey(y, quarterOf(t)), qs = quarterStart(y, quarterOf(t)), wk = Math.min(13, Math.floor((t - qs) / 86400000 / 7) + 1);
  const mkSprint = (area, goal, success, commit, why) => ({ area, why, goal, success, commitment: commit, weeks: Array.from({ length: 13 }, (_, i) => ({ focus: i < 4 ? 'Build the routine' : i < 8 ? 'Increase difficulty gradually' : 'Consolidate and test', a1: i < wk ? 'Two practice sessions of 20 minutes' : '', a2: i < wk ? 'Review progress together on Sunday' : '', a3: '', progress: i + 1 < wk ? pick(['done', 'done', 'done', 'partial', 'missed']) : 'pending', notes: i + 1 < wk && rnd() < .4 ? 'Better when we started straight after dinner.' : '' })) });
  const ck = (n, f, st) => ({ done: wk > n, status: st, ans: wk > n ? { working: 'The fixed evening slot.', obstacle: 'Football nights.', change: 'Move practice to mornings on match days.' } : {} });
  d.sprints[qk] = { theme: 'The quarter Mara found her reading voice', start: iso(qs), end: iso(addDays(qs, 90)), sprints: [
    mkSprint('academics', 'Read independently for 20 minutes every school evening and finish two chapter books', 'She reads without being asked and can retell what she read.', 'I will sit beside her for 20 minutes every Tuesday and Thursday.', 'Reading underpins everything she will face at secondary school.'),
    mkSprint('emotional', 'Use the calm-down routine on 4 out of 5 hard moments', 'She names the feeling and picks a strategy before the meltdown peaks.', 'I will practise the routine with her every Sunday.', 'Anxiety spikes on school transitions.')],
    checkins: { 4: ck(4, 0, { 0: 'on', 1: 'focus' }), 8: ck(8, 0, { 0: 'on', 1: 'on' }), 13: { status: {}, ans: {} } }, review: {} };
  // make sure earlier phases are fully logged so check-ins make sense
  d.sprints[qk].sprints.forEach(s => s.weeks.forEach((w, i) => { if (i + 1 < wk && w.progress === 'pending') w.progress = 'done'; }));

  // ---- Habits
  const pickHabits = [['academics', 0], ['academics', 1], ['physical', 0], ['wellbeing', 0], ['nutrition', 0], ['character', 4], ['emotional', 1], ['creativity', 1]];
  const mkHabits = (mk, full) => { const sel = pickHabits.map(([a, i]) => ({ id: `lib:${a}:${i}`, area: a, name: HABIT_LIBRARY[a][i] })), ticks = {}, n = mk === mk0 ? t.getDate() : daysInMonth(mk);
    sel.forEach((s, si) => { const p = [.85, .7, .75, .55, .6, .5, .65, .4][si]; ticks[s.id] = []; for (let dd = 1; dd <= n; dd++) if (rnd() < p) ticks[s.id].push(dd); });
    d.habits[mk] = { word: full ? 'Brave' : 'Steady', selected: sel, ticks, setupDone: true, review: full ? {} : { win: 'I read every night for two weeks in a row!', hardest: 'Going to bed on time.', noticed: 'I do better when I tick straight after dinner.', feel: 'More focused at school.', carry: 'Reading for 20 minutes.', different: 'Put my book by my bed.', letter: 'Dear me, you did great. Keep going.' } }; };
  mkHabits(shiftMonth(mk0, -1), false); mkHabits(mk0, true);

  // ---- Milestone
  const date = addDays(t, 15 * 7 + 3), mon = mondayOf(date);
  const m = { id: uid('ms'), name: 'Secondary School Entrance Exam', date: iso(date), type: 'Exam', readiness: 'Some preparation done', vision: 'Mara walks in calm, finishes both papers, and feels proud of how she prepared, whatever the result.', created: iso(addDays(t, -11 * 7)), weeks: [], day: {}, celebration: {}, reflection: {} };
  const curN = 26 - Math.ceil((date - t) / 86400000 / 7) + 1;
  for (let i = 1; i <= 26; i++) { const f = defaultFocus('Exam', i), past = i < curN; m.weeks.push({ focus: f, t1: past || i < curN + 2 ? FOCUS_TASKS[f][0] : '', t2: past ? FOCUS_TASKS[f][1] : '', t3: past && rnd() < .5 ? FOCUS_TASKS[f][2] : '', status: past ? pick(['done', 'done', 'done', 'progress', 'missed']) : 'notstarted', notes: past && rnd() < .3 ? 'She was tired mid-week, so we moved practice to Saturday.' : '',
    scores: past && i >= curN - 11 ? { prep: pick([3, 4, 4, 5]), mind: pick([2, 3, 3, 4]), phys: pick([3, 4, 4]), skills: Math.min(5, 2 + Math.floor((i - (curN - 11)) / 3)) } : {} }); }
  d.milestones.push(m);
  seedAcademic(d, rnd);
  seedLearning(d, rnd);
  seedJournals(d);
  seedCognitive(d);
  seedRoutine(d);
  seedHealth(d, child);
  seedNutrition(d, child);
  seedSocial(d);
  seedCharacter(d);
  seedFinance(d);
  seedMemory(d);
  seedTalents(d);
  seedSpiritual(d);
  seedReview(d);
  const p2 = { ...prof, dobISO: iso(dob) }; store.state.data[child.id] = seedLife(deepen(personalise(d, p2), p2, rnd), p2, rnd); seedDocs(store.state.data[child.id], p2, rnd);
  store.save();
}
