import { h, icon, pageHead, bindText, seg, callout, emptyState, toast, field, selectEl, uid, confirmBox, touch } from '../../lib/dom.js';
import { line, bars, sparkline } from '../../lib/charts.js';
import { today, iso, parse, fmt, diffDays } from '../../lib/dates.js';
import { stat, sectionCard, featureLayout } from '../goal-planning/common.js';
import { acad, COMPONENTS, BANDS, GROUPS, band, r1, subjectStats, alertOf, LEVELS, trendOf, patterns, termSummary, allTerms, curTerm, termOf, entryPct, previousTermAvg } from './model.js';

const ARROW = d => d == null ? h('span', { class: 'trend flat' }, '·') : Math.abs(d) < 1 ? h('span', { class: 'trend flat' }, icon('arrowR', 14), 'steady') : d > 0 ? h('span', { class: 'trend up' }, icon('arrowR', 14, 'rot-up'), '+' + r1(d)) : h('span', { class: 'trend down' }, icon('arrowR', 14, 'rot-down'), r1(d));
const pill = lv => h('span', { class: 'badge ' + LEVELS[lv].tone }, h('span', { class: 'pip' }), LEVELS[lv].label);
const gradeBadge = p => { if (p == null) return h('span', { class: 'muted' }, '·'); const b = band(p); return h('span', { class: 'grade-chip g-' + b.letter }, b.letter); };
const TYPE_LABEL = Object.fromEntries(COMPONENTS.map(c => [c.id, c.label]));

export function render(ctx) {
  const a = acad(ctx.data), [sec = 'overview', arg] = ctx.parts;
  const save = () => { ctx.store.save(); ctx.rerender(); };
  const flagged = a.subjects.filter(s => ['red', 'amber'].includes(alertOf(s, subjectStats(a, s.id, curTerm().key)).level)).length;
  const steps = [{ id: 'overview', label: 'Dashboard', group: 'Track', state: '' }, { id: 'log', label: 'Log grades', state: '' }, { id: 'alerts', label: 'Alerts & patterns', state: '', badge: flagged || null },
    { id: 'history', label: 'Term history', group: 'Review', state: '' }, { id: 'setup', label: 'Subjects & weighting', group: 'Configure', state: a.entries.length ? 'done' : 0 }];
  a.subjects.length && steps.splice(3, 0, { id: 'subject', label: 'Subject detail', state: '' });
  const view = { overview, log, subject, alerts, history, setup }[sec] || overview;
  return h('div', null, pageHead({ eyebrow: 'Academic Command Center · Grade Tracker', title: 'Grade Tracker', sub: 'The master academic record. Updated weekly, it fills the 50 weeks between school reports with real intelligence about every subject.', actions: [h('a', { class: 'btn gold', href: '#/academic/grades/log' }, icon('plus', 16), 'Log a grade')] }),
    featureLayout({ base: 'academic/grades', steps: steps.map(s => s.id === 'subject' ? { ...s, id: 'subject/' + (arg || a.subjects[0].id) } : s), current: sec === 'subject' ? 'subject/' + (arg || a.subjects[0].id) : sec, content: view(ctx, a, save, arg) }));
}

