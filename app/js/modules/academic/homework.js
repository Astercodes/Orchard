import { h, icon, pageHead, bindText, seg, callout, emptyState, toast, field, selectEl, pct, uid, confirmBox, touch } from '../../lib/dom.js';
import { bars } from '../../lib/charts.js';
import { today, iso, parse, addDays, fmt, mondayOf, diffDays } from '../../lib/dates.js';
import { stat, sectionCard, featureLayout, readonlyNote } from '../goal-planning/common.js';
import { acad, HW_SUBJECTS, subjectColor, DAYS, PRIORITIES, HW_STATUS, EST, estLabel, weekOf, hwWeek, effectiveStatus, hwStats, tickPattern, RULES } from './model.js';

const PRI = Object.fromEntries(PRIORITIES.map(p => [p.value, p]));
const LT_PROGRESS = [{ value: 'notstarted', label: 'Not started', color: 'grey' }, { value: 'progress', label: 'In progress', color: 'amber' }, { value: 'submitted', label: 'Submitted', color: 'green' }, { value: 'missed', label: 'Missed deadline', color: 'red' }];

export function render(ctx) {
  const a = acad(ctx.data), hw = a.homework, ro = ctx.role !== 'child', [sec = 'week'] = ctx.parts;
  const wk = ctx.store.state.settings.hwWeek || weekOf(today()), week = hwWeek(a, wk);
  const save = () => { ctx.store.save(); ctx.rerender(); };
  const ST = { ctx, a, hw, ro, wk, week, save, first: ctx.child.name.split(' ')[0] };
  const open = week.items.filter(i => i.status !== 'done').length, lt = hw.long.filter(l => l.progress !== 'submitted').length;
  const steps = [{ id: 'week', label: 'This week', group: 'Daily', state: week.items.length ? pct(week.items.length - open, week.items.length) : 0, badge: open || null }, { id: 'board', label: 'Priority board', state: '' },
    { id: 'long', label: 'Long-term tasks', group: 'Planning', state: '', badge: lt || null }, { id: 'subjects', label: 'Subject tracker', group: 'Patterns', state: '' }, { id: 'rules', label: 'My homework rules', state: hw.rulesOwn.some(Boolean) ? 'done' : 0 }];
  const view = { week: weekView, board, long, subjects, rules }[sec] || weekView;
  const body = view(ST);
  if (ro) body.querySelectorAll('input,select,textarea,button').forEach(el => { if (!el.closest('.keep')) { el.disabled = true; el.classList.add('is-ro'); } });
  return h('div', null, pageHead({ eyebrow: 'Academic Command Center · Homework Planner', title: 'Homework Planner', sub: ro ? `${ST.first} owns this planner. You see it read-only, with a weekly review to run together.` : 'Your planner. Enter homework the day it is set, pick a priority honestly, and tick the days you work.' }),
    ro ? readonlyNote(ST.first, `Read-only view. ${ST.first} enters and ticks everything here. Your job is the 10-minute weekly check-in, not managing the homework.`) : null,
    featureLayout({ base: 'academic/homework', steps, current: sec, content: body }));
}

function weekNav(S) {
  const { ctx, wk } = S, s = parse(wk), e = addDays(s, 6), isCur = wk === weekOf(today());
  const go = n => { ctx.store.state.settings.hwWeek = iso(addDays(s, n * 7)); ctx.store.save(); ctx.rerender(); };
  return h('div', { class: 'row keep' }, h('button', { class: 'btn sm', 'aria-label': 'Previous week', onclick: () => go(-1) }, icon('chevR', 14, 'rot-back')), h('div', { class: 'week-pill' }, `${fmt(s)} to ${fmt(e, { day: 'numeric', month: 'short', year: 'numeric' })}`, isCur ? h('span', { class: 'badge gold' }, 'This week') : null), h('button', { class: 'btn sm', 'aria-label': 'Next week', onclick: () => go(1) }, icon('chevR', 14)), !isCur ? h('button', { class: 'btn ghost sm', onclick: () => { ctx.store.state.settings.hwWeek = weekOf(today()); ctx.store.save(); ctx.rerender(); } }, 'Today') : null);
}

