// Knowledge & Learning OS: data model and calculations (pure functions, no DOM).
import { uid } from '../../lib/dom.js';
import { parse, iso, today, addDays, diffDays } from '../../lib/dates.js';
import { INTEREST_BANK } from './bank.js';

export const DOMAINS = INTEREST_BANK.map((d, i) => ({ ...d, color: mix(i / 11), icon: ['star', 'edit', 'flame', 'message', 'bulb', 'rocket', 'leaf', 'users', 'music', 'grid', 'gift', 'trophy'][i] }));
function mix(t) { const a = [245, 120, 30], b = [245, 35, 144], c = a.map((v, i) => Math.round(v + (b[i] - v) * t)); return `rgb(${c})`; }
export const domain = id => DOMAINS.find(d => d.id === id);
export const mean = a => a.length ? a.reduce((t, x) => t + x, 0) / a.length : 0;
export const r1 = n => Math.round(n * 10) / 10;
export const yearOf = s => (s || '').slice(0, 4);

export function learn(data) {
  const l = data.learning || (data.learning = {});
  l.interest = l.interest || []; l.books = l.books || []; l.readGoals = l.readGoals || {}; l.readYears = l.readYears || {}; l.readHigh = l.readHigh || {}; l.authorsNote = l.authorsNote || {};
  l.enrich = l.enrich || []; l.enrichHigh = l.enrichHigh || {};
  l.mentors = l.mentors || []; l.msessions = l.msessions || []; l.mcomms = l.mcomms || []; l.mreview = l.mreview || {};
  l.events = l.events || []; l.pbs = l.pbs || []; l.preps = l.preps || []; l.pattern = l.pattern || {}; l.perfProfile = l.perfProfile || { disciplines: [] };
  l.shows = l.shows || [];
  return l;
}

/* ---------- Interest Inventory ---------- */
export const bandOf = age => age == null ? 'b' : age <= 8 ? 'a' : age <= 13 ? 'b' : 'c';
export const BANDS = { a: 'Ages 5–8', b: 'Ages 9–13', c: 'Ages 14–18' };
export const BAND_HINT = { a: 'Observable and parent-led. Watch free-choice behaviour for a week, then rate. The child answers simple prompts.', b: 'Shared completion. Child and parent complete their sections independently, then discuss.', c: 'Young-person led. The young person authors the answers; the parent adds brief observations.' };
export const SCORE_WORDS = ['', 'No interest observed', 'Occasional', 'Moderate', 'Frequent', 'Strong, repeated, self-directed'];
export function newInterest(child, year) {
  const age = child.dob ? Math.floor((today() - parse(child.dob)) / 3.156e10) : 9;
  return { id: uid('iv'), year: year || today().getFullYear(), date: iso(today()), band: bandOf(age), by: child.parent || '', school: '', dom: Object.fromEntries(DOMAINS.map(d => [d.id, { beh: [], notes: '', p: 0, c: 0, own: ['', '', ''], sub: [] }])), top: [{ d: '', why: '' }, { d: '', why: '' }, { d: '', why: '' }], actions: '', reflection: '' };
}
// blended score: parent observation and child's own rating weigh equally when both exist
export const blend = x => x.p && x.c ? (x.p + x.c) / 2 : (x.p || x.c || 0);
export const interestScores = iv => DOMAINS.map(d => ({ d, p: iv.dom[d.id].p, c: iv.dom[d.id].c, s: blend(iv.dom[d.id]) }));
export const domainDone = x => !!(x.p || x.c);
export function suggestTop3(iv) { return interestScores(iv).filter(x => x.s > 0).sort((a, b) => b.s - a.s || (b.d.beh.length - a.d.beh.length)).slice(0, 3).map(x => x.d.id); }
export function domainTrend(ivs, id) { // ivs sorted by year asc
  const v = ivs.map(iv => blend(iv.dom[id])).filter(Boolean); if (v.length < 2) return { dir: 'new', label: 'First year' };
  const d = v[v.length - 1] - v[v.length - 2], all = v.every(x => x >= 4), low = v.every(x => x <= 2);
  return all ? { dir: 'persist', label: 'Persistent' } : low ? { dir: 'flat', label: 'Not yet drawn' } : d >= 1 ? { dir: 'up', label: 'Emerging' } : d <= -1 ? { dir: 'down', label: 'Fading' } : { dir: 'flat', label: 'Steady' };
}