function overview(ctx, a) {
  const t = curTerm(), sum = termSummary(a, t.key), prevKey = allTerms(a).filter(x => x.order < t.order).at(-1);
  const prevSum = prevKey ? termSummary(a, prevKey.key) : null;
  const lv = { green: 0, amber: 0, red: 0 }; a.subjects.forEach(s => { const l = alertOf(s, subjectStats(a, s.id, t.key)).level; if (lv[l] != null) lv[l]++; });
  const pats = patterns(a).filter(p => p.tone !== 'green').slice(0, 3);
  const entriesThis = a.entries.filter(e => termOf(e.date).key === t.key);
  const last = [...a.entries].sort((x, y) => y.date.localeCompare(x.date))[0];
  if (!a.entries.length) return h('div', { class: 'card' }, emptyState('activity', 'Log the first grade', 'Every subject is already set up. Enter any graded work from this week and the dashboard, trends and alerts build themselves.', h('a', { class: 'btn gold', href: '#/academic/grades/log' }, icon('plus', 16), 'Log a grade')));
  const groups = GROUPS.map(g => ({ g, subs: a.subjects.filter(s => s.group === g) })).filter(x => x.subs.length);
  return h('div', { class: 'stack-lg' },
    h('div', { class: 'grid g4' },
      stat('Term average', sum.overall != null ? r1(sum.overall) + '%' : '·', prevSum && prevSum.overall != null ? `${r1(sum.overall - prevSum.overall) >= 0 ? '+' : ''}${r1(sum.overall - prevSum.overall)} vs ${prevKey.name}` : t.label, 'activity'),
      stat('GPA equivalent', sum.gpa != null ? r1(sum.gpa) : '·', sum.overall != null ? band(sum.overall).name : '', 'trophy'),
      stat('Subject status', h('span', null, h('span', { class: 'sv green' }, lv.green), h('span', { class: 'sv amber' }, lv.amber), h('span', { class: 'sv red' }, lv.red)), 'on track · monitor · intervene', 'flag'),
      stat('Grades logged', entriesThis.length, last ? `Last: ${fmt(parse(last.date))}` : '', 'edit')),
    pats.length ? h('div', { class: 'stack-sm' }, pats.map(p => h('a', { href: p.sid ? `#/academic/grades/subject/${p.sid}` : '#/academic/grades/alerts' }, callout(p.tone, p.tone === 'red' ? 'flame' : 'zap', p.kind + ': ' + p.title, p.action)))) : null,
    ...groups.map(({ g, subs }) => h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', null, g), h('span', { class: 'sub' }, `${subs.length} subject${subs.length > 1 ? 's' : ''}`)),
      h('div', { class: 'gt' }, h('div', { class: 'gt-row gt-h' }, h('div', null, 'Subject'), h('div', null, 'Trend'), h('div', null, 'Average'), h('div', null, 'vs last term'), h('div', null, 'Target'), h('div', null, 'Status')),
        subs.map(sub => { const st = subjectStats(a, sub.id, t.key), al = alertOf(sub, st), tr = trendOf(a, sub.id);
          return h('a', { class: 'gt-row lv-' + al.level, href: `#/academic/grades/subject/${sub.id}` },
            h('div', null, h('div', { class: 'strong' }, sub.name), h('div', { class: 'tiny muted' }, sub.teacher || `${st.count} grade${st.count === 1 ? '' : 's'}`)),
            h('div', null, st.series.length > 1 ? sparkline(st.series.slice(-10), { w: 110, h: 30, fit: true, color: al.level === 'red' ? '#F52390' : '#F5781E' }) : h('span', { class: 'faint tiny' }, 'needs 2+ grades')),
            h('div', { class: 'gt-avg' }, st.overall != null ? h('b', null, r1(st.overall) + '%') : h('span', { class: 'muted' }, '·'), gradeBadge(st.overall)),
            h('div', null, ARROW(tr.delta)), h('div', { class: 'small' }, (sub.target || '·') + (sub.target ? '%' : '')), h('div', { title: al.why }, pill(al.level)));
        })))));
}