function addForm(S) {
  const { ro, week, save } = S; if (ro) return null;
  const f = { subject: 'Maths', task: '', due: '', est: 30, priority: 'today' };
  return h('div', { class: 'card pad add-hw' }, h('div', { class: 'h3', style: { marginBottom: '10px' } }, 'Add homework'),
    h('div', { class: 'hw-add' }, selectEl(HW_SUBJECTS, f.subject, v => f.subject = v), h('input', { class: 'input', placeholder: 'Specific task, e.g. "Pages 34 to 38, questions 1 to 10"', oninput: e => f.task = e.target.value, onkeydown: e => { if (e.key === 'Enter') add(); } }), h('input', { class: 'input', type: 'date', 'aria-label': 'Due date', oninput: e => f.due = e.target.value }),
      selectEl(EST.map(m => ({ value: String(m), label: estLabel(m) })), String(f.est), v => f.est = Number(v)), selectEl(PRIORITIES.map(p => ({ value: p.value, label: p.label })), f.priority, v => f.priority = v), h('button', { class: 'btn gold', onclick: add }, icon('plus', 16), 'Add')));
  function add() { if (!f.task.trim()) { toast('Write what exactly was set', 'info'); return; } week.items.push({ id: uid('hw'), subject: f.subject, task: f.task.trim(), due: f.due, est: f.est, priority: f.priority, days: {}, status: 'notstarted', notes: '' }); save(); }
}

function weekView(S) {
  const { ctx, a, ro, wk, week, save, first } = S, now = today();
  const items = week.items, st = it => effectiveStatus(it, now);
  const done = items.filter(i => i.status === 'done').length, over = items.filter(i => st(i) === 'overdue').length, mins = items.filter(i => i.status !== 'done').reduce((t, i) => t + (i.est || 0), 0);
  const prevKey = iso(addDays(parse(wk), -7)), prev = a.homework.weeks[prevKey], carry = prev ? prev.items.filter(i => i.status !== 'done') : [];
  const rows = [...items].sort((x, y) => PRI[x.priority].rank - PRI[y.priority].rank || (x.due || '9').localeCompare(y.due || '9'));
  const pattern = tickPattern(items);
  return h('div', { class: 'stack-lg' },
    h('div', { class: 'row between wrap' }, weekNav(S), h('div', { class: 'row small' }, 'Weekly goal', h('input', { class: 'input sm', style: { width: '320px' }, disabled: ro, value: week.goal, placeholder: 'e.g. Complete all Maths homework on time', oninput: e => { week.goal = e.target.value; touch(); } }))),
    h('div', { class: 'grid g4' }, stat('Set this week', items.length, mins ? `${estLabel(Math.min(mins, 120)).replace('2+ hours', Math.round(mins / 60 * 10) / 10 + ' hours')} left to do` : 'nothing outstanding', 'edit'), stat('Done', `${pct(done, items.length)}%`, `${done} of ${items.length} tasks`, 'checkCircle'), stat('Overdue', over, over ? 'clear these first' : 'all on time', 'clock'), stat('Must do first', items.filter(i => i.priority === 'must' && i.status !== 'done').length, 'red-priority tasks open', 'flame')),
    addForm(S),
    ro ? reviewCard(S, rows, pattern) : null,
    carry.length && !ro ? callout('amber', 'rotate', `${carry.length} task${carry.length > 1 ? 's' : ''} unfinished from last week`, 'Copy them forward so nothing drifts.', h('button', { class: 'btn sm', style: { alignSelf: 'center' }, onclick: () => { carry.forEach(c => week.items.push({ ...c, id: uid('hw'), days: {}, status: 'notstarted', note: undefined })); save(); } }, 'Copy to this week')) : null,
    rows.length ? h('div', { class: 'hw-grid' }, h('div', { class: 'hw-row hw-head' }, h('div', null, 'Subject and task'), h('div', null, 'Due'), h('div', null, 'Time'), h('div', null, 'Priority'), h('div', { class: 'hw-days' }, DAYS.map(([, l]) => h('span', null, l))), h('div', null, 'Status'), h('div', null)),
      rows.map(it => { const s = st(it);
        return h('div', { class: 'hw-row s-' + s, style: { '--sc': subjectColor(it.subject) } },
          h('div', { class: 'hw-task' }, h('span', { class: 'hw-sub' }, it.subject), h('input', { class: 'input bare', value: it.task, disabled: ro, oninput: e => { it.task = e.target.value; touch(); } })),
          h('div', null, h('input', { class: 'input sm', type: 'date', value: it.due, disabled: ro, onchange: e => { it.due = e.target.value; save(); } })),
          h('div', null, selectEl(EST.map(m => ({ value: String(m), label: estLabel(m) })), String(it.est), v => { it.est = Number(v); save(); }, 'sm')),
          h('div', null, selectEl(PRIORITIES.map(p => ({ value: p.value, label: p.label })), it.priority, v => { it.priority = v; save(); }, 'sm pri-' + it.priority)),
          h('div', { class: 'hw-days' }, DAYS.map(([d, l]) => h('button', { type: 'button', class: 'day-tick' + (it.days[d] ? ' on' : ''), 'aria-label': `${l}: ${it.days[d] ? 'worked' : 'not worked'}`, 'aria-pressed': !!it.days[d], onclick: () => { it.days[d] = !it.days[d]; if (it.days[d] && it.status === 'notstarted') it.status = 'started'; save(); } }, it.days[d] ? icon('check', 13) : null))),
          h('div', null, selectEl(HW_STATUS.map(x => ({ value: x.value, label: x.label })), s, v => { it.status = v; save(); }, 'sm st-' + s)),
          h('div', null, h('button', { class: 'btn ghost sm', 'aria-label': 'Remove', onclick: () => { week.items = week.items.filter(x => x.id !== it.id); save(); } }, icon('trash', 14)))); }))
      : h('div', { class: 'card' }, emptyState('edit', ro ? `${first} has not entered homework this week` : 'No homework entered yet', ro ? 'A quiet week in the planner is worth a gentle question.' : 'Enter each piece of homework the moment it is set. Specific tasks beat vague ones.')),
    pattern && !ro ? callout(pattern.tone === 'amber' ? 'amber' : pattern.tone === 'green' ? 'green' : 'blue', 'activity', pattern.title, pattern.text) : null);
}

