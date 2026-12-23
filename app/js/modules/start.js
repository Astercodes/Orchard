// Guided setup: what to start with, chosen by the child's age. Ticks fill in by themselves as records appear.
import { h, icon, pageHead, callout } from '../lib/dom.js';
import { ageOn } from '../lib/dates.js';
import { MODULES, findFeature } from './registry.js';
import { MOD } from './cognitive/model.js';
import { GUIDE, stageForAge } from './guide-data.js';
import { SCENES, demo } from './guide-art.js';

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
  { max: 18, name: 'Mid to late teens', ages: '15 to 18', blurb: 'The runway to adulthood: exams, money, work and independence. The teen should lead; you coach.', steps: [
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
  { max: 99, name: 'Young adults', ages: '19 to 25', blurb: 'Hand the system over: their records, their money, their plan. You move from coach to consultant.', steps: [
    ['lifestages', 'idvault', 'Hand over ID and document records', 'Passport, ID and where originals are kept.'],
    ['finance', 'fund', 'Plan the future fund', 'See what regular saving becomes.'],
    ['finance', 'invest', 'Start the investing journal', 'Learn terms by explaining them.'],
    ['finance', 'savings', 'Set a savings goal', 'Housing, travel or a first big purchase.'],
    ['lifestages', 'pathways', 'Review career direction', 'Interests, strengths and real options.'],
    ['lifestages', 'jobs', 'Record work history', 'Roles, pay and what was learned.'],
    ['health', 'contacts', 'Update provider and emergency contacts', 'GP, insurance and who to call.'],
    ['goal-planning', 'annual', 'Write their own annual vision', 'Their direction, their words.'],
    ['review', 'annual', 'Plan an annual review by invitation', 'A yearly conversation, if they want it.'],
    ['memory', 'legacy', 'Write the legacy letter', 'What you saw, hoped and will leave alone.']] },
];

// Spiritual Development steps, added to each stage. Faith-neutral wording except where a feature is about the Bible.
const SP_STEPS = {
  4: [['spiritual', 'family', 'Start one family ritual', 'A thank-you at meals or a bedtime blessing. Small and repeated.'], ['spiritual', 'wonder', 'Capture a moment of wonder', 'Write down what made them stop and stare.']],
  7: [['spiritual', 'questions', 'Catch a big question', 'Write down the next one they ask at bedtime, before you answer.'], ['spiritual', 'practice', 'Begin a two-minute daily practice', 'Prayer, thanks or quiet. One tap when it is done.'], ['spiritual', 'bible', 'Schedule a first verse to memorise', 'One short verse, learned and then reviewed over a month.']],
  11: [['spiritual', 'bible', 'Plan Bible reading and a memory verse', 'A reading plan and a passage to learn, scheduled for the term.'], ['spiritual', 'rites', 'Look at the milestones ahead', 'Typical rites and festivals for your tradition, with a preparation checklist.'], ['spiritual', 'community', 'Log gatherings and check the adults', 'Where the family goes, and the safeguarding habits.']],
  14: [['spiritual', 'questions', 'Open the question board together', 'Let them write their own creed, and expect it to change.'], ['spiritual', 'hard', 'Know where the hard-season pages are', 'Doubt, grief and forgiveness, ready before you need them.'], ['spiritual', 'mentors', 'Name a trusted adult beyond the family', 'One steady, caring adult is enough.']],
  18: [['spiritual', 'questions', 'Let them lead their own beliefs page', 'Their words, their pace. You listen.'], ['spiritual', 'mentors', 'Check who is guiding them', 'Mentors and the conversations that matter.']],
  99: [['spiritual', 'questions', 'Hand over the spiritual record', 'It is theirs now: keep it, change it or archive it.']],
};
STAGES.forEach(s => (SP_STEPS[s.max] || []).forEach(x => s.steps.push(x)));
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

function checklist({ child, store, go, rerender }) {
  const p = progress(store, child), stg = store.state.settings, mine = (stg.setup = stg.setup || {})[child.id] = (stg.setup || {})[child.id] || {}, pct = Math.round(100 * p.done / p.steps.length), first = child.name.split(' ')[0];
  const next = p.steps.find(s => !s.done);
  const gs = stageForAge(ageOn(child.dob) == null ? 9 : ageOn(child.dob));
  return h('div', null,
    h('div', { class: 'stack-lg' },
      h('a', { class: 'callout gold', href: `#/start/guide/${gs.id}`, style: { textDecoration: 'none', color: 'inherit' } }, icon('bulb', 18), h('div', null, h('b', null, `New to this stage? Read the ${gs.name.toLowerCase()} guide`), h('div', null, 'A worked case study, a short tutorial with animations, common pitfalls and conversation starters.')), h('div', { style: { alignSelf: 'center' } }, icon('chevR', 16))),
      h('section', { class: 'card pad stack' }, h('div', { class: 'row between' }, h('div', null, h('div', { class: 'strong' }, `${p.done} of ${p.steps.length} steps done`), h('div', { class: 'muted small' }, next ? `Next: ${next.t}` : 'Everything on the list has been started. Well done.')), next ? h('a', { class: 'btn gold', href: `#/${next.m}/${next.f}` }, 'Do the next step', icon('chevR', 15)) : null),
        h('div', { class: 'progress' }, h('i', { style: { width: pct + '%' } }))),
      h('div', { class: 'stack-sm' }, p.steps.map((s, i) => { const fe = findFeature(s.m, s.f), f = fe && fe.feature, auto = s.done && !mine[s.m + '/' + s.f];
        return h('div', { class: 'card pad row start-step' + (s.done ? ' done' : ''), style: { gap: '14px' } },
          h('button', { class: 'chk-btn' + (s.done ? ' on' : ''), title: auto ? 'Done: records exist' : s.done ? 'Untick' : 'Tick as done', onclick: () => { if (auto) return; mine[s.m + '/' + s.f] = !mine[s.m + '/' + s.f]; store.save(); rerender(); } }, s.done ? icon('check', 14) : null),
          h('div', { class: 'grow' }, h('div', { class: 'strong' }, `${i + 1}. ${s.t}`), h('div', { class: 'muted small' }, s.why), f ? h('div', { class: 'tiny muted' }, `${(MODULES.find(m => m.id === s.m) || {}).name} · ${f.name}`) : null),
          h('a', { class: 'btn sm', href: `#/${s.m}/${s.f}` }, s.done ? 'Open' : 'Start')); })),
      callout('gold', 'bulb', 'You can come back to this any time', 'The list changes automatically as your child grows into the next age stage. Everything else in the sidebar is always available.')));
}

const TABS = [['', 'Your checklist', 'flag'], ['tour', 'How ORCHARDS works', 'sparkles'], ['guide', 'Stage guides, 0 to 25', 'compass']];
// Reveal each block with a gentle rise as it scrolls into view.
function reveal(root) {
  const els = [...root.querySelectorAll('.g-rv')];
  if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
  setTimeout(() => { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 }); els.forEach(e => io.observe(e)); }, 60);
}
const link = (href, label) => h('a', { class: 'btn sm', href: '#/' + href }, label, icon('chevR', 14));