function log(ctx, a, save) {
  const f = ctx.store.state.gradeForm || (ctx.store.state.gradeForm = { subject: a.subjects[0].id, type: 'assignment', title: '', date: iso(today()), marks: '', max: 100, unverified: false });
  if (!a.subjects.find(s => s.id === f.subject)) f.subject = a.subjects[0].id;
  const sorted = [...a.entries].sort((x, y) => y.date.localeCompare(x.date) || 0).slice(0, 40);
  const add = () => {
    if (f.marks === '' || !(Number(f.max) > 0)) { toast('Enter the marks and the maximum', 'info'); return; }
    a.entries.push({ id: uid('e'), subject: f.subject, type: f.type, title: f.title.trim() || TYPE_LABEL[f.type], date: f.date, marks: Number(f.marks), max: Number(f.max), unverified: f.unverified });
    const sub = a.subjects.find(s => s.id === f.subject); f.title = ''; f.marks = ''; ctx.store.save();
    const al = alertOf(sub, subjectStats(a, sub.id, curTerm().key)); toast(al.level === 'red' ? `Logged. ${sub.name} is now red, see Alerts` : al.level === 'amber' ? `Logged. ${sub.name} is in amber` : 'Grade logged'); ctx.rerender();
  };
  const pctLive = h('span', { class: 'badge gold' }, '·'); const upd = () => { const p = f.max > 0 && f.marks !== '' ? (f.marks / f.max) * 100 : null; pctLive.textContent = p == null ? '·' : r1(p) + '% · ' + band(p).letter; };
  upd();
  return h('div', { class: 'stack-lg' },
    sectionCard('Log a grade', 'Score and date are required. Logging takes under a minute.', h('div', { class: 'stack' },
      h('div', { class: 'grid g2' }, field('Subject', selectEl(a.subjects.map(s => ({ value: s.id, label: s.name })), f.subject, v => { f.subject = v; })), field('What kind of work?', seg({ options: COMPONENTS.map(c => ({ value: c.id, label: c.short === 'HW' ? 'Assignment' : c.label.replace(' exam', '').replace('Tests & quizzes', 'Test / quiz') })), value: f.type, onChange: v => { f.type = v; ctx.rerender(); } }))),
      h('div', { class: 'grid g4' }, field('Task name', h('input', { class: 'input', value: f.title, placeholder: 'e.g. Fractions test', oninput: e => f.title = e.target.value })), field('Date', h('input', { class: 'input', type: 'date', value: f.date, max: iso(today()), oninput: e => f.date = e.target.value })),
        field('Marks received', h('input', { class: 'input', type: 'number', min: 0, value: f.marks, oninput: e => { f.marks = e.target.value; upd(); } })), field('Out of', h('input', { class: 'input', type: 'number', min: 1, value: f.max, oninput: e => { f.max = e.target.value; upd(); } }))),
      h('div', { class: 'row between wrap' }, h('label', { class: 'row small' }, h('input', { type: 'checkbox', checked: f.unverified, onchange: e => f.unverified = e.target.checked }), 'Child reported it verbally and I have not seen the paper (unverified)'), h('div', { class: 'row' }, pctLive, h('button', { class: 'btn gold', onclick: add }, icon('plus', 16), 'Add grade')))), null),
    callout('gold', 'clock', 'The Sunday evening ritual', 'Ask calmly, "Can you show me what came back this week?" Enter every grade, check the alert column, then note any teacher feedback. Ten to fifteen minutes.'),
    sectionCard('Recent grades', `${a.entries.length} logged in total`, sorted.length ? h('div', { class: 'scroll-x' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Date', 'Subject', 'Task', 'Type', 'Score', '%', ''].map(x => h('th', null, x)))),
      h('tbody', null, sorted.map(e => { const sub = a.subjects.find(s => s.id === e.subject), p = entryPct(e); return h('tr', null, h('td', null, fmt(parse(e.date))), h('td', { class: 'strong' }, sub ? sub.name : '·'), h('td', null, e.title, e.unverified ? h('span', { class: 'badge amber', style: { marginLeft: '6px' } }, 'unverified') : null), h('td', { class: 'muted' }, TYPE_LABEL[e.type]), h('td', null, `${e.marks}/${e.max}`), h('td', null, gradeBadge(p), ' ', r1(p) + '%'), h('td', null, h('button', { class: 'btn ghost sm', 'aria-label': 'Delete', onclick: () => confirmBox('Delete this grade?', `${e.title} will be removed from the record.`, 'Delete', () => { a.entries = a.entries.filter(x => x.id !== e.id); save(); }, true) }, icon('trash', 14)))); })))) : h('div', { class: 'empty' }, h('p', null, 'No grades logged yet.'))));
}