/* ---------- Reading ---------- */
export const BOOK_TYPES = ['Fiction', 'Non-Fiction', 'Graphic Novel', 'Audiobook', 'Poetry Collection', 'Short Stories', 'Other'];
export const GENRES = ['Fiction', 'Non-Fiction', 'Fantasy', 'Science Fiction', 'Historical Fiction', 'Mystery & Thriller', 'Biography', 'Poetry & Verse', 'Graphic Novel', 'Science & Nature', 'History', 'Philosophy', 'Other'];
export const FORMATS = ['Print', 'E-book', 'Audiobook', 'Library book', 'School copy'];
export const READ_GOALS = [['books', 'Books to read this year', 'Specific titles or types of books. Be concrete.'], ['genre', 'Genre to explore for the first time', 'One genre not yet tried, and why it might be the right one.'], ['challenge', 'Reading challenge', 'Specific and measurable, e.g. "Read 20 books this year".'], ['author', 'Author to discover', 'One author not read before, and what drew them to try.'], ['mid', 'Mid-year review', 'Which goals are on track and which need adjusting?'], ['end', 'Year-end reflection', 'The reading highlight of the year and the goal achieved.']];
export const READ_HIGH = [['mattered', 'The book that mattered most this year', 'Not necessarily the best written, but the one that did the most work.'], ['recommended', 'The book recommended to someone else', 'So moved by it they wanted someone else to read it.'], ['line', 'The sentence or line that stayed', 'One line the child still remembers.'], ['surprise', 'The genre that surprised them', 'A type of book they did not expect to love.'], ['author', 'The author they discovered', 'A writer they will seek out again.'], ['unfinished', 'The book they could not finish', 'Honest record: what they set aside and why.'], ['moment', 'The reading moment of the year', 'A scene, a place, a feeling.']];
export const newBook = () => ({ id: uid('b'), title: '', author: '', type: 'Fiction', genre: 'Fiction', started: '', finished: iso(today()), pages: 0, rating: 0, takeaway: '', note: '', reread: false, format: 'Print', status: 'finished' });
export const booksOf = (l, y) => l.books.filter(b => yearOf(b.finished || b.started) === String(y));
export function readStats(books) {
  const fin = books.filter(b => b.status !== 'reading' && b.status !== 'dropped'), pages = fin.reduce((t, b) => t + (+b.pages || 0), 0), rated = fin.filter(b => b.rating);
  const gen = {}; fin.forEach(b => gen[b.genre] = (gen[b.genre] || 0) + 1);
  const monthly = Array(12).fill(0); fin.forEach(b => { if (b.finished) monthly[parse(b.finished).getMonth()]++; });
  return { n: fin.length, pages, avgLen: fin.length ? Math.round(pages / fin.length) : 0, completion: books.length ? Math.round(100 * fin.length / books.length) : 0, avg: rated.length ? r1(mean(rated.map(b => b.rating))) : 0, five: fin.filter(b => b.rating === 5).length, longest: Math.max(0, ...fin.map(b => +b.pages || 0)), gen, monthly, reading: books.filter(b => b.status === 'reading').length, dropped: books.filter(b => b.status === 'dropped').length, fic: fin.filter(b => ['Fiction', 'Graphic Novel', 'Short Stories'].includes(b.type)).length };
}
export const genreStats = (books, g) => { const x = books.filter(b => b.genre === g && b.status !== 'reading' && b.status !== 'dropped'), r = x.filter(b => b.rating); return { n: x.length, avg: r.length ? r1(mean(r.map(b => b.rating))) : 0, fav: [...x].sort((a, b) => (b.rating || 0) - (a.rating || 0))[0] }; };
export function authorStats(books) { const m = {}; books.filter(b => b.author).forEach(b => { (m[b.author] = m[b.author] || []).push(b); }); return Object.entries(m).map(([a, bs]) => ({ author: a, n: bs.length, avg: r1(mean(bs.filter(b => b.rating).map(b => b.rating))), best: [...bs].sort((x, y) => (y.rating || 0) - (x.rating || 0))[0], genre: bs[0].genre })).sort((a, b) => b.n - a.n || b.avg - a.avg); }
export function readingSeasons(books) { const m = Array(12).fill(0); books.forEach(b => { if (b.finished) m[parse(b.finished).getMonth()]++; }); const low = m.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0])[0], hi = m.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0])[0]; return { m, low: low[1], hi: hi[1], any: books.length >= 6 }; }
export function readingSummary(child, y, books, st) { const top = [...books].filter(b => b.rating === 5).slice(0, 3).map(b => b.title).join(', '), fg = Object.entries(st.gen).sort((a, b) => b[1] - a[1])[0]; return `${child.name.split(' ')[0]}'s ${y} in reading: ${st.n} books, ${st.pages.toLocaleString()} pages, average rating ${st.avg || 'n/a'}.${fg ? ` Most-read genre: ${fg[0]} (${fg[1]}).` : ''}${top ? ` Five-star reads: ${top}.` : ''}`; }