function reviewCard(S, rows, pattern) {
  const { week, first } = S, long = [...rows].sort((x, y) => (y.est || 0) - (x.est || 0))[0];
  const c = sectionCard('Weekly check-in · 10 minutes together', 'Sit with the finished sheet. Celebrate one specific win and choose one thing to improve, without lecturing.', h('div', { class: 'stack' },
    h('div', { class: 'grid g3' }, h('div', { class: 'review-stat' }, h('b', null, week.items.filter(i => i.status === 'done').length), h('span', null, 'Done')), h('div', { class: 'review-stat' }, h('b', null, week.items.filter(i => i.status === 'started').length), h('span', null, 'In progress')), h('div', { class: 'review-stat' }, h('b', null, week.items.filter(i => effectiveStatus(i) === 'overdue').length), h('span', null, 'Overdue'))),
    pattern ? callout(pattern.tone === 'amber' ? 'amber' : pattern.tone === 'green' ? 'green' : 'blue', 'activity', 'Day pattern: ' + pattern.title, pattern.text) : h('p', { class: 'muted small' }, `No day ticks yet. A task marked Done with no ticks is worth a conversation.`),
    h('div', { class: 'q-card' }, icon('message', 16), h('div', null, h('div', { class: 'strong small' }, 'Ask one open question'), h('div', { class: 'muted small' }, long ? `"Which task took the longest this week? Why?" (The biggest on paper was ${long.subject}: ${long.task.slice(0, 50)}.)` : '"Which task took the longest this week? Why?"')))));
  c.classList.add('keep'); return c;
}