function subject(ctx, a, save, arg) {
  const sub = a.subjects.find(s => s.id === arg) || a.subjects[0], t = curTerm(), st = subjectStats(a, sub.id, t.key), all = subjectStats(a, sub.id), al = alertOf(sub, st), tr = trendOf(a, sub.id);
  const prev = previousTermAvg(a, sub.id), comments = a.comments.filter(c => c.subject === sub.id).sort((x, y) => y.date.localeCompare(x.date));
  const nc = { text: '', date: iso(today()) };
  const num = (key, label, hint) => field(label, h('input', { class: 'input', type: 'number', min: 0, max: 100, value: sub[key] ?? '', onchange: e => { sub[key] = Number(e.target.value); save(); } }), hint);
  const planBox = ['amber', 'red'].includes(al.level) ? sectionCard(al.level === 'red' ? 'Intervention plan' : 'Monitoring plan', al.why, h('div', { class: 'stack' },
    h('ul', { class: 'plain-list' }, (al.level === 'red' ? ['Book a formal teacher meeting within five school days.', 'Review the full topic list and identify specific knowledge gaps.', 'Engage a specialist tutor if none is in place.', 'Write a support plan with weekly targets and a six-week review date.'] : ['Have a calm, judgment-free conversation about this subject.', 'Map which topics are dragging the average down.', 'Add 20 minutes of targeted practice a week.', 'Book a brief teacher check-in if amber lasts three weeks.']).map(x => h('li', null, x))),
    field('Our plan and next step', bindText(sub, 'action', { rows: 3, placeholder: 'What exactly will we do, by when?' })))) : null;
  return h('div', { class: 'stack-lg' },
    h('div', { class: 'row wrap' }, a.subjects.map(s => h('a', { class: 'pill-btn' + (s.id === sub.id ? ' on' : ''), href: `#/academic/grades/subject/${s.id}` }, s.name))),
    h('div', { class: 'grid g4' }, stat('Weighted average', st.overall != null ? r1(st.overall) + '%' : '·', st.overall != null ? `${band(st.overall).letter} · ${band(st.overall).name}` : 'no grades this term', 'activity'),
      stat('Status', pill(al.level), al.why, 'flag'), stat('Last term', prev ? r1(prev.avg) + '%' : '·', prev ? prev.term.label : 'no earlier term', 'clock'), stat('Target', (sub.target || '·') + (sub.target ? '%' : ''), st.overall != null && sub.target ? (st.overall >= sub.target ? 'Target met' : `${r1(sub.target - st.overall)} points to go`) : '', 'target')),
    planBox,
    h('div', { class: 'grid g2' },
      sectionCard('Trend', `${all.count} grade${all.count === 1 ? '' : 's'} across all terms`, all.series.length > 1 ? line({ values: all.series, labels: all.es.map(e => fmt(parse(e.date))), w: 520, h: 220, max: 100 }) : h('div', { class: 'empty' }, h('p', null, 'Log two or more grades to see the trend.'))),
      sectionCard('Components this term', 'Weighted by your school\'s ratio', h('div', { class: 'stack' }, COMPONENTS.map(c => { const v = st.comps[c.id]; return h('div', null, h('div', { class: 'row between small' }, h('span', { class: 'strong' }, c.label), h('span', { class: 'muted' }, `${a.weights[c.id]}% weight · ${v != null ? r1(v) + '%' : 'none yet'}`)), h('div', { class: 'progress thin' }, h('i', { style: { width: (v || 0) + '%' } }))); })))),
    h('div', { class: 'grid g2' },
      sectionCard('Teacher comments', 'Summarise in a sentence or two. Feedback that lives only in an email will disappear.', h('div', { class: 'stack' },
        h('div', { class: 'row' }, h('input', { class: 'input', placeholder: 'e.g. "Needs to show working on every question"', oninput: e => nc.text = e.target.value }), h('button', { class: 'btn primary', onclick: () => { if (!nc.text.trim()) return; a.comments.push({ id: uid('c'), subject: sub.id, date: nc.date, text: nc.text.trim() }); save(); } }, 'Add')),
        comments.length ? comments.map(c => h('div', { class: 'quote-row' }, h('div', null, h('div', { class: 'small' }, c.text), h('div', { class: 'tiny muted' }, fmt(parse(c.date), { day: 'numeric', month: 'short', year: 'numeric' }), c.source ? ' · from ' + c.source : '')), h('button', { class: 'btn ghost sm', onclick: () => { a.comments = a.comments.filter(x => x.id !== c.id); save(); } }, icon('trash', 14)))) : h('p', { class: 'muted small' }, 'No comments yet.'))),
      sectionCard('Thresholds for ' + sub.name, 'Set from your child\'s actual ability, not external standards.', h('div', { class: 'grid g2' }, num('threshold', 'Act below (red)', 'Amber starts within 10 points above'), num('target', 'Target grade', 'Shown against current average')))),
    sectionCard('Grades logged', null, st.es.length ? h('div', { class: 'scroll-x' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Date', 'Task', 'Type', 'Score', '%'].map(x => h('th', null, x)))), h('tbody', null, [...st.es].reverse().map(e => h('tr', null, h('td', null, fmt(parse(e.date))), h('td', { class: 'strong' }, e.title), h('td', { class: 'muted' }, TYPE_LABEL[e.type]), h('td', null, `${e.marks}/${e.max}`), h('td', null, gradeBadge(entryPct(e)), ' ', r1(entryPct(e)) + '%')))))) : h('div', { class: 'empty' }, h('p', null, 'Nothing logged this term yet.'))));
}

function alerts(ctx, a) {
  const t = curTerm(), rows = a.subjects.map(s => ({ s, al: alertOf(s, subjectStats(a, s.id, t.key)) })), pats = patterns(a);
  const order = { red: 0, amber: 1, green: 2, none: 3 }; rows.sort((x, y) => order[x.al.level] - order[y.al.level]);
  const col = (lv, title, items) => h('div', { class: 'alert-col ' + lv }, h('div', { class: 'strong' }, title), h('ul', { class: 'plain-list' }, items.map(x => h('li', null, x))));
  return h('div', { class: 'stack-lg' },
    h('div', { class: 'grid g3' },
      col('green', 'Green: on track', ['Continue the current level of support without adding pressure.', 'Keep the weekly logging ritual.', 'Name wins explicitly to your child.']),
      col('amber', 'Amber: monitor closely', ['Within 10 points of your threshold, or down two weeks in a row.', 'Have a judgment-free conversation and map the weak topics.', 'Book a teacher check-in if it lasts three weeks.']),
      col('red', 'Red: intervention required', ['Below your threshold, or a drop of more than 15 points.', 'Formal teacher meeting within five school days.', 'Support plan with weekly targets and a six-week review.'])),
    sectionCard('Subjects by status', 'Worst first', h('div', { class: 'stack-sm' }, rows.map(({ s, al }) => h('a', { class: 'alert-row lv-' + al.level, href: `#/academic/grades/subject/${s.id}` }, h('div', { class: 'grow' }, h('div', { class: 'strong' }, s.name), h('div', { class: 'tiny muted' }, al.why)), s.action ? h('span', { class: 'badge gold' }, 'plan written') : ['amber', 'red'].includes(al.level) ? h('span', { class: 'badge' }, 'no plan yet') : null, pill(al.level), icon('chevR', 14))))),
    sectionCard('Patterns detected', 'Never draw conclusions from one data point. A pattern is what needs a response.', pats.length ? h('div', { class: 'stack-sm' }, pats.map(p => callout(p.tone, p.tone === 'green' ? 'star' : p.tone === 'red' ? 'flame' : 'zap', `${p.kind}: ${p.title}`, p.action + (p.subjects ? ' (' + p.subjects.join(', ') + ')' : '')))) : h('p', { class: 'muted' }, 'No patterns yet. Patterns need at least three grades in a subject.')),
    sectionCard('When to involve specialists', null, h('div', { class: 'grid g2' }, h('div', null, h('div', { class: 'strong small' }, 'Red for four or more weeks'), h('p', { class: 'muted small' }, 'Consider an educational psychology assessment. Sustained failure after targeted support may point to something that tutoring alone cannot fix.')), h('div', null, h('div', { class: 'strong small' }, 'Several subjects falling together'), h('p', { class: 'muted small' }, 'Almost never academic. Look for friendship difficulty, home stress, poor sleep or anxiety, and talk to your child before booking any tutor.')))));
}

function history(ctx, a) {
  const terms = allTerms(a); if (a.entries.length < 2) return h('div', { class: 'card' }, emptyState('clock', 'History builds as you log', 'Once grades span more than one term you will see every subject side by side, with the direction of travel.'));
  const sums = terms.map(t => termSummary(a, t.key));
  const series = sums.map(s => s.overall).filter(v => v != null);
  const cur = a.subjects.map(s => ({ s, v: subjectStats(a, s.id, curTerm().key).overall })).filter(x => x.v != null);
  return h('div', { class: 'stack-lg' },
    sectionCard('Overall average by term', 'The child\'s full academic trajectory', series.length > 1 ? line({ values: series, labels: terms.filter((t, i) => sums[i].overall != null).map(t => t.label), w: 640, h: 220, max: 100, markEvery: 1 }) : h('p', { class: 'muted' }, 'One term logged so far.')),
    sectionCard('Subject by term', 'Weighted average per term, with change since the previous term', h('div', { class: 'scroll-x' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, h('th', null, 'Subject'), terms.map(t => h('th', null, t.label)), h('th', null, 'Change'))),
      h('tbody', null, a.subjects.map(s => { const vals = terms.map(t => subjectStats(a, s.id, t.key).overall), have = vals.filter(v => v != null); const d = have.length > 1 ? have.at(-1) - have.at(-2) : null;
        return h('tr', null, h('td', { class: 'strong' }, s.name), vals.map(v => h('td', null, v != null ? h('span', null, gradeBadge(v), ' ', r1(v) + '%') : h('span', { class: 'faint' }, '·'))), h('td', null, ARROW(d))); }))))),
    sectionCard('Target vs current', 'Each subject\'s average this term against its target', cur.length ? bars({ labels: cur.map(x => x.s.name.split(' ')[0]), series: [cur.map(x => Math.round(x.v)), cur.map(x => x.s.target || 0)], colors: ['#F5781E', '#F52390'], w: 640, h: 260, max: 100 }) : h('p', { class: 'muted' }, 'No grades this term yet.')));
}

function setup(ctx, a, save) {
  const w = a.weights, total = Object.values(w).reduce((x, y) => x + Number(y || 0), 0);
  const nu = { name: '', group: 'Core' };
  return h('div', { class: 'stack-lg' },
    sectionCard('Grade weighting', 'Ask the school for its actual ratio. A wrong weighting makes the overall grade meaningless.', h('div', { class: 'stack' }, h('div', { class: 'grid g4' }, COMPONENTS.map(c => field(c.label + ' %', h('input', { class: 'input', type: 'number', min: 0, max: 100, value: w[c.id], onchange: e => { w[c.id] = Number(e.target.value); save(); } })))),
      total === 100 ? h('div', { class: 'q-hint ok' }, icon('check', 14), 'Weights add up to 100%') : h('div', { class: 'q-hint' }, icon('info', 14), `Weights add up to ${total}%. Averages are scaled to what is entered, but 100% is clearer.`),
      h('p', { class: 'muted small' }, 'Worked example: coursework 85% and exam 55% at 40/60 gives (85×0.4)+(55×0.6) = 67%, a Credit.'))),
    sectionCard('Subjects', 'Every subject gets equal standing, including arts and PE. Unlimited custom subjects.', h('div', { class: 'stack' },
      h('div', { class: 'scroll-x' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Subject', 'Group', 'Teacher', 'Act below %', 'Target %', ''].map(x => h('th', null, x)))),
        h('tbody', null, a.subjects.map(s => h('tr', null, h('td', null, h('input', { class: 'input sm', value: s.name, oninput: e => { s.name = e.target.value; touch(); } })), h('td', null, selectEl(GROUPS, s.group, v => { s.group = v; save(); }, 'sm')), h('td', null, h('input', { class: 'input sm', value: s.teacher, placeholder: 'Teacher', oninput: e => { s.teacher = e.target.value; touch(); } })),
          h('td', null, h('input', { class: 'input sm', type: 'number', style: { width: '78px' }, value: s.threshold, onchange: e => { s.threshold = Number(e.target.value); save(); } })), h('td', null, h('input', { class: 'input sm', type: 'number', style: { width: '78px' }, value: s.target, onchange: e => { s.target = Number(e.target.value); save(); } })),
          h('td', null, h('button', { class: 'btn ghost sm', onclick: () => confirmBox('Remove ' + s.name + '?', 'Its logged grades are kept but hidden from the dashboard.', 'Remove', () => { a.subjects = a.subjects.filter(x => x.id !== s.id); save(); }, true) }, icon('trash', 14)))))))),
      h('div', { class: 'row wrap' }, h('input', { class: 'input', style: { maxWidth: '260px' }, placeholder: 'Add a subject', oninput: e => nu.name = e.target.value }), selectEl(GROUPS, nu.group, v => nu.group = v), h('button', { class: 'btn primary', onclick: () => { if (!nu.name.trim()) return; a.subjects.push({ id: uid('s'), name: nu.name.trim(), group: nu.group, teacher: '', threshold: 60, target: 85, action: '' }); save(); } }, icon('plus', 16), 'Add subject')))),
    sectionCard('Grade bands', 'Every format is converted to a percentage so subjects compare fairly', h('div', { class: 'grid g3' }, BANDS.map(b => h('div', { class: 'band-card' }, h('span', { class: 'grade-chip g-' + b.letter }, b.letter), h('div', null, h('div', { class: 'strong small' }, `${b.name} · ${b.min}%+`), h('div', { class: 'tiny muted' }, `GPA ${b.gpa.toFixed(1)} · ${b.note}`)))))));
}
