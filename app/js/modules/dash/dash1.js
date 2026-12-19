// Dashboard sections for modules 1 to 6. Each returns { tiles, insights, cards }.
import { h } from '../../lib/dom.js';
import { today, parse, diffDays } from '../../lib/dates.js';
import { AREAS } from '../../data/areas.js';
import { donut, columns, lines, radar2, ring, hbars, PAL } from '../../lib/viz.js';
import { card, tile, empty, insight, nf, sum, avg, cols, countBy, clean, byMonth, months, sorted, shortDate } from './common.js';
const S = { notstarted: 'Not started', started: 'In progress', progress: 'In progress', complete: 'Complete', done: 'Complete' };

export function goals(d) {
  const mks = Object.keys(d.monthly || {}).sort(), mk = mks[mks.length - 1], G = mk ? (d.monthly[mk].goals || []) : [];
  const st = countBy(G, g => S[g.status] || g.status), pr = countBy(G, g => g.priority);
  const hm = Object.keys(d.habits || {}).sort(), hk = hm[hm.length - 1], H = hk ? d.habits[hk] : null;
  const days = hk ? Math.max(1, hk === today().toISOString().slice(0, 7) ? today().getDate() : 30) : 1;
  const hrows = H ? H.selected.map(s => [s.name, Math.round(100 * (H.ticks[s.id] || []).length / days)]).sort((a, b) => b[1] - a[1]) : [];
  const byArea = AREAS.map((a, i) => [a.name, G.filter(g => g.area === a.id).length]).filter(r => r[1]);
  const trend = mks.map(k => (d.monthly[k].goals || []).filter(g => g.status === 'complete').length);
  const ms = (d.milestones || []).map(m => [m.name, diffDays(parse(m.date), today())]).filter(r => r[1] >= 0);
  const sp = Object.values(d.sprints || {}).flatMap(s => s.sprints || []);
  const doneN = G.filter(g => g.status === 'complete').length, hAvg = hrows.length ? Math.round(avg(hrows.map(r => r[1]))) : 0;
  return { tiles: [tile('Goals this month', G.length, `${doneN} complete`, 'target'), tile('Habit consistency', hAvg + '%', hk ? 'ticked on average' : 'no habits yet', 'checkCircle'), tile('Next milestone', ms.length ? ms.sort((a, b) => a[1] - b[1])[0][1] + ' days' : '·', ms.length ? ms[0][0] : 'none set', 'flag'), tile('Quarter sprints', sp.length, 'focus areas this quarter', 'rocket')],
    insights: [hrows.length ? insight(hrows[hrows.length - 1][1] < 50 ? 'amber' : 'gold', 'checkCircle', `Hardest habit: ${hrows[hrows.length - 1][0]} (${hrows[hrows.length - 1][1]}%)`, `Strongest: ${hrows[0][0]} at ${hrows[0][1]}%. Talk about the hard one together rather than adding more.`) : null],
    cards: [
      card('Goal status', 'Where this month\'s goals stand.', 'Mostly "not started" late in the month means goals need to be smaller or revisited.', G.length ? donut(st.map(r => [r[0], r[1], r[0] === 'Complete' ? '#F52390' : r[0] === 'In progress' ? '#F5781E' : '#D5D8E0'])) : empty('Set monthly goals in the Goal Planner.')),
      card('Goals by life area', 'How this month\'s goals are spread across the ten life areas.', 'No bar for an area means it is not being worked on right now. That should be a choice.', byArea.length ? hbars(byArea) : empty('No goals yet.')),
      card('Habit consistency', `Share of days each habit was ticked in ${hk || 'the month'}.`, 'Above 70% means the habit is sticking. Below 40% means it needs a smaller step or a better time of day.', hrows.length ? hbars(hrows, { unit: '%', max: 100 }) : empty('Choose habits in the Habit Tracker.')),
      card('Goals completed per month', 'How many goals were finished each month.', 'A rising line means goals are realistic and the family is following through.', trend.length > 1 ? lines({ labels: mks.map(k => k.slice(5)), series: [{ name: 'Completed', values: trend, color: '#F52390' }] }) : empty('Needs two months of goals.')),
      card('Countdown to milestones', 'Days left until each upcoming milestone.', 'The nearest bars need a plan this week. Far bars can wait.', ms.length ? hbars(ms.sort((a, b) => a[1] - b[1]).map(r => [r[0], r[1]]), { unit: 'd' }) : empty('Add a Milestone Countdown.')),
      card('Goal priorities', 'High, medium and low priority goals.', 'Too many "high" goals means nothing is a priority.', pr.length ? donut(pr.map((r, i) => [r[0], r[1], ['#F52390', '#F5781E', '#FFB27A'][i]])) : empty('No goals yet.'))] };
}

