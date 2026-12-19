// Dashboard sections for modules 7 to 13.
import { h } from '../../lib/dom.js';
import { today, parse, diffDays } from '../../lib/dates.js';
import { donut, columns, lines, radar2, ring, hbars } from '../../lib/viz.js';
import { card, tile, empty, insight, nf, sum, avg, cols, countBy, clean, byMonth, months, sorted, shortDate } from './common.js';
import { CATS } from '../review/bank.js';
import { DOMAINS } from '../talents/bank.js';
const gbp = n => '£' + (Math.round(nf(n) * 100) / 100).toLocaleString('en-GB');

export function nutrition(d, child) {
  const GM = sorted(cols(d, 'nutrition', 'growth', 'measurements'), 'date'), FL = cols(d, 'nutrition', 'food', 'log'), RC = cols(d, 'nutrition', 'recipes', 'recipes'), LB = cols(d, 'nutrition', 'lunchbox', 'rotation'), SC = cols(d, 'nutrition', 'supps', 'costs'), AL = cols(d, 'nutrition', 'food', 'allergens');
  const dob = child && child.dob ? parse(child.dob) : null, age = m => dob ? Math.round(10 * (parse(m.date) - dob) / 3.156e10) / 10 : m.date.slice(2, 7);
  const acc = ['Loved it', 'Accepted', 'Tolerated', 'Refused'], grp = [...new Set(FL.map(f => f.group.split(' /')[0]))];
  const lcat = countBy(LB, l => l.cat).map(r => [r[0], avg(LB.filter(l => l.cat === r[0]).map(l => l.rating))]);
  const rec = RC.slice().sort((a, b) => nf(b.made) - nf(a.made)).slice(0, 6).map(r => [r.name.slice(0, 22), nf(r.made)]);
  const lastH = GM[GM.length - 1];
  return { tiles: [tile('Height', lastH ? lastH.height + ' cm' : '·', 'latest measurement', 'activity'), tile('Foods introduced', FL.length, `${FL.filter(f => /Loved|Accepted/.test(f.acc)).length} liked or accepted`, 'leaf'), tile('Family recipes', RC.length, `${RC.filter(r => nf(r.stars) >= 4).length} family favourites`, 'book'), tile('Supplement spend', gbp(sum(SC.map(s => s.cost))), 'recorded', 'pill')],
    insights: [FL.length ? insight('gold', 'leaf', `${Math.round(100 * FL.filter(f => /Loved|Accepted/.test(f.acc)).length / FL.length)}% of foods are liked or accepted`, 'Repeat exposure to refused foods works best across 8 to 15 tries.') : null],
    cards: [
      card('Height growth curve', 'Height in centimetres at each measurement, against age.', 'A steady smooth climb is healthy. Sudden flat or sharp changes are worth raising with the GP.', GM.length > 1 ? lines({ labels: GM.map(age), series: [{ name: 'Height (cm)', values: GM.map(m => nf(m.height)), color: '#F5781E' }], min: 40, max: Math.max(...GM.map(m => nf(m.height))) + 10 }) : empty('Log two measurements.')),
      card('Weight growth curve', 'Weight in kilograms at each measurement.', 'Compare the shape against the percentile chart in Growth Percentile.', GM.length > 1 ? lines({ labels: GM.map(age), series: [{ name: 'Weight (kg)', values: GM.map(m => nf(m.weight)), color: '#F52390' }], min: 0 }) : empty('Log two measurements.')),
      card('How foods were received', 'Reaction to every food introduced.', 'Mostly loved or accepted is good. A growing "refused" column suggests slowing down.', FL.length ? donut(acc.map(a => [a, FL.filter(f => f.acc === a).length]), { size: 180 }) : empty('No food log.')),
      card('Food groups explored', 'How many foods from each food group have been tried.', 'A short group is where to introduce new options next.', FL.length ? columns({ labels: grp, series: [{ values: grp.map(g => FL.filter(f => f.group.startsWith(g)).length), color: '#F52390' }] }) : empty('No food log.')),
      card('Lunchbox ratings by type', 'Average rating (1 to 5) of lunchbox items by category.', 'Low-rated categories are where lunch is probably coming home uneaten.', lcat.length ? columns({ labels: lcat.map(r => r[0]), series: [{ values: lcat.map(r => r[1]), color: '#F5781E' }], max: 5 }) : empty('Plan lunchboxes.')),
      card('Most cooked family recipes', 'Times each recipe has been made.', 'These are the reliable meals; keep them in rotation.', rec.length ? hbars(rec, { unit: '×' }) : empty('Add recipes.'))] };
}