function board(S) {
  const { week, save } = S; const open = week.items.filter(i => i.status !== 'done').sort((x, y) => (x.due || '9').localeCompare(y.due || '9'));
  const sec = p => ({ must: 'do-first', today: 'do-soon', wait: 'do-later', optional: 'optional' })[p];
  const top = open.sort((x, y) => PRI[x.priority].rank - PRI[y.priority].rank)[0];
  return h('div', { class: 'stack-lg' }, callout('gold', 'flame', top ? `Start here: ${top.subject}` : 'All clear', top ? `${top.task}${top.due ? ' · due ' + fmt(parse(top.due)) : ''}. Open the red section first and do not scroll the full grid.` : 'Nothing outstanding on the board. Enjoy it.'),
    h('div', { class: 'grid g2' }, PRIORITIES.map(p => { const its = open.filter(i => i.priority === p.value);
      return h('section', { class: 'card board-col ' + sec(p.value) }, h('div', { class: 'card-head' }, h('span', { class: 'board-dot' }), h('h3', null, p.board), h('span', { class: 'sub' }, `${its.length} task${its.length === 1 ? '' : 's'}`)),
        h('div', { class: 'stack-sm', style: { padding: '14px' } }, its.length ? its.map(i => h('div', { class: 'board-item', style: { '--sc': subjectColor(i.subject) } }, h('div', { class: 'grow' }, h('div', { class: 'strong small' }, i.task), h('div', { class: 'tiny muted' }, `${i.subject}${i.due ? ' · due ' + fmt(parse(i.due)) : ''} · ${estLabel(i.est)}`)), h('button', { class: 'btn sm', onclick: () => { i.status = 'done'; save(); } }, icon('check', 14), 'Done'))) : h('p', { class: 'muted small' }, 'Nothing here.'))); })));
}

function long(S) {
  const { a, hw, ro, save } = S, now = today(); const f = { subject: 'English', title: '', set: iso(now), due: '' };
  const lt = [...hw.long].sort((x, y) => (x.due || '9').localeCompare(y.due || '9'));
  return h('div', { class: 'stack-lg' }, callout('gold', 'info', 'The "next action this week" rule', '"Work on essay" is not a next action. "Write the introduction paragraph, 300 words, by Wednesday evening" is. Every long-term task needs one.'),
    ro ? null : sectionCard('Add a long-term assignment', 'Essays, projects and coursework with a deadline more than a week away', h('div', { class: 'hw-add lt-add' }, selectEl(HW_SUBJECTS, f.subject, v => f.subject = v), h('input', { class: 'input', placeholder: 'Assignment or project', oninput: e => f.title = e.target.value }), h('input', { class: 'input', type: 'date', value: f.set, 'aria-label': 'Set date', oninput: e => f.set = e.target.value }), h('input', { class: 'input', type: 'date', 'aria-label': 'Due date', oninput: e => f.due = e.target.value }),
      h('button', { class: 'btn gold', onclick: () => { if (!f.title.trim() || !f.due) { toast('Add a title and due date', 'info'); return; } hw.long.push({ id: uid('lt'), subject: f.subject, title: f.title.trim(), set: f.set, due: f.due, priority: 'wait', progress: 'notstarted', next: '', notes: '' }); save(); } }, icon('plus', 16), 'Add'))),
    lt.length ? h('div', { class: 'stack' }, lt.map(l => { const d = diffDays(parse(l.due), now), auto = l.progress === 'submitted' ? null : d <= 3 ? 'must' : d <= 7 ? 'today' : d <= 14 ? 'wait' : 'optional';
      return h('section', { class: 'card pad lt-card', style: { '--sc': subjectColor(l.subject) } }, h('div', { class: 'row between wrap' }, h('div', null, h('div', { class: 'row' }, h('span', { class: 'hw-sub' }, l.subject), h('h3', { class: 'h3' }, l.title)), h('div', { class: 'tiny muted' }, `Set ${fmt(parse(l.set))} · due ${fmt(parse(l.due))}`)),
        h('div', { class: 'row' }, l.progress !== 'submitted' ? h('span', { class: 'badge ' + (d < 0 ? 'red' : d <= 3 ? 'red' : d <= 7 ? 'amber' : '') }, d < 0 ? `${-d} days late` : d === 0 ? 'Due today' : `${d} days left`) : h('span', { class: 'badge green' }, 'Submitted'), auto && auto !== l.priority ? h('button', { class: 'btn sm', title: 'Priority should rise as the deadline closes', onclick: () => { l.priority = auto; save(); } }, `Raise to ${PRI[auto].short}`) : null, h('button', { class: 'btn ghost sm', onclick: () => { hw.long = hw.long.filter(x => x.id !== l.id); save(); } }, icon('trash', 14)))),
        h('div', { class: 'stack', style: { marginTop: '12px' } }, h('div', { class: 'row wrap' }, seg({ options: LT_PROGRESS, value: l.progress, kind: 'status', onChange: v => { l.progress = v; save(); } }), selectEl(PRIORITIES.map(p => ({ value: p.value, label: p.label })), l.priority, v => { l.priority = v; save(); }, 'sm')), field('Next action this week', bindText(l, 'next', { rows: 2, placeholder: 'One specific step, with a day' })))); }))
      : h('div', { class: 'card' }, emptyState('hourglass', 'No long-term tasks', 'Tasks with distant deadlines drift unnoticed until they are urgent. Track them here from the day they are set.')));
}