export function academic(d) {
  const A = d.academic || {}, subj = A.subjects || [], E = A.entries || [], pct = e => e.max ? 100 * nf(e.marks) / nf(e.max) : 0;
  const rows = subj.map(s => { const es = E.filter(e => e.subject === s.id); return [s.name, Math.round(avg(es.map(pct))), null, s.target, es.length]; }).filter(r => r[4]).sort((a, b) => b[1] - a[1]);
  const mkeys = [...new Set(E.filter(e => e.date).map(e => e.date.slice(0, 7)))].sort(), trend = mkeys.map(k => Math.round(avg(E.filter(e => (e.date || '').slice(0, 7) === k).map(pct))));
  const hw = Object.values((A.homework || {}).weeks || {}).flatMap(w => w.items || []), hs = countBy(hw, i => ({ done: 'Done', started: 'Started', notstarted: 'Not started' }[i.status] || i.status));
  const hmin = countBy(hw, i => i.subject).map(r => [r[0], sum(hw.filter(i => i.subject === r[0]).map(i => i.est))]);
  const byType = countBy(E, e => e.type).map(r => [r[0], Math.round(avg(E.filter(e => e.type === r[0]).map(pct)))]);
  const ex = (A.exams || []).filter(e => e.date >= new Date().toISOString().slice(0, 10)).sort((a, b) => a.date.localeCompare(b.date));
  const best = rows[0], low = rows[rows.length - 1];
  return { tiles: [tile('Average mark', E.length ? Math.round(avg(E.map(pct))) + '%' : '·', `${E.length} graded pieces`, 'book'), tile('Homework done', hw.length ? Math.round(100 * hw.filter(i => i.status === 'done').length / hw.length) + '%' : '·', `${hw.length} tasks planned`, 'checkCircle'), tile('Next exam', ex.length ? diffDays(parse(ex[0].date), today()) + ' days' : '·', ex.length ? ex[0].name : 'none planned', 'calendar'), tile('Subjects', subj.length, 'being tracked', 'layers')],
    insights: [best && rows.length > 1 ? insight('gold', 'star', `Strongest subject: ${best[0]} (${best[1]}%)`, `Lowest: ${low[0]} at ${low[1]}%${low[3] ? `, target ${low[3]}%` : ''}. Spend extra revision time there.`) : null],
    cards: [
      card('Average mark by subject', 'Average percentage across every graded piece, with the target as a black marker.', 'A bar that stops short of the marker is where to focus. Long bars past it are strengths.', rows.length ? hbars(rows.map(r => [r[0], r[1], null, r[3]]), { unit: '%', max: 100 }) : empty('Record grades in the Grade Tracker.')),
      card('Marks over time', 'Average percentage of everything graded in each month.', 'Look for direction, not single results. A slow climb is a good sign.', trend.length > 1 ? lines({ labels: mkeys.map(k => k.slice(2)), series: [{ name: 'Mark %', values: trend, color: '#F5781E' }], max: 100 }) : empty('Needs two months of grades.')),
      card('Homework completion', 'Status of every homework task planned.', 'A large "not started" slice before the due date means the planner is not being used daily.', hs.length ? donut(hs.map(r => [r[0], r[1], r[0] === 'Done' ? '#F52390' : r[0] === 'Started' ? '#F5781E' : '#D5D8E0'])) : empty('Plan homework in the Homework Planner.')),
      card('Homework minutes by subject', 'Estimated minutes of homework per subject.', 'The heaviest subject deserves the best slot in the evening, not the last.', hmin.length ? columns({ labels: hmin.map(r => r[0]), series: [{ values: hmin.map(r => r[1]), color: '#F52390' }], unit: ' min' }) : empty('No homework yet.')),
      card('Average by assessment type', 'How marks differ between assignments, tests, mid-terms and finals.', 'A big drop in finals suggests exam technique or stress, not knowledge.', byType.length ? columns({ labels: byType.map(r => r[0]), series: [{ values: byType.map(r => r[1]), color: '#F5781E' }], max: 100, unit: '%' }) : empty('No graded pieces yet.'))] };
}