export function social(d) {
  const CP = cols(d, 'social', 'circle', 'people'), GP = sorted(cols(d, 'social', 'group', 'projects'), 'from'), LR = cols(d, 'social', 'leadership', 'roles'), SK = cols(d, 'social', 'skills', 'skills'), LS = cols(d, 'social', 'leadership', 'styles')[0], PE = cols(d, 'social', 'peer', 'entries');
  const rings = [...new Set(CP.map(p => p.ring))].sort(), rh = rings.map(r => avg(CP.filter(p => p.ring === r).map(p => p.health))), doms = [...new Set(SK.map(s => s.domain))];
  const dev = doms.map(x => { const s = SK.filter(k => k.domain === x); return [avg(s.map(k => k.base)), avg(s.map(k => k.m2 || k.m1 || k.base))]; });
  const lead = LS ? [['Organiser', LS.organiser], ['Inspirer', LS.inspirer], ['Facilitator', LS.facilitator], ['Decider', LS.decider]].map(r => nf(r[1])) : null;
  const st = countBy(SK, s => s.status);
  return { tiles: [tile('Friendship circle', CP.length, `average health ${avg(CP.map(p => p.health))}/5`, 'users'), tile('Social skills mastered', SK.filter(s => s.status === 'Mastered').length, `of ${SK.length}`, 'checkCircle'), tile('Leadership hours', sum(LR.map(r => r.hours)), `${LR.length} roles`, 'flag'), tile('Group projects', GP.length, GP.length ? `average ${avg(GP.map(g => g.rating))}/5` : '', 'layers')],
    insights: [CP.some(p => nf(p.health) <= 2) ? insight('amber', 'users', 'A friendship needs attention', `${CP.filter(p => nf(p.health) <= 2).map(p => p.name).join(', ')} rated 2 or less. A conversation or a shared activity may help.`) : null],
    cards: [
      card('Friendship circle by closeness', 'How many people sit in each ring, from innermost to acquaintances.', 'A healthy circle is widest in the outer rings with a few strong ones inside.', CP.length ? donut(rings.map(r => [clean(r.slice(3)), CP.filter(p => p.ring === r).length])) : empty('Map the friendship circle.')),
      card('Friendship health by ring', 'Average health rating (1 to 5) of the friendships in each ring.', 'Low inner-ring health matters most because those friends carry the most weight.', rings.length ? columns({ labels: rings.map(r => 'Ring ' + r[0]), series: [{ values: rh, color: '#F52390' }], max: 5 }) : empty('No friends mapped.')),
      card('Social skills growth', 'Average skill level (1 to 5) at the start against now, for each social-skills domain.', 'Orange above grey means the child is moving up. Equal bars mean practice is not landing.', doms.length ? columns({ labels: doms, series: [{ name: 'Baseline', values: dev.map(x => x[0]), color: '#D5D8E0' }, { name: 'Now', values: dev.map(x => x[1]), color: '#F5781E' }], max: 5 }) : empty('Set social skills goals.')),
      card('Leadership style', 'Which of four leadership styles the child leans towards.', 'A balanced shape is rare. Lean into the peak and borrow the others from friends.', lead ? radar2({ labels: ['Organiser', 'Inspirer', 'Facilitator', 'Decider'], series: [{ name: 'Style', values: lead.map(v => v / Math.max(1, ...lead)), color: '#F52390' }], size: 280 }) : empty('Take the leadership style quiz.')),
      card('Group project ratings', 'How each group project went, rated 1 to 5.', 'Falling ratings with larger groups would suggest smaller teams suit this child.', GP.length > 1 ? columns({ labels: GP.map(g => g.project.slice(0, 10)), series: [{ values: GP.map(g => nf(g.rating)), color: '#F5781E' }], max: 5 }) : empty('Log group projects.')),
      card('Skills focus status', 'Where each social skill stands.', 'Focus on the "current focus" slice; the rest wait their turn.', st.length ? donut(st, { size: 170 }) : empty('No skills.'))] };
}

