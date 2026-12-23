// Turns the single-child sample into a family of four with years of history.
// personalise(): names, pronouns, interests. deepen(): older months, quarters and log entries so every chart has a long story.
import { uid } from '../lib/dom.js';
import { today, iso, addDays, parse, shiftMonth, curMonthKey, quarterOf, quarterKey } from '../lib/dates.js';

export const FAMILY = [
  { first: 'Kayode', last: 'Okafor', photo: 'img/kids/kayode.jpg', dob: [13, 4, 12], boy: true, years: 3.5, lift: 0.5, mk: 1.04, seed: 11, drop: 0, cat: { acad: 1, soc: 1, creat: -1, phys: -1, indep: 1 }, year: 'Year 9', school: 'Riverside Academy', exam: 'Year 9 Mock Exams', inst: 'Piano', mentor: 'Mr Adeyemi', book: 'Percy Jackson', sport: 'Football' },
  { first: 'Ife', last: 'Okafor', photo: 'img/kids/ife.jpg', dob: [11, 6, 3], boy: false, years: 3, lift: 0.2, mk: 1.02, seed: 23, drop: 0.1, cat: { phys: 1, creat: 1, acad: -1, indep: -1, conf: 1 }, year: 'Year 7', school: 'Riverside Academy', exam: 'Year 7 Mock Exams', inst: 'Violin', mentor: 'Mr Bello', book: 'Wonder', sport: 'Netball' },
  { first: 'Mara', last: 'Okafor', photo: 'img/kids/mara.jpg', dob: null, boy: false, years: 3, lift: 0, mk: 1, seed: 7, drop: 0.2, cat: {} },
  { first: 'Temi', last: 'Okafor', photo: 'img/kids/temi.jpg', dob: [5, 2, 9], boy: false, years: 1.6, lift: -0.4, mk: .9, seed: 41, drop: 0.4, cat: { creat: 1, emo: -1, indep: -1, acad: -1, fam: 1, soc: 1 }, year: 'Reception', school: 'Riverside Primary', exam: 'Reception Class Show', inst: 'Recorder', mentor: 'Mrs Kane', book: 'Dear Zoo', sport: 'Swimming' },
];