export function learning(d) {
  const B = cols(d, 'learning', 'book', 'entries'), G = cols(d, 'learning', 'gk', 'scores'), V = cols(d, 'learning', 'docs', 'viewing'), W = cols(d, 'learning', 'vocab', 'words'), GN = cols(d, 'learning', 'readlevel', 'genres'), FL = sorted(cols(d, 'learning', 'readlevel', 'fluency'), 'date'), AW = cols(d, 'learning', 'awards', 'awards');
  const vv = countBy(W, w => w.mastery), vs = ['Encountered', 'Learning', 'Familiar', 'Confident', 'Mastered'];
  const vh = countBy(V, v => v.subject).map(r => [r[0], sum(V.filter(v => v.subject === r[0]).map(v => v.hours))]);
  return { tiles: [tile('Books written up', B.length, `${sum(B.map(b => b.pages))} pages`, 'bookOpen'), tile('Words learned', W.length, `${W.filter(w => /Confident|Mastered/.test(w.mastery)).length} confident or mastered`, 'pen'), tile('Quiz average', G.length ? avg(G.map(g => g.score)) + '/10' : '·', `${G.length} quizzes`, 'bulb'), tile('Reading speed', FL.length ? FL[FL.length - 1].wpm + ' wpm' : '·', 'latest fluency check', 'zap')],
    insights: [FL.length > 1 ? insight('gold', 'zap', `Reading speed ${FL[FL.length - 1].wpm > FL[0].wpm ? 'up' : 'steady'}: ${FL[0].wpm} to ${FL[FL.length - 1].wpm} words a minute`, 'Fluency checks over time show whether practice is paying off.') : null],
    cards: [
      card('Reading fluency', 'Words per minute and accuracy from each fluency check.', 'Speed and accuracy should rise together. Speed up with accuracy down means rushing.', FL.length > 1 ? lines({ labels: FL.map(f => shortDate(f.date)), series: [{ name: 'Words per minute', values: FL.map(f => nf(f.wpm)), color: '#F5781E' }, { name: 'Accuracy %', values: FL.map(f => nf(f.accuracy)), color: '#F52390' }], max: 130 }) : empty('Log two fluency checks.')),
      card('Vocabulary mastery', 'How well each word has settled, from first met to mastered.', 'A tall "Learning" bar means revisit those words; growth to the right means they are sticking.', W.length ? columns({ labels: vs, series: [{ values: vs.map(s => (vv.find(r => r[0] === s) || [0, 0])[1]), color: '#F52390' }] }) : empty('Add words in the Vocabulary Builder.')),
      card('Genres read and enjoyed', 'Number of books per genre and how much they were enjoyed (1 to 5).', 'High enjoyment with few books is a genre to offer more of.', GN.length ? columns({ labels: GN.map(g => g.genre.split(' ')[0]), series: [{ name: 'Books', values: GN.map(g => nf(g.n)), color: '#F5781E' }, { name: 'Enjoyment', values: GN.map(g => nf(g.enjoy)), color: '#101013' }] }) : empty('No genre data.')),
      card('Quiz scores', 'General knowledge quiz scores out of 10.', 'A rising line shows knowledge building; a low score names a topic to revisit.', G.length > 1 ? lines({ labels: sorted(G, 'date').map(g => shortDate(g.date)), series: [{ name: 'Score', values: sorted(G, 'date').map(g => nf(g.score)), color: '#F52390' }], max: 10 }) : empty('Needs two quizzes.')),
      card('Documentary hours by subject', 'Hours of documentaries and films by subject.', 'A spread across subjects means broad curiosity; one big slice shows a deep interest.', vh.length ? donut(vh.map(r => [r[0], r[1]]), { unit: ' h' }) : empty('Log documentaries.'))] };
}