export function character(d) {
  const SV = cols(d, 'character', 'service', 'log'), KA = cols(d, 'character', 'kindness', 'acts'), GW = sorted(cols(d, 'character', 'gratitude', 'weekly'), 'week'), VW = cols(d, 'character', 'virtue', 'weeks'), VS = sorted(cols(d, 'character', 'virtue', 'sunday'), 'week'), GD = cols(d, 'character', 'gratitude', 'daily');
  const mh = byMonth(SV, 'date', r => sum(r.map(x => x.hours))), mk = byMonth(KA, 'date'), L = months(6).map(m => m[1]);
  return { tiles: [tile('Service hours', sum(SV.map(s => s.hours)), `${sum(SV.map(s => s.people))} people helped`, 'heart'), tile('Acts of kindness', KA.length, `${KA.filter(k => k.anon === 'Yes').length} anonymous`, 'sparkles'), tile('Virtues studied', new Set(VW.map(v => v.virtue)).size, 'weekly focus', 'shield'), tile('Gratitude rating', GW.length ? avg(GW.map(g => g.rating)) + '/5' : '·', 'weekly average', 'gift')],
    insights: [KA.length ? insight('gold', 'heart', `${KA.length} acts of kindness recorded`, 'Anonymous kindness is the strongest sign the value is internal.') : null],
    cards: [
      card('Service hours by month', 'Volunteering and community service hours each month.', 'Regular small hours beat one big day. A flat zero month is a prompt to plan something.', columns({ labels: L, series: [{ values: mh, color: '#F5781E' }], unit: ' h' })),
      card('Acts of kindness by month', 'How many kind acts were logged each month.', 'Rising shows kindness is becoming a habit rather than an event.', columns({ labels: L, series: [{ values: mk, color: '#F52390' }] })),
      card('Gratitude ratings', 'How strongly the child felt gratitude each week (1 to 5).', 'Look for the dips; they show weeks that need a little more noticing of the good.', GW.length > 1 ? lines({ labels: GW.map(g => shortDate(g.week)), series: [{ name: 'Gratitude', values: GW.map(g => nf(g.rating)), color: '#F52390' }], max: 5 }) : empty('Needs two weekly gratitude entries.')),
      card('Depth of service', 'How meaningful each service experience was (1 to 5).', 'High depth with few hours means quality is already there; add more time.', SV.length ? columns({ labels: SV.map(s => s.org.slice(0, 12)), series: [{ values: SV.map(s => nf(s.depth)), color: '#F5781E' }], max: 5 }) : empty('Log service.')),
      card('Virtues practised', 'Which weekly virtues have been studied.', 'A broad spread means the whole character is being built, not one trait.', VW.length ? donut(countBy(VW, v => v.virtue)) : empty('Start the Weekly Virtue Journal.')),
      card('Virtue Sunday self-rating', 'How the child rated their own week on the virtue.', 'Honest low ratings are healthier than always-high ones.', VS.length > 1 ? lines({ labels: VS.map(v => shortDate(v.week)), series: [{ name: 'Rating', values: VS.map(v => nf(v.rating)), color: '#101013' }], max: 5 }) : empty('Needs two entries.'))] };
}