function tour() {
  const N = [['Set direction', 'target', 'One to three goals per life area, a yearly vision, a 90-day sprint when you want to go deep.', 'goal-planning/monthly'], ['Build habits', 'check', 'Tiny daily actions the child ticks: routines, chores, reading, sleep.', 'goal-planning/habits'], ['Record what happens', 'edit', 'Grades, health, meals, friendships, money. Short entries, honest notes.', 'academic/grades'], ['Review together', 'activity', 'Weekly in minutes, monthly in ten, a proper yearly look back.', 'review/weekly'], ['Keep the story', 'heart', 'Letters, photos, documents and printable reports that outlast the app.', 'memory/milestones']];
  const ring = h('div', { class: 'g-loop', html: `<svg viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="160" cy="160" r="110" fill="none" stroke="#F3F1EF" stroke-width="16"/><circle class="loopline" cx="160" cy="160" r="110" fill="none" stroke="url(#lg)" stroke-width="16" stroke-linecap="round" stroke-dasharray="691" stroke-dashoffset="691" transform="rotate(-90 160 160)"/><defs><linearGradient id="lg" x1="0" x2="1"><stop offset="0" stop-color="#F5781E"/><stop offset="1" stop-color="#F52390"/></linearGradient></defs>${N.map((n, i) => { const a = (i / 5) * 2 * Math.PI - Math.PI / 2, x = 160 + 110 * Math.cos(a), y = 160 + 110 * Math.sin(a); return `<g class="lnode" style="--i:${i}"><circle cx="${x}" cy="${y}" r="20" fill="#fff" stroke="${i % 2 ? '#F52390' : '#F5781E'}" stroke-width="4"/><text x="${x}" y="${y + 5}" font-size="15" font-weight="800" text-anchor="middle" fill="#101013">${i + 1}</text></g>`; }).join('')}<text x="160" y="152" font-size="15" font-weight="800" text-anchor="middle" fill="#101013">A year in</text><text x="160" y="174" font-size="15" font-weight="800" text-anchor="middle" fill="#F52390">ORCHARDS</text></svg>` });
  const week = [['Sunday', '10 minutes', 'Look at the week ahead. Pick one goal to nudge. Review last week in one sentence per area.'], ['Every day', '2 minutes', 'The child ticks habits and routines. A parent adds one note if something notable happened.'], ['Mid-month', '5 minutes', 'A check-in on the month\'s goals. Move one, drop one, celebrate one.'], ['Month end', '10 minutes', 'The monthly review. Look at the dashboard, then talk about it together.'], ['Once a year', '1 hour', 'The annual review, a printed report and a letter. Then reset the vision.']];
  return h('div', { class: 'stack-lg' },
    h('section', { class: 'card pad g-tourhero' }, h('div', { class: 'g-rv' }, h('div', { class: 'eyebrow-s' }, 'The whole idea'), h('h2', { class: 'g-h2' }, 'Five moves, repeated gently'), h('p', { class: 'muted' }, 'ORCHARDS is not a to-do list. It is a loop: set a direction, build small habits, record what happens, review it together and keep the story. Each lap takes minutes, and every lap makes the next one wiser.')), ring),
    h('div', { class: 'grid g2' }, N.map(([t, ic, tx, to], i) => h('div', { class: 'card pad g-rv g-node', style: { '--d': i * 90 + 'ms' } }, h('div', { class: 'row', style: { gap: '12px' } }, h('div', { class: 'g-num' }, i + 1), h('div', { class: 'grow' }, h('div', { class: 'strong' }, t), h('p', { class: 'muted small', style: { margin: '4px 0 10px' } }, tx), link(to, 'Try it')))))),
    h('section', { class: 'card pad stack' }, h('div', null, h('h3', { class: 'h3' }, 'What a normal rhythm looks like'), h('div', { class: 'sub muted small' }, 'Less than twenty minutes a week for most families.')),
      h('div', { class: 'g-week' }, week.map(([d, t, tx], i) => h('div', { class: 'g-rv g-wk', style: { '--d': i * 110 + 'ms' } }, h('div', { class: 'g-wkdot' }), h('div', null, h('div', { class: 'row', style: { gap: '8px' } }, h('b', null, d), h('span', { class: 'badge' }, t)), h('div', { class: 'muted small' }, tx)))))),
    callout('gold', 'bulb', 'Ten life areas, one picture', 'Goals, Academic, Learning, Cognitive, Routine, Health, Nutrition, Social, Character and Finance each get their own tools. Use only what fits your child and ignore the rest.'));
}