export function cognitive(d) {
  const CT = sorted(cols(d, 'cognitive', 'ctread', 'log'), 'date'), CU = cols(d, 'cognitive', 'curiosity', 'entries'), PR = cols(d, 'cognitive', 'problem', 'log'), ME = sorted(cols(d, 'cognitive', 'memory', 'sessions'), 'date'), EX = cols(d, 'cognitive', 'science', 'experiments');
  const sk = countBy(PR, p => p.skill), dm = countBy(CU, c => c.domain), oc = countBy(PR, p => p.outcome), tech = countBy(ME, m => m.technique);
  return { tiles: [tile('Critical reading', CT.length ? avg(CT.map(c => c.ct)) + '/10' : '·', 'average thinking score', 'brain'), tile('Questions asked', CU.length, 'in the curiosity journal', 'search'), tile('Problems solved', PR.filter(p => /Fully/.test(p.outcome)).length, `of ${PR.length} attempted`, 'puzzle'), tile('Memory minutes', sum(ME.map(m => m.mins)), `${ME.length} sessions`, 'clock')],
    insights: [CT.length > 1 ? insight('blue', 'brain', `Critical thinking ${nf(CT[CT.length - 1].ct) >= nf(CT[0].ct) ? 'rising' : 'dipping'}: ${CT[0].ct} to ${CT[CT.length - 1].ct} out of 10`, 'Evidence use and thinking score are tracked together below.') : null],
    cards: [
      card('Critical thinking and evidence', 'Thinking score and number of pieces of evidence the child found in each reading.', 'Both lines rising together means arguments are getting stronger and better supported.', CT.length > 1 ? lines({ labels: CT.map(c => shortDate(c.date)), series: [{ name: 'Thinking score', values: CT.map(c => nf(c.ct)), color: '#F5781E' }, { name: 'Evidence found', values: CT.map(c => nf(c.evid)), color: '#F52390' }], max: 10 }) : empty('Needs two critical reads.')),
      card('What the child is curious about', 'Domains of the questions asked.', 'A dominant slice is a natural gateway interest; use it to teach other subjects.', dm.length ? donut(dm) : empty('No curiosity entries.')),
      card('Problem-solving skills used', 'Which skill each solved problem relied on.', 'Skills missing from the chart are ones to practise on purpose.', sk.length ? columns({ labels: sk.map(r => r[0]), series: [{ values: sk.map(r => r[1]), color: '#F52390' }] }) : empty('No problems logged.')),
      card('Problem outcomes and difficulty', 'How problems ended, and how hard they were (1 to 5).', 'Fully resolved hard problems are the best growth. Always-easy problems mean it is time to stretch.', PR.length ? h('div', { class: 'grid g2' }, donut(oc, { size: 160 }), ring(Math.round(avg(PR.map(p => p.diff)) * 20), { label: 'Average difficulty' })) : empty('No problems logged.')),
      card('Memory practice', 'Minutes practised and how much was remembered (1 to 5) in each session.', 'If retention stays low as minutes rise, change the technique rather than adding time.', ME.length ? columns({ labels: ME.map(m => shortDate(m.date)), series: [{ name: 'Minutes', values: ME.map(m => nf(m.mins)), color: '#F5781E' }, { name: 'Retention (1-5)', values: ME.map(m => nf(m.ret)), color: '#101013' }] }) : empty('No memory sessions.'))] };
}

export function routine(d) {
  const CH = cols(d, 'routine', 'chores', 'assignments'), IN = sorted(cols(d, 'routine', 'incident', 'incidents'), 'date'), PD = sorted(cols(d, 'routine', 'praise', 'daily'), 'date'), ST = cols(d, 'routine', 'sticker', 'tracks'), HI = cols(d, 'routine', 'household', 'inventory');
  const mastered = CH.filter(c => /^Mastered/.test(c.mastery)).length, mast = countBy(CH, c => clean(c.mastery)), cat = countBy(IN, i => i.cat), pd = countBy(PD, p => p.domain);
  const lv = countBy(HI, i => 'Level ' + i.level).sort((a, b) => a[0].localeCompare(b[0]));
  return { tiles: [tile('Chores mastered', `${mastered}/${CH.length}`, 'fully independent', 'checkCircle'), tile('Weekly chore minutes', sum(CH.map(c => c.freq === 'Daily' ? nf(c.mins) * 7 : nf(c.mins))), 'estimated', 'clock'), tile('Incidents', IN.length, IN.length ? `average severity ${avg(IN.map(i => i.sev))}` : 'none logged', 'alert'), tile('Praise moments', PD.length, `mood ${avg(PD.map(p => p.mood))}/5`, 'heart')],
    insights: [IN.length > 2 ? insight('amber', 'alert', `Most common trigger: ${cat[0][0]}`, `${cat[0][1]} of ${IN.length} incidents. Look for what happens just before it.`) : null],
    cards: [
      card('Chore independence', 'How independent the child is at the chores assigned.', 'The goal is the right-hand side: mastered. "Developing" chores need a little coaching.', CH.length ? donut(mast) : empty('Assign chores.')),
      card('Behaviour incidents by type', 'Categories of the incidents logged.', 'One category repeating points to one fixable cause, not a bad child.', cat.length ? donut(cat) : empty('No incidents logged.')),
      card('Incident severity over time', 'Severity (1 to 5) of each incident in date order.', 'A falling line means the strategies you use are working.', IN.length > 1 ? lines({ labels: IN.map(i => shortDate(i.date)), series: [{ name: 'Severity', values: IN.map(i => nf(i.sev)), color: '#F52390' }], max: 5 }) : empty('Needs two incidents.')),
      card('Praise: what was noticed', 'Which domains of character you caught the child doing well.', 'If one domain never appears, look harder for it this week.', pd.length ? columns({ labels: pd.map(r => r[0]), series: [{ values: pd.map(r => r[1]), color: '#F5781E' }] }) : empty('No praise logged.')),
      card('Child mood after praise', 'Mood (1 to 5) recorded after each praise moment.', 'High, steady moods mean the praise lands. Dips tell you to change how you say it.', PD.length > 1 ? lines({ labels: PD.map(p => shortDate(p.date)), series: [{ name: 'Mood', values: PD.map(p => nf(p.mood)), color: '#F5781E' }], max: 5 }) : empty('Needs two entries.')),
      card('Household task ladder', 'How many age-appropriate household tasks sit at each level.', 'A tall column at a harder level shows the child is being stretched.', lv.length ? columns({ labels: lv.map(r => r[0]), series: [{ values: lv.map(r => r[1]), color: '#F52390' }] }) : empty('No household inventory.'))] };
}