/* ---------- Enrichment ---------- */
export const ENRICH_CATS = [['Extra Reading', 'book', 'sci'], ['Online Courses', 'rocket', 'tech'], ['Museum & Cultural', 'home', 'visual'], ['Home Experiments', 'bulb', 'sci'], ['Coding & Technology', 'command', 'tech'], ['Academic Clubs', 'users', 'social'], ['Documentary & Film', 'eye', 'nature'], ['Creative Academic Work', 'edit', 'lang'], ['Music & Performance', 'music', 'music'], ['Competitions & Awards', 'trophy', 'maths']];
export const ENRICH_SUBJECTS = ['Maths', 'English & Writing', 'Science', 'History', 'Geography', 'Computing', 'Art & Design', 'Music', 'Languages', 'Philosophy', 'Critical Thinking', 'General Knowledge', 'STEM', 'Other'];
export const SUBJECT_DOMAIN = { Maths: 'maths', 'English & Writing': 'lang', Science: 'sci', History: 'lang', Geography: 'nature', Computing: 'tech', 'Art & Design': 'visual', Music: 'music', Languages: 'lang', Philosophy: 'maths', 'Critical Thinking': 'maths', 'General Knowledge': 'sci', STEM: 'tech' };
export const SKILLS = ['Critical Thinking & Analysis', 'Research & Investigation', 'Communication & Presentation', 'Mathematical Reasoning', 'Scientific Literacy', 'Creative & Artistic Expression', 'Digital & Coding Literacy', 'Historical & Cultural Awareness', 'Language & Literacy', 'Leadership & Collaboration', 'Self-Direction & Curiosity', 'Problem Solving & Innovation'];
export const ENRICH_HIGH = [['proud', 'The activity I am most proud of this year', 'Describe it, why you chose it and what it produced.'], ['book', 'The book that changed how I think about something', 'Title, author and the idea that shifted your perspective.'], ['outside', 'The most significant thing I learned outside school', 'One piece of knowledge or skill school did not give.'], ['skill', 'The skill I developed most strongly', 'Name it and the activities that built it.'], ['surprise', 'The experience that surprised me most', 'A museum, performance, documentary or outing.'], ['question', 'The question this year has given me', 'The big unanswered question my enrichment opened.'], ['words', 'Three words that describe my intellectual interests', 'Genuine interests, not school subjects.'], ['next', 'What I want to explore next year', 'Courses, books, visits, clubs, experiments.']];
export const newEnrich = () => ({ id: uid('en'), title: '', date: iso(today()), cat: ENRICH_CATS[0][0], subject: 'Science', hours: 1, rating: 0, learned: '', skills: [], reflection: '' });
export const termKeyOf = d => { const m = parse(d).getMonth(); return m >= 8 ? 'Autumn' : m <= 2 ? 'Spring' : 'Summer'; };
export function enrichStats(items) {
  const cat = Object.fromEntries(ENRICH_CATS.map(c => [c[0], { n: 0, h: 0 }])); let h = 0; const skills = Object.fromEntries(SKILLS.map(s => [s, { Autumn: 0, Spring: 0, Summer: 0, n: 0 }])), monthly = Array(12).fill(0);
  items.forEach(i => { h += +i.hours || 0; if (cat[i.cat]) { cat[i.cat].n++; cat[i.cat].h += +i.hours || 0; } if (i.date) monthly[parse(i.date).getMonth()] += +i.hours || 0; (i.skills || []).forEach(s => { if (skills[s]) { skills[s][termKeyOf(i.date)]++; skills[s].n++; } }); });
  const t = today(), thisMonth = items.filter(i => i.date && parse(i.date).getMonth() === t.getMonth() && parse(i.date).getFullYear() === t.getFullYear()).length;
  return { n: items.length, h: r1(h), cat, skills, monthly: monthly.map(r1), cats: Object.values(cat).filter(c => c.n).length, reflected: items.filter(i => i.reflection).length, five: items.filter(i => i.rating === 5).length, thisMonth };
}
export function alignment(items, top3) { // share of enrichment hours falling in the child's top interest domains
  const byDom = {}; let tot = 0; items.forEach(i => { const d = SUBJECT_DOMAIN[i.subject] || (ENRICH_CATS.find(c => c[0] === i.cat) || [])[2]; if (!d) return; byDom[d] = (byDom[d] || 0) + (+i.hours || 0); tot += +i.hours || 0; });
  const inTop = top3.reduce((t, d) => t + (byDom[d] || 0), 0), gaps = top3.filter(d => !(byDom[d] > 0));
  return { byDom, tot, inTop, share: tot ? Math.round(100 * inTop / tot) : 0, gaps };
}