function guide({ child, parts }) {
  const age = ageOn(child.dob) == null ? 9 : ageOn(child.dob), mine = stageForAge(age), st = GUIDE.find(g => g.id === parts[1]) || mine, i = GUIDE.indexOf(st), first = child.name.split(' ')[0];
  const scene = SCENES[st.scene]();
  return h('div', { class: 'stack-lg g-guide' },
    h('div', { class: 'g-chips', role: 'tablist' }, GUIDE.map(g => h('a', { href: `#/start/guide/${g.id}`, class: 'g-chip' + (g.id === st.id ? ' on' : ''), role: 'tab', 'aria-selected': String(g.id === st.id) }, h('b', null, g.ages), h('span', null, g.name), g.id === mine.id ? h('i', null, `${first} is here`) : null))),
    h('section', { class: 'g-hero' }, scene, h('div', { class: 'g-hero-t' }, h('div', { class: 'eyebrow-s' }, `Ages ${st.ages} · ${st.tag}`), h('h2', null, st.name), h('p', null, st.intro))),
    h('section', { class: 'grid g3' }, st.matters.map((m, k) => h('div', { class: 'card pad g-rv', style: { '--d': k * 100 + 'ms' } }, h('div', { class: 'g-num sm' }, k + 1), h('div', { class: 'strong', style: { marginTop: '8px' } }, m)))),
    h('section', { class: 'stack' }, h('div', null, h('div', { class: 'eyebrow-s' }, 'Case study'), h('h3', { class: 'g-h2' }, st.case.title), h('div', { class: 'muted small' }, st.case.family + '. An illustrative example, not a real family.'), h('p', { style: { maxWidth: '70ch' } }, st.case.intro)),
      h('div', { class: 'g-tl' }, st.case.beats.map((b, k) => h('div', { class: 'g-rv g-beat', style: { '--d': '60ms' } }, h('div', { class: 'g-when' }, b.when), h('div', { class: 'card pad stack-sm' }, h('div', { class: 'strong' }, b.title), h('div', { class: 'muted' }, b.text), h('div', null, link(b.go[0], b.go[1])))))),
      h('div', { class: 'grid g2' }, h('div', { class: 'callout green g-rv' }, icon('checkCircle', 18), h('div', null, h('b', null, 'What happened'), h('div', null, st.case.outcome))), h('div', { class: 'callout gold g-rv' }, icon('bulb', 18), h('div', null, h('b', null, 'The lesson'), h('div', null, st.case.lesson))))),
    h('section', { class: 'stack' }, h('div', null, h('div', { class: 'eyebrow-s' }, 'Tutorial'), h('h3', { class: 'g-h2' }, `Do it for ${first}, step by step`), h('div', { class: 'muted small' }, 'Each step takes five to fifteen minutes. The animation shows what you will see.')),
      st.tutorial.map((t, k) => h('div', { class: 'card pad g-rv g-tut', style: { '--d': '40ms' } }, h('div', { class: 'g-tut-n' }, k + 1), h('div', { class: 'grow stack-sm' }, h('div', { class: 'strong', style: { fontSize: '16px' } }, t.title), h('div', { class: 'muted' }, t.text), h('div', null, link(t.go[0], t.go[1]))), demo(t.demo)))),
    h('section', { class: 'grid g2' }, h('div', { class: 'card pad g-rv stack-sm' }, h('h3', { class: 'h3' }, 'Common pitfalls'), h('ul', { class: 'g-list' }, st.pitfalls.map(x => h('li', null, x)))), h('div', { class: 'card pad g-rv stack-sm' }, h('h3', { class: 'h3' }, 'Conversation starters'), h('ul', { class: 'g-list q' }, st.talk.map(x => h('li', null, x))))),
    h('div', { class: 'row between' }, i > 0 ? h('a', { class: 'btn', href: `#/start/guide/${GUIDE[i - 1].id}` }, icon('chevR', 14, 'rot-back'), `Ages ${GUIDE[i - 1].ages}`) : h('span'), i < GUIDE.length - 1 ? h('a', { class: 'btn primary', href: `#/start/guide/${GUIDE[i + 1].id}` }, `Ages ${GUIDE[i + 1].ages}`, icon('chevR', 14)) : h('a', { class: 'btn primary', href: '#/start' }, 'Back to your checklist')));
}