export function health(d) {
  const VS = cols(d, 'health', 'vacc', 'schedule'), AR = sorted(cols(d, 'health', 'allergy', 'reactions'), 'date'), RF = cols(d, 'health', 'meds', 'refills'), SV = cols(d, 'health', 'specialist', 'visits'), MH = cols(d, 'health', 'meds', 'history'), AL = cols(d, 'health', 'allergy', 'allergens'), DX = cols(d, 'health', 'master', 'diagnoses');
  const given = VS.filter(v => v.status === 'Given').length, vst = countBy(VS, v => v.status), sev = countBy(AR, a => a.sev);
  const refills = RF.filter(r => r.next).map(r => [r.med.split('(')[0], diffDays(parse(r.next), today())]).sort((a, b) => a[1] - b[1]);
  const vb = []; VS.forEach(v => { const y = Math.floor(nf(v.ay)); const k = y === 0 ? '0-1' : y + ''; vb.push(k); }); const vy = countBy(VS.filter(v => v.status === 'Given'), v => nf(v.ay) < 1 ? 'Under 1' : nf(v.ay) < 4 ? '1 to 3' : nf(v.ay) < 11 ? '4 to 10' : '11+');
  const mst = countBy(MH, m => m.status);
  return { tiles: [tile('Vaccinations', VS.length ? Math.round(100 * given / VS.length) + '%' : '·', `${given} of ${VS.length} given`, 'syringe'), tile('Allergy reactions', AR.length, AR.length ? `worst: ${clean(sev.map(s => s[0]).sort().pop() || '')}` : 'none', 'alert'), tile('Active medicines', MH.filter(m => !m.end).length, 'on record', 'pill'), tile('Specialist visits', SV.length, 'logged', 'stethoscope')],
    insights: [refills.length && refills[0][1] <= 14 ? insight('amber', 'pill', `Refill due: ${refills[0][0]} in ${Math.max(0, refills[0][1])} days`, 'Order ahead so a gap never happens.') : null],
    cards: [
      card('Vaccination schedule', 'Share of the schedule that has been given.', 'Anything not at 100% is a catch-up conversation with the clinic.', VS.length ? h('div', { class: 'grid g2' }, ring(Math.round(100 * given / VS.length), { label: `${given} of ${VS.length} given` }), donut(vst, { size: 160 })) : empty('Load the vaccination schedule.')),
      card('Vaccines given by age', 'When vaccinations were given across childhood.', 'Early heavy columns are normal; later ones show boosters on time.', vy.length ? columns({ labels: vy.map(r => r[0]), series: [{ values: vy.map(r => r[1]), color: '#F5781E' }] }) : empty('No doses given.')),
      card('Allergic reactions by severity', 'Number of reactions at each severity level.', 'Any anaphylaxis means the action plan and two auto-injectors must always travel.', sev.length ? donut(sev, { size: 180 }) : empty('No reactions logged.')),
      card('Days until medicine refills', 'How soon each prescription needs ordering.', 'Short bars are urgent. Order when under two weeks.', refills.length ? hbars(refills.map(r => [r[0], Math.max(0, r[1])]), { unit: 'd' }) : empty('No refills tracked.')),
      card('Medicine status', 'Current and past medicines.', 'Review long-running medicines at each specialist visit.', mst.length ? donut(mst) : empty('No medicines.'))] };
}