export function finance(d) {
  const AW = sorted(cols(d, 'finance', 'allowance', 'weeks'), 'date'), SG = cols(d, 'finance', 'savings', 'goals'), HL = sorted(cols(d, 'finance', 'hustle', 'log'), 'date'), FC = sorted(cols(d, 'finance', 'fund', 'contributions'), 'date'), WA = cols(d, 'finance', 'wants', 'audit');
  const tot = x => sum(AW.map(w => w[x])), saved = sum(SG.map(g => sum((g.dep || []).map(x => x.amount)))), profit = sum(HL.map(h => nf(h.revenue) - nf(h.costs)));
  let acc = 0; const fund = FC.map(f => acc += nf(f.amount));
  const wants = ['Need', 'Want'].map(c => [c, Math.round(sum(WA.filter(w => w.cls === c).map(w => w.amount)) * 100) / 100]);
  return { tiles: [tile('Total saved', gbp(saved), `${SG.length} savings goals`, 'trophy'), tile('Allowance earned', gbp(tot('allowance') + tot('chores')), `${AW.length} weeks`, 'gift'), tile('Side hustle profit', gbp(profit), `${HL.length} events`, 'rocket'), tile('College fund', gbp(acc), `${FC.length} contributions`, 'layers')],
    insights: [AW.length ? insight('gold', 'gift', `${Math.round(100 * tot('save') / Math.max(1, tot('save') + tot('give') + tot('spend')))}% of allowance is being saved`, 'The 50-30-20 style of save, give, spend is shown in the first chart.') : null],
    cards: [
      card('Where the allowance goes', 'Save, give and spend amounts week by week.', 'Orange is spent, pink is saved, black is given. A thin black strip is the cue to talk about giving.', AW.length ? columns({ stacked: true, labels: AW.map(w => shortDate(w.date)), series: [{ name: 'Spend', values: AW.map(w => nf(w.spend)), color: '#F5781E' }, { name: 'Save', values: AW.map(w => nf(w.save)), color: '#F52390' }, { name: 'Give', values: AW.map(w => nf(w.give)), color: '#101013' }], unit: ' £' }) : empty('Log allowance weeks.')),
      card('Savings goal progress', 'How close each savings goal is to its target.', 'Full bars are goals reached. Short bars with no deposits recently need a nudge.', SG.length ? hbars(SG.map(g => [g.name.slice(0, 26), Math.round(100 * sum((g.dep || []).map(x => x.amount)) / Math.max(1, nf(g.target)))]), { unit: '%', max: 100 }) : empty('Create a savings goal.')),
      card('Side hustle profit', 'Revenue and costs for each side hustle event.', 'Pink above orange is profit. Costs rising as fast as revenue mean pricing needs work.', HL.length ? columns({ labels: HL.map(h => h.what.slice(0, 10)), series: [{ name: 'Revenue', values: HL.map(h => nf(h.revenue)), color: '#F52390' }, { name: 'Costs', values: HL.map(h => nf(h.costs)), color: '#F5781E' }] }) : empty('Log hustle events.')),
      card('Wants against needs', 'Money spent on needs compared with wants in the spending audit.', 'Mostly wants is normal at this age; the lesson is noticing the difference.', WA.length ? donut(wants.map((w, i) => [w[0], w[1], i ? '#F52390' : '#101013']), { unit: ' £' }) : empty('Do a wants audit.')),
      card('College fund growth', 'Running total of all contributions to the college fund.', 'The slope is what matters: a steady incline compounds over the years.', fund.length > 1 ? lines({ labels: FC.map(f => shortDate(f.date)), series: [{ name: 'Fund total (£)', values: fund, color: '#F5781E' }] }) : empty('Add contributions.'))] };
}

export function memory(d) {
  const FV = sorted(cols(d, 'memory', 'favourites', 'years'), 'date'), ML = cols(d, 'memory', 'milestones', 'letters'), st = countBy(ML, l => l.status), lg = ((((d.memory || {}).journals || {}).legacy || {}).l) || {};
  const secs = Object.keys(lg).filter(k => /^s\d+$/.test(k) && (lg[k] || '').trim()).length;
  return { tiles: [tile('Yearly portraits', FV.length, 'of 17 possible', 'heart'), tile('Letters written', ML.length, 'of 25 milestones', 'mail'), tile('Legacy letter', Math.round(100 * secs / 11) + '%', `${secs} of 11 sections`, 'pen'), tile('Sealed letters', ML.filter(l => l.status === 'Sealed').length, 'waiting to be opened', 'lock')],
    insights: [insight('blue', 'gift', 'The vault is a long game', 'One portrait a year and a letter at each milestone adds up to a childhood in the child\'s own words.')],
    cards: [
      card('Milestone letters by status', 'Drafts, written and sealed letters.', 'Sealed letters are finished. Drafts need a calm evening to complete.', ML.length ? donut(st) : empty('Write the first milestone letter.')),
      card('Vault completion', 'Progress through the 25 letters, the portraits, and the legacy letter.', 'Full rings are done; low rings are the next thing to start.', h('div', { class: 'grid g3' }, ring(Math.round(100 * ML.length / 25), { label: 'Letters', size: 130 }), ring(Math.round(100 * FV.length / 17), { label: 'Portraits', size: 130 }), ring(Math.round(100 * secs / 11), { label: 'Legacy', size: 130 }))),
      card('Ages captured', 'The ages at which a favourite-things portrait was written.', 'Gaps show years not yet captured; fill them while the answers are still fresh.', FV.length ? columns({ labels: FV.map(f => 'Age ' + f.age), series: [{ values: FV.map(() => 1), color: '#F52390' }], max: 1 }) : empty('Write the first portrait.'))] };
}

