// Guided setup: what to start with, chosen by the child's age. Ticks fill in by themselves as records appear.
import { h, icon, pageHead, callout } from '../lib/dom.js';
import { ageOn } from '../lib/dates.js';
import { MODULES, findFeature } from './registry.js';
import { MOD } from './cognitive/model.js';

export const STAGES = [
  { max: 4, name: 'Early years', ages: '0 to 4', blurb: 'The first years are about health, routines and memories. Keep it light: a few minutes a week is plenty.', steps: [
    ['goal-planning', 'monthly', 'Set one gentle goal this month', 'One or two goals per life area is enough at this age.'],
    ['health', 'master', 'Record the medical basics', 'Birth details, blood group and conditions, in one place.'],
    ['health', 'vacc', 'Check the vaccination schedule', 'Tick what has been given and see what is due next.'],
    ['nutrition', 'growth', 'Log height and weight', 'Start the growth chart now; the trend matters more than any one number.'],
    ['nutrition', 'food', 'Keep a food introduction log', 'Note new foods and reactions as you go.'],
    ['routine', 'routine', 'Build a simple daily routine', 'Predictable mornings and bedtimes calm everyone.'],
    ['lifestages', 'early', 'Track developmental milestones', 'Walking, talking, potty training and the 2-year check.'],
    ['lifestages', 'infocard', 'Make the child info card', 'A one-page card for a sitter, nursery or school.'],
    ['memory', 'milestones', 'Write a first milestone letter', 'Short and honest. They will treasure it.'],
    ['memory', 'favourites', 'Capture favourite things', 'Foods, songs and phrases change fast; write them down.']] },
  { max: 7, name: 'Early school years', ages: '5 to 7', blurb: 'Habits and curiosity take root. Start with routines, reading and kindness.', steps: [
    ['goal-planning', 'monthly', 'Set this month\'s goals', 'Pick the one or two areas that matter most right now.'],
    ['routine', 'routine', 'Build the daily routine', 'Morning, after school and bedtime, drawn together with your child.'],
    ['routine', 'sticker', 'Start a reward and sticker chart', 'Visible progress is powerful at this age.'],
    ['routine', 'chores', 'Choose age-appropriate chores', 'Small jobs build responsibility and confidence.'],
    ['learning', 'reading', 'Begin the reading tracker', 'Log books and watch reading level grow.'],
    ['cognitive', 'curiosity', 'Open the curiosity journal', 'Capture the questions they ask.'],
    ['character', 'kindness', 'Log acts of kindness', 'Notice and name the good things they do.'],
    ['finance', 'allowance', 'Start a small weekly allowance', 'Save, give and spend: the first money lesson.'],
    ['health', 'vacc', 'Check vaccinations are up to date', 'School entry often needs the record.']] },
  { max: 11, name: 'Primary years', ages: '8 to 11', blurb: 'Children start owning their own planning. Give them the habit tracker and homework planner.', steps: [
    ['goal-planning', 'monthly', 'Set this month\'s goals together', 'Let your child choose at least one.'],
    ['goal-planning', 'habits', 'Set up the habit tracker', 'The one tool your child owns.'],
    ['academic', 'grades', 'Record the latest grades', 'Subjects, scores and a trend line.'],
    ['academic', 'homework', 'Start the homework planner', 'Weekly tasks, priorities and day ticks.'],
    ['learning', 'reading', 'Keep the reading tracker', 'Books, genres and enjoyment.'],
    ['talents', 'activities', 'Log clubs and activities', 'What they love and what they stop tells you a lot.'],
    ['social', 'circle', 'Map the friendship circle', 'A calm way to talk about friends.'],
    ['character', 'virtue', 'Choose a virtue for the week', 'One focus, a short Sunday reflection.'],
    ['finance', 'savings', 'Set a savings goal', 'Something they actually want.'],
    ['health', 'contacts', 'Save the health contacts', 'GP, school nurse and emergency numbers.']] },
  { max: 14, name: 'Early teens', ages: '12 to 14', blurb: 'Independence grows and pressure rises. Focus on study systems, confidence and honest conversation.', steps: [
    ['lifestages', 'digital', 'Set a family online agreement', 'Devices, accounts and house rules, agreed together.'],
    ['lifestages', 'teen', 'Open the puberty and adolescence guide', 'Calm, honest guidance for both parent and child.'],
    ['goal-planning', 'annual', 'Write the annual vision', 'A word for the year and a goal per life area.'],
    ['goal-planning', 'sprint', 'Plan a 90-day sprint', 'Go deep on one to three areas.'],
    ['academic', 'grades', 'Track every subject', 'Thresholds and alerts catch a slide early.'],
    ['academic', 'exams', 'Build the exam prep calendar', 'A day-by-day plan from the exam date.'],
    ['academic', 'meetings', 'Prepare for the next parents evening', 'Questions, ratings and agreed actions.'],
    ['social', 'confidence', 'Check social confidence', 'A monthly gauge, taken together.'],
    ['social', 'peer', 'Open the peer pressure journal', 'A safe place to think things through.'],
    ['finance', 'wants', 'Try the wants versus needs worksheet', 'Real family budget, real decisions.'],
    ['talents', 'ladders', 'Chart a skill progression', 'Levels toward something they care about.'],
    ['review', 'monthly', 'Do the first monthly review', 'Ten minutes, side by side.']] },
  { max: 99, name: 'Mid to late teens', ages: '15 to 18', blurb: 'The runway to adulthood: exams, money, work and independence. The teen should lead; you coach.', steps: [
    ['lifestages', 'uni', 'Plan university applications', 'Deadlines, personal statement and offers.'],
    ['lifestages', 'driving', 'Plan learning to drive', 'Provisional licence, lessons and tests.'],
    ['lifestages', 'idvault', 'Record ID documents', 'Passport and ID expiry dates, with reminders.'],
    ['goal-planning', 'annual', 'Write the annual vision together', 'Teens set their own direction.'],
    ['goal-planning', 'milestone', 'Plan backwards to the big date', 'Exams, applications or a move.'],
    ['academic', 'exams', 'Build the exam prep calendar', 'Backwards from the exam date.'],
    ['academic', 'semester', 'Set semester target grades', 'Targets and an action per subject.'],
    ['finance', 'fund', 'Open the future fund planner', 'See what regular saving becomes.'],
    ['lifestages', 'pathways', 'Explore subjects and careers', 'Interests, strengths and real options.'],
    ['finance', 'invest', 'Start the investing concepts journal', 'Learn by explaining it back.'],
    ['social', 'leadership', 'Log leadership roles', 'Evidence for applications and confidence.'],
    ['character', 'service', 'Track community service', 'Hours and what was learned.'],
    ['talents', 'coaches', 'Record mentors and coaches', 'The people shaping their path.'],
    ['review', 'annual', 'Plan the annual review', 'A proper look back at the year.']] },
];
export const stageOf = child => { const a = ageOn(child.dob); const age = a == null ? 9 : a; return STAGES.find(s => age <= s.max); };