/* ---------- Mentors ---------- */
export const MENTOR_CATS = ['Music / instrument', 'Sport / physical', 'Drama / performance', 'Visual arts', 'Academic / subject', 'Coding / technology', 'Dance', 'Wellbeing / life skills', 'Business / enterprise', 'Science / research', 'Debate / public speaking', 'Other'];
export const MSTATUS = [['active', 'Active'], ['hold', 'On hold'], ['ended-pos', 'Ended: positive'], ['ended-out', 'Ended: outgrown'], ['ended-other', 'Ended: other']];
export const QUALITY = ['Not working', 'Developing', 'Good', 'Strong', 'Exceptional'];
export const newMentor = () => ({ id: uid('mn'), name: '', discipline: '', cat: MENTOR_CATS[0], role: '', org: '', contact: '', started: iso(today()), began: '', qual: '', rate: '', teaches: '', noticed: '', feedback: '', sentence: '', status: 'active', quality: [], legacy: { gave: '', said: '', sentence: '' }, rating: 0 });
export const mentorTrend = m => { const q = (m.quality || []).map(x => x.score); if (q.length < 2) return 'new'; const d = q[q.length - 1] - q[q.length - 2]; return d < 0 ? 'down' : d > 0 ? 'up' : 'flat'; };
export const mentorScore = m => (m.quality || []).length ? m.quality[m.quality.length - 1].score : m.rating || 0;
export const mentorYears = m => Math.max(0, r1((today() - parse(m.started)) / 3.156e10));
export function mentorFlags(m) { const f = [], q = (m.quality || []).map(x => x.score); if (m.status === 'active') { if (q.length >= 2 && q[q.length - 1] < q[q.length - 2]) f.push('Relationship rating is declining: has the child outgrown this mentor?'); if (q.length >= 3 && q.slice(-3).every(x => x <= 2)) f.push('Rated 2 or below three times running: consider a change.'); if (!q.length) f.push('No quarterly rating yet.'); if (!m.sentence) f.push('The sentence they said that stayed has not been captured.'); } else if (m.status.startsWith('ended') && !m.legacy.gave) f.push('Relationship ended: complete the legacy note.'); return f; }