export function review(d) {
  const W = sorted(cols(d, 'review', 'weekly', 'weeks'), 'week'), Q = sorted(cols(d, 'review', 'quarterly', 'quarters'), 'date'), Y = sorted(cols(d, 'review', 'annual', 'years'), 'year'), M = cols(d, 'review', 'monthly', 'months');
  const lab = CATS.map(c => c[1].split(' ')[0]), qv = q => CATS.map(c => nf(q['r' + c[0]]) / 5), last = Q[Q.length - 1], prev = Q[Q.length - 2];
  const mood = countBy(W, w => w.mood);
  const delta = last && prev ? CATS.map(c => [c[1], nf(last['r' + c[0]]) - nf(prev['r' + c[0]])]).sort((a, b) => b[1] - a[1]) : [];
  return { tiles: [tile('Weekly reviews', W.length, `average ${avg(W.map(w => w.rating))}/10`, 'calendar'), tile('Quarterly overall', last ? last.overall + '/10' : '·', last ? `${last.q} ${last.year}` : 'none yet', 'layers'), tile('Annual reviews', Y.length, 'on record', 'trophy'), tile('Monthly reviews', M.length, 'on record', 'clock')],
    insights: [delta.length ? insight('blue', 'activity', `Biggest improvement: ${delta[0][0]} (${delta[0][1] >= 0 ? '+' : ''}${delta[0][1]})`, `Biggest drop: ${delta[delta.length - 1][0]} (${delta[delta.length - 1][1]}). Compared with the quarter before.`) : null],
    cards: [
      card('Life areas this quarter against last', 'Ratings (1 to 5) for each life area in the latest two quarterly reviews.', 'Where the orange shape sticks out past grey, the child improved. Where it falls inside, it slipped.', last ? radar2({ labels: lab, series: [...(prev ? [{ name: `${prev.q} ${prev.year}`, values: qv(prev), color: '#8A8F9C' }] : []), { name: `${last.q} ${last.year}`, values: qv(last), color: '#F5781E' }] }) : empty('Complete a Quarterly Review.')),
      card('Weekly rating', 'The 1 to 10 rating from every weekly review.', 'Watch the direction over months, not one low week.', W.length > 1 ? lines({ labels: W.map(w => shortDate(w.week)), series: [{ name: 'Rating', values: W.map(w => nf(w.rating)), color: '#F52390' }], max: 10 }) : empty('Do two weekly reviews.')),
      card('How the weeks felt', 'The mood word chosen in each weekly review.', 'Mostly Good or Great is the aim; a streak of Difficult weeks is a signal to ask what changed.', mood.length ? donut(mood) : empty('No weekly reviews.')),
      card('Overall rating over time', 'Overall score from quarterly reviews and annual reviews.', 'The shape shows the year; quarterly dips often match school terms.', Q.length > 1 ? lines({ labels: Q.map(q => `${q.q} ${String(q.year).slice(2)}`), series: [{ name: 'Overall', values: Q.map(q => nf(q.overall)), color: '#F5781E' }], max: 10 }) : empty('Needs two quarterly reviews.')),
      card('Change by life area', 'How much each life area moved since the previous quarter.', 'Orange climbed, black fell. Zero means unchanged.', delta.length ? columns({ labels: delta.map(r => r[0].split(' ')[0]), series: [{ values: delta.map(r => Math.max(0, r[1])), color: '#F5781E', name: 'Improved' }, { values: delta.map(r => Math.max(0, -r[1])), color: '#101013', name: 'Dropped' }], stacked: false }) : empty('Needs two quarterly reviews.'))] };
}