// A step is done when its feature already holds records; the parent can also tick it by hand.
export function stepDone(data, mid, fid) {
  const mk = Object.keys(MOD).find(k => MOD[k].base === mid);
  if (mk) { const j = ((data[mk] || {}).journals || {})[fid]; return !!j && Object.values(j.cols || {}).some(a => Array.isArray(a) && a.length); }
  const n = o => o && typeof o === 'object' ? Object.keys(o).length : 0;
  if (mid === 'goal-planning') return n({ monthly: data.monthly, annual: data.annual, sprint: data.sprints, habits: data.habits, milestone: data.milestones }[fid]) > 0 || (fid === 'milestone' && (data.milestones || []).length > 0);
  if (mid === 'academic') { const a = data.academic || {}; return fid === 'grades' ? (a.entries || []).length > 0 : fid === 'homework' ? n((a.homework || {}).weeks) > 0 : fid === 'exams' ? (a.exams || []).length > 0 : fid === 'meetings' ? (a.meetings || []).length > 0 : fid === 'projects' ? (a.projects || []).length > 0 : fid === 'semester' ? (a.semesters || []).length > 0 : false; }
  return false;
}
export function progress(store, child) {
  const st = stageOf(child), mine = (store.state.settings.setup || {})[child.id] || {}, d = store.data(child.id);
  const steps = st.steps.map(([m, f, t, why]) => ({ m, f, t, why, done: !!mine[m + '/' + f] || stepDone(d, m, f) }));
  return { stage: st, steps, done: steps.filter(s => s.done).length };
}

export function render({ child, store, go, rerender }) {
  const p = progress(store, child), stg = store.state.settings, mine = (stg.setup = stg.setup || {})[child.id] = (stg.setup || {})[child.id] || {}, pct = Math.round(100 * p.done / p.steps.length), first = child.name.split(' ')[0];
  const next = p.steps.find(s => !s.done);
  return h('div', null,
    pageHead({ eyebrow: `Getting started · ${p.stage.name}`, title: `Set up ${first}`, sub: `A short list chosen for age ${p.stage.ages}. ${p.stage.blurb}` }),
    h('div', { class: 'stack-lg' },
      h('section', { class: 'card pad stack' }, h('div', { class: 'row between' }, h('div', null, h('div', { class: 'strong' }, `${p.done} of ${p.steps.length} steps done`), h('div', { class: 'muted small' }, next ? `Next: ${next.t}` : 'Everything on the list has been started. Well done.')), next ? h('a', { class: 'btn gold', href: `#/${next.m}/${next.f}` }, 'Do the next step', icon('chevR', 15)) : null),
        h('div', { class: 'progress' }, h('i', { style: { width: pct + '%' } }))),
      h('div', { class: 'stack-sm' }, p.steps.map((s, i) => { const fe = findFeature(s.m, s.f), f = fe && fe.feature, auto = s.done && !mine[s.m + '/' + s.f];
        return h('div', { class: 'card pad row start-step' + (s.done ? ' done' : ''), style: { gap: '14px' } },
          h('button', { class: 'chk-btn' + (s.done ? ' on' : ''), title: auto ? 'Done: records exist' : s.done ? 'Untick' : 'Tick as done', onclick: () => { if (auto) return; mine[s.m + '/' + s.f] = !mine[s.m + '/' + s.f]; store.save(); rerender(); } }, s.done ? icon('check', 14) : null),
          h('div', { class: 'grow' }, h('div', { class: 'strong' }, `${i + 1}. ${s.t}`), h('div', { class: 'muted small' }, s.why), f ? h('div', { class: 'tiny muted' }, `${(MODULES.find(m => m.id === s.m) || {}).name} · ${f.name}`) : null),
          h('a', { class: 'btn sm', href: `#/${s.m}/${s.f}` }, s.done ? 'Open' : 'Start')); })),
      callout('gold', 'bulb', 'You can come back to this any time', 'The list changes automatically as your child grows into the next age stage. Everything else in the sidebar is always available.')));
}