/* ---------- Competition & performance ---------- */
export const PERF_LEVELS = ['Club / class', 'School', 'Local / regional', 'National', 'International', 'Exam / grade'];
export const VS_PB = ['PB', 'Season best', 'Matched PB', 'Below PB', 'First attempt', 'N/A'];
export const FLAGS = ['Breakthrough performance', 'Best competition result to date', 'Exceptional handling of loss', 'Plateau: needs attention', 'Injury or illness affected', 'Review recommended', 'Notable growth'];
export const PB_CATS = ['Music (ABRSM score)', 'Swim time', 'Chess Elo', 'Debate round', 'Sprint time', 'Drama role', 'Art award', 'Academic score', 'Other'];
export const PREP_FOCUS = ['Technical skills', 'Fitness / stamina', 'Mental preparation', 'Tactics / strategy', 'Full run-through', 'Mock event', 'Recovery', 'Material review'];
export const MINDSETS = ['Focused', 'Confident', 'Anxious', 'Tired', 'Distracted', 'Motivated'];
export const JOURNAL = [['before', 'Before the event', 'How were you feeling? What were you thinking about? Any worries or excitement?'], ['moment', 'In the moment', 'What was it like while it was happening? When did you feel in the zone, or lose it?'], ['after', 'Immediately after', 'The first feeling when it finished. Write it as it was, not as it should be.'], ['next', 'The reflection (24 hours later)', 'With a night\'s sleep: what do you notice now that you could not see then?'], ['lesson', 'The lesson', 'What is the one thing you will take from this into the next event?'], ['proud', 'What I am most proud of', 'Something about how you prepared, tried or behaved, whatever the result.']];
export const PATTERN_Q = [['peak', 'Peak performance conditions', 'What was true before, during and around your best events?'], ['anxiety', 'Pre-performance anxiety', 'When does it show up, how strong, and what helps?'], ['pressure', 'Performance under pressure', 'How do you perform when it matters most?'], ['loss', 'Loss and setback processing', 'How do you respond after a disappointing result?'], ['improve', 'Improvement rate', 'What has changed over the year? Where are you faster or steadier?'], ['correl', 'Preparation and performance', 'What does your data say about whether preparation changes results?'], ['language', 'Emotional language development', 'Can you name feelings more precisely than a year ago?'], ['focus', 'Top 3 focus areas for next year', 'The three things that would improve the next 20 events most.']];
export const newEvent = () => ({ id: uid('ev'), name: '', discipline: '', date: iso(today()), level: PERF_LEVELS[1], venue: '', prep: 3, anxiety: 3, confidence: 3, result: '', outcome: 3, vsPb: 'N/A', well: '', different: '', emotion: '', coach: '', improve: '', flag: '', journal: {}, upcoming: false });
export const perfStats = l => { const e = l.events.filter(x => !x.upcoming), y = today().getFullYear(); return { n: e.length, pbs: e.filter(x => x.vsPb === 'PB').length, firsts: e.filter(x => /^1st\b|first place|gold|winner|distinction/i.test(x.result)).length, thisYear: e.filter(x => x.date.startsWith(y)).length, disc: new Set(e.map(x => x.discipline).filter(Boolean)).size, avgPrep: e.length ? r1(mean(e.map(x => x.prep))) : 0 }; };
export function correlation(xs, ys) { const n = xs.length; if (n < 3) return null; const mx = mean(xs), my = mean(ys); let nu = 0, dx = 0, dy = 0; xs.forEach((x, i) => { nu += (x - mx) * (ys[i] - my); dx += (x - mx) ** 2; dy += (ys[i] - my) ** 2; }); return dx && dy ? nu / Math.sqrt(dx * dy) : null; }
export function perfInsights(l) {
  const e = l.events.filter(x => !x.upcoming).sort((a, b) => a.date.localeCompare(b.date)), out = []; if (e.length < 4) return { out: [{ tone: 'blue', t: 'Keep logging', d: `Patterns appear after about 20 events. You have ${e.length} so far.` }], r: null, e };
  const r = correlation(e.map(x => x.prep), e.map(x => x.outcome));
  if (r != null) out.push(r > .45 ? { tone: 'green', t: 'Preparation pays off', d: `Preparation and results move together (r = ${r.toFixed(2)}). Investing more in preparation is likely to change outcomes.` } : r < .15 ? { tone: 'amber', t: 'Results are not tracking preparation', d: `Correlation is weak (r = ${r.toFixed(2)}). Look at nerves, event type or how preparation time is used.` } : { tone: 'blue', t: 'Some link between preparation and results', d: `r = ${r.toFixed(2)}. Preparation helps, but other factors matter too.` });
  const hi = e.filter(x => x.anxiety >= 4), lo = e.filter(x => x.anxiety <= 2); if (hi.length >= 2 && lo.length >= 2) { const a = mean(hi.map(x => x.outcome)), b = mean(lo.map(x => x.outcome)); out.push(a < b - .5 ? { tone: 'amber', t: 'High anxiety lowers results', d: `Average outcome ${r1(a)}/5 when anxiety is high versus ${r1(b)}/5 when low. A pre-performance routine is the next lever.` } : { tone: 'green', t: 'Copes well with nerves', d: `Results hold up when anxiety is high (${r1(a)}/5 vs ${r1(b)}/5).` }); }
  const d = {}; e.forEach(x => { if (x.discipline) (d[x.discipline] = d[x.discipline] || []).push(x.outcome); }); const bd = Object.entries(d).filter(([, v]) => v.length >= 2).sort((a, b) => mean(b[1]) - mean(a[1]))[0]; if (bd) out.push({ tone: 'blue', t: `Strongest discipline: ${bd[0]}`, d: `Average outcome ${r1(mean(bd[1]))}/5 across ${bd[1].length} events.` });
  const half = Math.floor(e.length / 2), a1 = mean(e.slice(0, half).map(x => x.outcome)), a2 = mean(e.slice(half).map(x => x.outcome)); out.push(a2 > a1 + .3 ? { tone: 'green', t: 'Improving over time', d: `Recent outcomes average ${r1(a2)}/5 against ${r1(a1)}/5 earlier.` } : a2 < a1 - .3 ? { tone: 'amber', t: 'Plateau or dip', d: `Recent outcomes ${r1(a2)}/5 versus ${r1(a1)}/5 earlier. Review with the coach.` } : { tone: 'blue', t: 'Steady performance', d: 'Outcomes are stable across the record.' });
  return { out, r, e };
}