export function talents(d) {
  const IV = sorted(cols(d, 'talents', 'inventory', 'years'), 'date'), AU = sorted(cols(d, 'talents', 'auditions', 'log'), 'date'), AC = cols(d, 'talents', 'activities', 'log'), PF = cols(d, 'talents', 'performances', 'log'), CR = cols(d, 'talents', 'coaches', 'ratings'), WL = cols(d, 'talents', 'wall', 'log'), dom = ((((d.talents || {}).journals || {}).ladders || {}).dom) || [];
  const iv = IV[IV.length - 1], res = countBy(AU.filter(a => a.outcome && a.outcome !== 'Pending'), a => a.outcome), sel = AU.filter(a => a.outcome === 'Selected').length;
  const top = iv ? DOMAINS.map(x => [x.name, Math.max(nf(iv['p_' + x.id]), nf(iv['c_' + x.id]))]).sort((a, b) => b[1] - a[1])[0] : null;
  return { tiles: [tile('Top interest', top && top[1] ? top[0].split(/[ &,]/)[0] : '·', 'from the inventory', 'compass'), tile('Activities', AC.length, `${AC.filter(a => a.status === 'Active').length} active`, 'layers'), tile('Audition success', AU.length ? Math.round(100 * sel / AU.filter(a => a.outcome !== 'Pending').length) + '%' : '·', `${AU.length} auditions`, 'flag'), tile('On the wall', WL.length, 'awards and achievements', 'trophy')],
    insights: [AU.length > 1 ? insight('blue', 'flag', 'Preparation shows up in the results', 'The audition chart compares preparation score with outcome. High preparation should line up with selection.') : null],
    cards: [
      card('Interest profile: parent and child', 'The twelve interest domains, rated by the parent and by the child.', 'Where both shapes reach out together is a real interest. Gaps between them are conversations.', iv ? radar2({ labels: DOMAINS.map(x => x.name.split(/[ &,]/)[0]), series: [{ name: 'Parent view', values: DOMAINS.map(x => nf(iv['p_' + x.id]) / 5), color: '#F5781E' }, { name: 'Child view', values: DOMAINS.map(x => nf(iv['c_' + x.id]) / 5), color: '#F52390' }] }) : empty('Complete the Interest Inventory.')),
      card('Activities by category', 'The kinds of activities tried so far.', 'A varied mix early on is right; narrowing later shows focus.', AC.length ? donut(countBy(AC, a => a.cat)) : empty('Log activities.')),
      card('Audition outcomes', 'Results of the auditions and tryouts.', 'Selected, recalled and not selected are all progress. Patterns matter more than any one result.', res.length ? donut(res.map(r => [r[0], r[1], r[0] === 'Selected' ? '#F52390' : r[0] === 'Not selected' ? '#101013' : '#F5781E'])) : empty('Log auditions.')),
      card('Preparation against outcome', 'The preparation score (1 to 5) before each audition, with a pink bar when selected.', 'Pink at the tall bars means preparation pays off for this child.', AU.length ? columns({ labels: AU.map(a => a.name.slice(0, 10)), series: [{ name: 'Prep score', values: AU.map(a => nf(a.prep)), color: '#F5781E' }, { name: 'Selected (5)', values: AU.map(a => a.outcome === 'Selected' ? 5 : 0), color: '#F52390' }], max: 5 }) : empty('Log auditions.')),
      card('Skill ladder progress', 'How far up each skill ladder the child has climbed.', 'Check any ladder with no movement for three months.', dom.length ? hbars(dom.map(x => [x.name.split(':')[0], Math.round(100 * x.levels.filter(l => l.date).length / x.levels.length)]), { unit: '%', max: 100 }) : empty('Start a skill ladder.'))] };
}