export function personalise(d, p) {
  if (p.first === 'Mara') return d;
  let s = JSON.stringify(d);
  const R = (a, b) => { s = s.split(a).join(b); };
  R('Mara', p.first);
  if (p.boy) {
    s = s.replace(/\bshe\b/g, 'he').replace(/\bShe\b/g, 'He').replace(/\bherself\b/g, 'himself').replace(/\bhers\b/g, 'his')
      .replace(/\bher\b(?=\s+(?!to\b|a\b|an\b|the\b|up\b|in\b|on\b|about\b|that\b|how\b|feel\b|know\b|with\b|at\b|for\b|and\b|so\b|if\b|not\b|do\b|be\b))/g, 'his').replace(/\bher\b/g, 'him');
  }
  R('Secondary School Entrance Exam', p.exam); R('Preparing for the move to secondary school', `Settling into ${p.year}`); R('Year 5', p.year); R('Riverside Primary', p.school);
  R('Guitar', p.inst); R('guitar', p.inst.toLowerCase()); R('Ms Ruiz', p.mentor); R('Matilda', p.book);
  const o = JSON.parse(s), a = o.academic;
  if (a && Array.isArray(a.entries)) {
    const hash = str => [...str].reduce((t, c) => (t * 31 + c.charCodeAt(0)) >>> 0, p.seed || 1);
    if (p.first === 'Temi') { a.entries = []; a.exams = []; a.meetings = []; if (a.homework) a.homework.weeks = {}; if (a.projects) a.projects = []; }   // age 5: no formal grades yet
    else a.entries.forEach(e => { if (e.max > 0 && typeof e.marks === 'number') { const j = (hash(String(e.subject)) % 15) - 7; e.marks = Math.max(Math.round(e.max * .35), Math.min(e.max, Math.round(e.marks * (p.mk || 1) + j * e.max / 100))); } });
  }
  return o;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const RATE = new Set(['rating', 'score', 'mood', 'ct', 'evid', 'diff', 'sev', 'conf', 'quality', 'health', 'depth', 'ret', 'prep', 'star', 'stars', 'expr', 'enjoy']);
const AMT = new Set(['hours', 'mins', 'revenue', 'costs', 'amount', 'allowance', 'chores', 'save', 'give', 'spend', 'pages', 'cost', 'people']);
const WHITE = {
  learning: ['book.entries', 'week.entries', 'debate.entries', 'docs.viewing', 'podcast.episodes', 'dive.reading', 'gk.scores', 'awards.awards'],
  cognitive: ['ctread.log', 'curiosity.entries', 'problem.log', 'memory.sessions', 'science.experiments'],
  routine: ['incident.incidents', 'praise.daily', 'meeting.meetings'],
  nutrition: ['supps.costs'],
  social: ['group.projects', 'peer.entries', 'skills.practice', 'leadership.mentoring'],
  character: ['virtue.weeks', 'virtue.sunday', 'gratitude.daily', 'gratitude.weekly', 'kindness.acts', 'service.log', 'integrity.entries'],
  finance: ['allowance.weeks', 'hustle.log', 'fund.contributions', 'wants.audit'],
  talents: ['auditions.log', 'performances.log', 'wall.log', 'showcase.sessions'],
  spiritual: ['community.gatherings', 'wonder.awe', 'wonder.mindful', 'family.giving'],
  review: ['weekly.weeks', 'monthly.months'],
};

export function deepen(d, p, rnd) {
  const t = today(), dob = p.dobISO, minDate = iso(addDays(parse(dob), 365 * 3)), horizon = Math.round(p.years * 365);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shiftStr = (v, n) => DATE.test(v) ? iso(addDays(parse(v), -n)) : v;
  const vary = (k, v, it, j) => {
    const isStr = typeof v === 'string', x = parseFloat(v); if (isNaN(x)) return v;
    let nv;
    if (RATE.has(k)) { const top = x > 5 ? 10 : 5; nv = clamp(Math.round(x + p.lift + (rnd() * 2 - 1) - j * 0.18), 1, Math.max(top, x)); }
    else if (AMT.has(k)) nv = Math.round(x * (0.7 + rnd() * 0.45 - j * 0.02) * 100) / 100;
    else return v;
    return isStr ? String(nv) : nv;
  };
  const cloneItem = (it, off, j) => {
    const c = {};
    for (const [k, v] of Object.entries(it)) {
      if (k === 'id') c.id = uid('z'); else if (typeof v === 'string' && DATE.test(v)) c[k] = shiftStr(v, off);
      else if (v && typeof v === 'object') c[k] = JSON.parse(JSON.stringify(v)); else c[k] = (typeof v === 'number' || typeof v === 'string') ? vary(k, v, it, j) : v;
    }
    return c;
  };
  const dk = it => ['date', 'week', 'from', 'start'].find(k => typeof it[k] === 'string' && DATE.test(it[k]));
  // Log entries: older copies spread back through the years of use, slightly lower scores the further back.
  Object.entries(WHITE).forEach(([mod, list]) => list.forEach(path => {
    const [j, c] = path.split('.'), col = (((d[mod] || {}).journals || {})[j] || {}).cols; if (!col || !Array.isArray(col[c]) || !col[c].length) return;
    const base = [...col[c]], weekly = path === 'weekly.weeks', reps = weekly ? Math.min(Math.round(p.years * 20), 70) : Math.max(1, Math.min(Math.round(p.years * 1.6), 5));
    const out = [];
    for (let r = 1; r <= reps; r++) base.forEach((it, i) => {
      const k = dk(it); if (!k) return; const off = weekly ? 7 * (r * base.length + i) : Math.round((r * (horizon / (reps + 1))) / 7) * 7 + 7 * i;
      if (off > horizon || rnd() < p.drop) return; const nd = shiftStr(it[k], off); if (nd < minDate) return; out.push(cloneItem(it, off, r));
    });
    col[c].push(...out);
    if (!weekly) col[c].forEach(it => { const k = dk(it); if (k && k === 'date' && rnd() < .7) { const nd = shiftStr(it[k], Math.round(rnd() * 12 - 6)); if (nd < iso(addDays(t, 1)) && nd >= minDate) it[k] = nd; } });
  }));
  // Quarterly reviews back through the years.
  const Q = (((d.review || {}).journals || {}).quarterly || {}).cols;
  if (Q && Q.quarters && Q.quarters.length) {
    const base = Q.quarters.slice(-1)[0], n = Math.min(Math.floor(p.years * 4), 12);
    for (let i = 1; i <= n; i++) { const off = 91 * i, nd = iso(addDays(parse(base.date), -off)); if (nd < minDate) break; const q = cloneItem(base, off, i), dt = parse(nd); q.q = 'Q' + quarterOf(dt); q.year = dt.getFullYear(); q.date = nd; Q.quarters.unshift(q); }
  }
  if (Q && Q.quarters) Q.quarters.forEach(q => { Object.entries(p.cat || {}).forEach(([k, v]) => { const f = 'r' + k; if (q[f] != null) q[f] = String(clamp(Math.round(+q[f] + v + (rnd() * 1.2 - .6)), 1, 5)); }); q.overall = clamp(Math.round(+q.overall + p.lift * 2 + (rnd() * 1.6 - .8)), 3, 10); });
  // Goals month by month, improving over time.
  const mk0 = curMonthKey(), closed = Object.keys(d.monthly).filter(k => k < mk0).sort(), months = Math.round(p.years * 12);
  for (let k = -(closed.length + 1); k >= -months; k--) {
    const mk = shiftMonth(mk0, k); if (d.monthly[mk] || mk + '-01' < minDate) continue; const src = d.monthly[closed[Math.floor(rnd() * closed.length)]], prog = 1 - (-k / months) * 0.45;
    d.monthly[mk] = { ...JSON.parse(JSON.stringify(src)), goals: src.goals.map(g => { const r = rnd(); return { ...g, id: uid('g'), status: r < 0.55 * prog + 0.1 + p.lift * 0.05 ? 'complete' : r < 0.82 ? 'progress' : rnd() < .5 ? 'missed' : 'notstarted' }; }) };
  }
  // Habits for earlier months.
  const hk = Object.keys(d.habits).sort(), hsrc = d.habits[hk[0]];
  for (let k = -2; k >= -Math.min(months, 18); k--) { const mk = shiftMonth(mk0, k); if (d.habits[mk]) continue; const ticks = {}; hsrc.selected.forEach((s, si) => { ticks[s.id] = []; const pr = clamp([.85, .7, .75, .55, .6, .5, .65, .4][si % 8] * (1 - (-k) * 0.015) + p.lift * 0.04, .15, .95); for (let dd = 1; dd <= 28; dd++) if (rnd() < pr) ticks[s.id].push(dd); }); d.habits[mk] = { ...JSON.parse(JSON.stringify(hsrc)), ticks }; }
  // Earlier annual plans and sprints.
  const y0 = t.getFullYear(), ann = d.annual[y0];
  for (let i = 1; i <= Math.floor(p.years); i++) { const y = y0 - i; if (!d.annual[y] && ann) { const a = JSON.parse(JSON.stringify(ann)); Object.values(a.areas).forEach(ar => (ar.goals || []).forEach(g => (g.q || []).forEach(q => { q.status = rnd() < .7 ? 'done' : 'partial'; }))); d.annual[y] = a; } }
  const sk = Object.keys(d.sprints)[0], sp = d.sprints[sk];
  if (sp) for (let i = 1; i <= Math.min(Math.floor(p.years * 4), 8); i++) { const dt = addDays(parse(sp.start), -91 * i), key = quarterKey(dt.getFullYear(), quarterOf(dt)); if (d.sprints[key]) continue; d.sprints[key] = { ...JSON.parse(JSON.stringify(sp)), start: iso(dt), end: iso(addDays(dt, 90)), theme: ['The quarter of small wins', 'A steady term', 'Finding a rhythm', 'Stretching a little further'][i % 4], checkins: Object.fromEntries(Object.entries(sp.checkins).map(([w, c]) => [w, { ...c, done: true }])) }; }
  return d;
}