function subjects(S) {
  const { a, wk } = S, keys = Array.from({ length: 5 }, (_, i) => iso(addDays(parse(wk), -7 * (4 - i)))), st = hwStats(a, keys), used = st.bySub.filter(s => s.set > 0);
  if (!st.set) return h('div', { class: 'card' }, emptyState('activity', 'Patterns appear after a week or two', 'The subject tracker compares how much each subject sets and how much gets finished, across five weeks.'));
  const heavy = [...used].sort((x, y) => y.set - x.set)[0], weak = [...used].filter(s => s.set >= 2).sort((x, y) => x.pct - y.pct)[0];
  return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g3' }, stat('Set in 5 weeks', st.set, `${st.done} completed`, 'edit'), stat('Heaviest subject', heavy ? heavy.subject : '·', heavy ? `${heavy.set} tasks, about ${Math.round(heavy.mins / 60 * 10) / 10} hours` : '', 'flame'), stat('Lowest completion', weak ? weak.subject : '·', weak ? `${weak.pct}% finished` : 'need more data', 'clock')),
    sectionCard('Completion by subject', 'Last five weeks. A 40% subject beside a 90% subject is a specific question to ask.', h('div', { class: 'stack' }, bars({ labels: used.map(s => s.subject.split('/')[0]), series: [used.map(s => s.pct || 0)], colors: ['#F5781E'], w: 700, h: 260, max: 100 }), h('div', { class: 'tbl-wrap scroll-x' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Subject', 'Set', 'Done', 'Completion', 'Time set'].map(x => h('th', null, x)))), h('tbody', null, used.map(s => h('tr', null, h('td', { class: 'strong' }, h('span', { class: 'dot-area', style: { background: subjectColor(s.subject), display: 'inline-block', marginRight: '8px' } }), s.subject), h('td', null, s.set), h('td', null, s.done), h('td', null, h('div', { class: 'progress thin' }, h('i', { style: { width: s.pct + '%' } })), h('span', { class: 'tiny' }, s.pct + '%')), h('td', null, estLabel(Math.min(s.mins, 120)).replace('2+ hours', Math.round(s.mins / 60 * 10) / 10 + ' h'))))))))));
}

function rules(S) {
  const { hw, ro } = S;
  return h('div', { class: 'stack-lg' }, callout('gold', 'star', 'Written by the child. Owned by the child.', 'A child who has written their own rule is more likely to keep it than one who was told what to do. Review monthly and notice which rule keeps getting broken.'),
    h('div', { class: 'grid g2' }, RULES.map(([t, d], i) => h('div', { class: 'card pad rule-card' }, h('div', { class: 'rule-n' }, i + 1), h('div', null, h('div', { class: 'strong' }, t), h('p', { class: 'muted small', style: { marginTop: '4px' } }, d))))),
    sectionCard('My own rules', 'What will make homework easier for you?', h('div', { class: 'stack' }, hw.rulesOwn.map((r, i) => h('div', { class: 'row' }, h('span', { class: 'rule-n sm' }, i + 7), h('input', { class: 'input', disabled: ro, value: r, placeholder: 'Write a rule in your own words', oninput: e => { hw.rulesOwn[i] = e.target.value; touch(); } }))))));
}