/* ---------- Showcase ---------- */
export const SHOW_TYPES = ['Music recital', 'Concert / gig', 'Dance show', 'Drama / play', 'Debate / speaking', 'Art exhibition', 'Sports showcase', 'Talent show', 'Exam performance', 'Other'];
export const SESSION_TYPES = ['Technical practice', 'Section work', 'Full run-through', 'Mock performance', 'Coach lesson', 'Memorisation', 'Mental preparation', 'Performance for an audience', 'Rest / recovery'];
export const PRIORITY = [[1, 'Critical'], [2, 'High'], [3, 'Medium'], [4, 'Supporting']];
export const SHOW_PHASES = [{ id: 'foundation', name: 'Foundation', weeks: [12, 11, 10], color: '#F5781E' }, { id: 'building', name: 'Building', weeks: [9, 8, 7], color: '#F74C5E' }, { id: 'intensity', name: 'Intensity', weeks: [6, 5, 4], color: '#F52390' }, { id: 'polish', name: 'Polish & peak', weeks: [3, 2, 1], color: '#101013' }];
export const phaseOfWeek = w => SHOW_PHASES.find(p => p.weeks.includes(w));
const WEEKS = { 12: ['Honest start-line assessment', 'Measure the gap between now and event standard', 'Write down how you feel about the performance'], 11: ['Technical baseline', 'Slow, structured work on all material', 'Name the two hardest sections'], 10: ['Fix the two hardest sections', 'Targeted work on the hardest material', 'Practise a calm breathing routine'], 9: ['First full run-throughs', 'Run it from start to finish, even if rough', 'Notice where nerves rise'], 8: ['Midpoint: one clean run', 'One clean run from memory, no stopping', 'Write your confidence statement'], 7: ['Performance standard', 'Run at the quality and energy the event needs', 'Visualise the performance daily'], 6: ['Target remaining errors', 'Drill the specific errors left', 'Try your pre-performance routine'], 5: ['Perform for an audience', 'One full run for at least one person, no stopping', 'Debrief how it felt with an audience'], 4: ['Full mock performance', 'Costume on, timed, full conditions', 'Debrief within 24 hours'], 3: ['Polish and refine', 'No major changes, consolidation only', 'Practise the routine under mild pressure'], 2: ['Rest and daily run-throughs', 'One full run each day, plenty of sleep', 'Read your confidence statement'], 1: ['Event week: trust the preparation', 'Light runs, physical rest, routine rehearsal', 'Pack, plan travel, visualise success'] };
export const newShow = () => ({ id: uid('sh'), name: '', discipline: '', type: SHOW_TYPES[0], venue: '', date: iso(addDays(today(), 84)), time: '', duration: '', coach: '', level: PERF_LEVELS[1], audience: '', costume: '', recording: '', goals: { technical: '', personal: '', audience: '', growth: '' },
  weeks: Object.fromEntries(Object.entries(WEEKS).map(([w, [focus, skill, mental]]) => [w, { focus, skill, mental, milestone: '', ready: 0 }])), sessions: [], materials: [], mental: { excited: '', nervous: '', routine: '', confidence: '', recovery: '', visual: '', why: '', success: '' },
  equip: [['Costume and appearance', ['Performance outfit', 'Shoes', 'Hair and grooming']], ['Performance equipment', ['Instrument / props / materials', 'Spare strings, reeds or kit', 'Sheet music or notes']], ['Logistics and admin', ['Travel plan and timings', 'Tickets and passes', 'Permission or entry forms']], ['Day-of essentials', ['Water and snack', 'Warm-up clothing', 'Phone charged for recordings']]].flatMap(([c, xs]) => xs.map(t => ({ id: uid('q'), cat: c, text: t, status: 'todo' }))), readiness: { technical: 0, mental: 0, physical: 0, logistical: 0, overall: 0, notes: '' }, debrief: { well: '', different: '', prep: '', proud: '', next: '' } });
export const weekOfShow = (s, t = today()) => { const left = Math.ceil(diffDays(parse(s.date), t) / 7); return Math.min(12, Math.max(1, left)); };
export const showDays = s => diffDays(parse(s.date), today());
export function showStats(s) { const w = Object.values(s.weeks), r = w.filter(x => x.ready), mats = s.materials, mins = s.sessions.reduce((t, x) => t + (+x.mins || 0), 0); return { avgReady: r.length ? r1(mean(r.map(x => x.ready))) : 0, good: w.filter(x => x.ready >= 4).length, planned: w.filter(x => x.milestone || x.ready).length, sessions: s.sessions.length, hours: r1(mins / 60), mocks: s.sessions.filter(x => /mock|run-through|audience/i.test(x.type)).length, matReady: mats.length ? Math.round(100 * mats.filter(m => m.ready >= 4).length / mats.length) : 0, equipDone: s.equip.length ? Math.round(100 * s.equip.filter(q => q.status === 'done').length / s.equip.length) : 0 }; }