export function render(ctx) {
  const { child, store, parts = [] } = ctx, first = child.name.split(' ')[0], tab = parts[0] === 'tour' ? 'tour' : parts[0] === 'guide' ? 'guide' : '';
  const body = tab === 'tour' ? tour() : tab === 'guide' ? guide(ctx) : checklist(ctx);
  const page = h('div', null,
    pageHead({ eyebrow: tab === 'guide' ? 'Getting started · Stage guides' : tab === 'tour' ? 'Getting started · How it works' : `Getting started · ${progress(store, child).stage.name}`, title: tab === 'guide' ? 'From birth to 25' : tab === 'tour' ? 'How ORCHARDS works' : `Set up ${first}`, sub: tab === 'guide' ? 'Seven stages, each with a worked case study, a tutorial and the mistakes to avoid.' : tab === 'tour' ? 'The idea in one minute, with a typical week.' : `A short list chosen for age ${progress(store, child).stage.ages}. ${progress(store, child).stage.blurb}` }),
    h('div', { class: 'g-tabs', role: 'tablist' }, TABS.map(([k, t, ic]) => h('a', { href: '#/start' + (k ? '/' + k : ''), class: 'g-tab' + (k === tab ? ' on' : ''), role: 'tab', 'aria-selected': String(k === tab) }, icon(ic, 15), t))),
    body);
  reveal(page);
  return page;
}
