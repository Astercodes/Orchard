import { h, icon, pageHead, bindText, seg, callout, emptyState, toast, field, selectEl, pct, uid, confirmBox, touch } from '../../lib/dom.js';
import { today, iso, parse, addDays, fmt, fmtLong, diffDays, mondayOf } from '../../lib/dates.js';
import { stat, sectionCard, featureLayout } from '../goal-planning/common.js';
import { acad, HW_SUBJECTS, EST, estLabel, PROJECT_PHASES, PROJECT_TYPES, PROJ_STATUS, MAT_CATS, PROJECT_REFLECTION, newProject, projectTasks, projectStats, PRIORITIES } from './model.js';
import { PROJECT_TASKS, PROJECT_MATERIALS } from './bank.js';

const PH_COLOR = { research: '#F5781E', planning: '#F74C5E', execution: '#F52390', review: '#111114' };
const PRI3 = [{ value: 'high', label: 'High' }, { value: 'medium', label: 'Medium' }, { value: 'low', label: 'Low' }];

export function render(ctx) {
  const a = acad(ctx.data); a.projects = a.projects || [];
  const [id, sec = 'hub'] = ctx.parts; if (id === 'new') return newPage(ctx, a);
  const p = a.projects.find(x => x.id === id); if (!p) return list(ctx, a);
  const save = () => { ctx.store.save(); ctx.rerender(); }, s = projectStats(p);
  const ph = id2 => { const t = p.phases[id2].tasks; return pct(t.filter(x => x.status === 'done').length, t.length); };
  const steps = [{ id: 'hub', label: 'Project hub', group: 'Plan', state: p.vision.about ? 'done' : 0 }, ...PROJECT_PHASES.map((x, i) => ({ id: x.id, label: `${i + 1} · ${x.name}`, state: ph(x.id), group: i === 0 ? 'Four phases' : undefined })),
    { id: 'materials', label: 'Materials', group: 'Support', state: pct(p.materials.filter(m => m.got).length, p.materials.length) }, ...(p.mode === 'Group' ? [{ id: 'team', label: 'Group & team', state: p.team.members.length ? 'done' : 0 }] : []), { id: 'timeline', label: 'Timeline', state: '' }, { id: 'reflection', label: 'Reflection', group: 'Close', state: Object.values(p.reflection).filter(Boolean).length > 3 ? 'done' : 0 }];
  const view = PROJECT_PHASES.some(x => x.id === sec) ? phase : { hub, materials, team, timeline, reflection }[sec] || hub;
  return h('div', null, pageHead({ eyebrow: 'Academic Command Center · School Project Planner', title: p.title, sub: `${p.subject} · ${p.type} · due ${fmtLong(parse(p.due))}${s.days >= 0 ? ` (${s.days} days)` : ''}`, actions: [h('a', { class: 'btn', href: '#/academic/projects' }, icon('chevR', 14, 'rot-back'), 'All projects')] }),
    featureLayout({ base: `academic/projects/${p.id}`, steps, current: sec, content: view(ctx, a, p, save, sec) }));
}

function list(ctx, a) {
  const ps = [...a.projects].sort((x, y) => x.due.localeCompare(y.due));
  return h('div', null, pageHead({ eyebrow: 'Academic Command Center · School Project Planner', title: 'School Project Planner', sub: 'Teaches children to plan, track and finish any school project, from the brief to submission, in four phases.', actions: [h('a', { class: 'btn gold', href: '#/academic/projects/new' }, icon('plus', 16), 'New project')] }),
    ps.length ? h('div', { class: 'grid g2' }, ps.map(p => { const s = projectStats(p);
      return h('a', { class: 'card feat-card', href: `#/academic/projects/${p.id}` }, h('div', { class: 'row between' }, h('span', { class: 'badge gold' }, p.subject), h('span', { class: 'badge ' + (s.days < 0 ? 'red' : s.days <= 7 ? 'amber' : '') }, s.days < 0 ? 'Past due' : `${s.days} days left`)), h('h3', { class: 'h2' }, p.title), h('div', { class: 'progress' }, h('i', { style: { width: s.pct + '%' } })), h('div', { class: 'tiny muted' }, `${s.done} of ${s.total} tasks done${s.overdue ? ` · ${s.overdue} overdue` : ''}${s.blocked ? ` · ${s.blocked} blocked` : ''}`), h('div', { class: 'go' }, 'Open', icon('arrowR', 15))); }))
      : h('div', { class: 'card' }, emptyState('layers', 'No projects yet', 'Enter the brief and the deadline. ORCHARDS splits the work into Research, Planning, Execution and Review, with starter tasks for each.', h('a', { class: 'btn gold', href: '#/academic/projects/new' }, icon('plus', 16), 'Start a project'))));
}

function newPage(ctx, a) {
  const f = { title: '', subject: 'English', type: PROJECT_TYPES[0], teacher: '', assigned: iso(today()), due: '', mode: 'Solo' };
  return h('div', null, pageHead({ eyebrow: 'Academic Command Center · School Project Planner', title: 'Start a project', sub: 'Tasks and dates are generated from the deadline. Edit anything afterwards.' }),
    h('div', { class: 'card pad-lg', style: { maxWidth: '680px' } }, h('div', { class: 'stack' }, field('Project title', h('input', { class: 'input', placeholder: 'e.g. The Roman Empire poster', oninput: e => f.title = e.target.value })),
      h('div', { class: 'grid g3' }, field('Subject', selectEl(HW_SUBJECTS, f.subject, v => f.subject = v)), field('Type', selectEl(PROJECT_TYPES, f.type, v => f.type = v)), field('Teacher', h('input', { class: 'input', oninput: e => f.teacher = e.target.value }), null, true)),
      h('div', { class: 'grid g3' }, field('Date assigned', h('input', { class: 'input', type: 'date', value: f.assigned, oninput: e => f.assigned = e.target.value })), field('Final due date', h('input', { class: 'input', type: 'date', oninput: e => f.due = e.target.value })), field('Team or solo', seg({ options: ['Solo', 'Group'].map(v => ({ value: v, label: v })), value: f.mode, onChange: v => { f.mode = v; } }))),
      h('div', { class: 'row' }, h('button', { class: 'btn gold lg', onclick: () => { if (!f.title.trim() || !f.due) { toast('Add a title and the due date', 'info'); return; } if (parse(f.due) <= parse(f.assigned)) { toast('The due date must be after the assigned date', 'info'); return; } const p = newProject({ ...f, title: f.title.trim() }, PROJECT_TASKS, PROJECT_MATERIALS); a.projects.push(p); ctx.store.save(); ctx.go(`academic/projects/${p.id}/hub`); } }, 'Create project', icon('arrowR', 16)), h('a', { class: 'btn ghost', href: '#/academic/projects' }, 'Cancel')))));
}

function hub(ctx, a, p, save) {
  const s = projectStats(p), late = s.overdue;
  return h('div', { class: 'stack-lg' },
    h('div', { class: 'grid g4' }, stat('Days to deadline', s.days >= 0 ? s.days : 0, `due ${fmt(parse(p.due))}`, 'hourglass'), stat('Tasks done', `${s.done}/${s.total}`, `${s.pct}% complete`, 'checkCircle'), stat('Overdue', late, late ? 'catch up first' : 'on schedule', 'clock'), stat('Blocked', s.blocked, s.blocked ? 'needs help' : 'none', 'flag')),
    late ? callout('amber', 'clock', `${late} task${late > 1 ? 's are' : ' is'} overdue`, 'Open the phase and either finish them or move the dates honestly.') : null,
    sectionCard('Phases', 'Each phase has its own task list and completion', h('div', { class: 'grid g4' }, PROJECT_PHASES.map((ph, i) => { const t = p.phases[ph.id].tasks, d = t.filter(x => x.status === 'done').length;
      return h('a', { class: 'card pad phase-card', href: `#/academic/projects/${p.id}/${ph.id}`, style: { '--sc': PH_COLOR[ph.id] } }, h('div', { class: 'phase-ico' }, icon(ph.ic, 18)), h('div', { class: 'strong' }, `${i + 1} · ${ph.name}`), h('div', { class: 'tiny muted' }, `${fmt(parse(p.phases[ph.id].start))} to ${fmt(parse(p.phases[ph.id].end))}`), h('div', { class: 'progress thin' }, h('i', { style: { width: pct(d, t.length) + '%' } })), h('div', { class: 'tiny' }, `${d}/${t.length} tasks`)); }))),
    sectionCard('Project details', null, h('div', { class: 'grid g3' }, field('Title', h('input', { class: 'input', value: p.title, oninput: e => { p.title = e.target.value; touch(); } })), field('Subject', selectEl(HW_SUBJECTS, p.subject, v => { p.subject = v; save(); })), field('Type', selectEl(PROJECT_TYPES, p.type, v => { p.type = v; save(); })),
      field('Teacher / assessor', bindText(p, 'teacher', { multiline: false })), field('Final due date', h('input', { class: 'input', type: 'date', value: p.due, onchange: e => { p.due = e.target.value; save(); } })), field('Maximum marks / grade', bindText(p, 'marks', { multiline: false })))),
    sectionCard('Project vision', null, h('div', { class: 'stack' }, field('What is this project about?', bindText(p.vision, 'about', { rows: 2 })), field('What does a great result look like?', bindText(p.vision, 'great', { rows: 2 })), field('What is the hardest part and how will I tackle it?', bindText(p.vision, 'hard', { rows: 2 })))),
    h('div', null, h('button', { class: 'btn danger ghost', onclick: () => confirmBox('Delete this project?', 'All phases, materials and notes will be removed.', 'Delete', () => { a.projects = a.projects.filter(x => x.id !== p.id); ctx.store.save(); ctx.go('academic/projects'); }, true) }, icon('trash', 15), 'Delete project')));
}

function phase(ctx, a, p, save, sec) {
  const ph = PROJECT_PHASES.find(x => x.id === sec), d = p.phases[sec], t = d.tasks, done = t.filter(x => x.status === 'done').length, blocked = t.filter(x => x.status === 'blocked').length;
  const add = () => { d.tasks.push({ id: uid('pt'), text: '', who: '', start: d.start, due: d.end, priority: 'medium', status: 'notstarted', est: '1 hour', notes: '' }); save(); };
  return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g4' }, stat('Tasks set', t.length, ph.text, 'edit'), stat('Done', done, `${pct(done, t.length)}% complete`, 'checkCircle'), stat('Blocked', blocked, blocked ? 'ask for help' : 'none', 'flag'), stat('Phase window', fmt(parse(d.start)), `to ${fmt(parse(d.end))}`, 'calendar')),
    sectionCard(`${ph.name} phase`, null, h('div', { class: 'grid g3' }, field('Phase start', h('input', { class: 'input', type: 'date', value: d.start, onchange: e => { d.start = e.target.value; save(); } })), field('Phase end', h('input', { class: 'input', type: 'date', value: d.end, onchange: e => { d.end = e.target.value; save(); } })), field('Phase goal', bindText(d, 'goal', { multiline: false, placeholder: 'What must be true by the end?' })))),
    h('div', { class: 'ptask-grid' }, h('div', { class: 'ptask th' }, h('div', null, 'Task'), h('div', null, 'Who'), h('div', null, 'Start'), h('div', null, 'Due'), h('div', null, 'Priority'), h('div', null, 'Time'), h('div', null, 'Status'), h('div', null)),
      t.map((x, i) => h('div', { class: 'ptask st-' + x.status }, h('div', { class: 'ptask-t' }, h('span', { class: 'ptn' }, i + 1), h('input', { class: 'input bare', value: x.text, placeholder: 'Task description', oninput: e => { x.text = e.target.value; touch(); } })),
        h('div', null, h('input', { class: 'input sm', value: x.who, placeholder: 'Me', oninput: e => { x.who = e.target.value; touch(); } })), h('div', null, h('input', { class: 'input sm', type: 'date', value: x.start, onchange: e => { x.start = e.target.value; save(); } })), h('div', null, h('input', { class: 'input sm', type: 'date', value: x.due, onchange: e => { x.due = e.target.value; save(); } })),
        h('div', null, selectEl(PRI3, x.priority, v => { x.priority = v; save(); }, 'sm')), h('div', null, selectEl(['30 min', '1 hour', '2 hours', '3 hours', 'Half day', 'Full day'], x.est, v => { x.est = v; save(); }, 'sm')), h('div', null, selectEl(PROJ_STATUS.map(s => ({ value: s.value, label: s.label })), x.status, v => { x.status = v; save(); }, 'sm st-' + x.status)),
        h('div', null, h('button', { class: 'btn ghost sm', onclick: () => { d.tasks = d.tasks.filter(y => y.id !== x.id); save(); } }, icon('trash', 14)))))),
    h('div', null, h('button', { class: 'btn', onclick: add }, icon('plus', 15), 'Add a task')));
}

function materials(ctx, a, p, save) {
  const total = p.materials.reduce((t, m) => t + (Number(m.cost) || 0), 0), got = p.materials.filter(m => m.got).length;
  return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g3' }, stat('Obtained', `${got}/${p.materials.length}`, 'materials ready', 'checkCircle'), stat('Still needed', p.materials.length - got, 'before you start each phase', 'clock'), stat('Estimated cost', total ? total.toFixed(2) : '0', 'total', 'gift')),
    sectionCard('Materials and resources', 'Everything needed, so nothing is missing the night before', h('div', { class: 'stack' }, h('div', { class: 'scroll-x' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Got it', 'Material', 'Category', 'Phase', 'Cost', 'Where to get it', ''].map(x => h('th', null, x)))),
      h('tbody', null, p.materials.map(m => h('tr', null, h('td', null, h('button', { type: 'button', class: 'check-btn' + (m.got ? ' on' : ''), 'aria-label': 'Obtained', onclick: () => { m.got = !m.got; save(); } }, m.got ? icon('check', 14) : null)), h('td', null, h('input', { class: 'input sm', value: m.name, oninput: e => { m.name = e.target.value; touch(); } })), h('td', null, selectEl(MAT_CATS, m.cat, v => { m.cat = v; save(); }, 'sm')), h('td', null, selectEl([...PROJECT_PHASES.map(x => x.name), 'All phases'], m.phase, v => { m.phase = v; save(); }, 'sm')), h('td', null, h('input', { class: 'input sm', type: 'number', min: 0, step: 0.5, style: { width: '80px' }, value: m.cost, oninput: e => { m.cost = e.target.value; touch(); } })), h('td', null, h('input', { class: 'input sm', value: m.where, oninput: e => { m.where = e.target.value; touch(); } })), h('td', null, h('button', { class: 'btn ghost sm', onclick: () => { p.materials = p.materials.filter(x => x.id !== m.id); save(); } }, icon('trash', 14)))))))),
      h('div', null, h('button', { class: 'btn', onclick: () => { p.materials.push({ id: uid('m'), name: '', cat: 'Stationery', phase: 'Research', cost: '', got: false, where: '' }); save(); } }, icon('plus', 15), 'Add material')))));
}

function team(ctx, a, p, save) {
  const T = p.team, m0 = { name: '', role: '' }, mt = { date: iso(today()), who: '', decided: '', actions: '', by: '' };
  return h('div', { class: 'stack-lg' }, sectionCard('Team members and roles', 'Agree roles on day one so nobody is guessing', h('div', { class: 'stack' }, T.members.length ? T.members.map(m => h('div', { class: 'team-row' }, h('input', { class: 'input sm', value: m.name, placeholder: 'Name', oninput: e => { m.name = e.target.value; touch(); } }), h('input', { class: 'input sm', value: m.role, placeholder: 'Role', oninput: e => { m.role = e.target.value; touch(); } }), h('input', { class: 'input sm', value: m.strengths || '', placeholder: 'Strengths', oninput: e => { m.strengths = e.target.value; touch(); } }), h('button', { class: 'btn ghost sm', onclick: () => { T.members = T.members.filter(x => x !== m); save(); } }, icon('trash', 14)))) : h('p', { class: 'muted small' }, 'No members yet.'),
      h('div', null, h('button', { class: 'btn', onclick: () => { T.members.push({ name: '', role: '', strengths: '' }); save(); } }, icon('plus', 15), 'Add member')))),
    sectionCard('Team meeting log', null, h('div', { class: 'stack' }, h('div', { class: 'grid g4' }, field('Date', h('input', { class: 'input', type: 'date', value: mt.date, oninput: e => mt.date = e.target.value })), field('Who attended', h('input', { class: 'input', oninput: e => mt.who = e.target.value })), field('What was decided', h('input', { class: 'input', oninput: e => mt.decided = e.target.value })), field('Actions agreed', h('input', { class: 'input', oninput: e => mt.actions = e.target.value }))),
      h('div', null, h('button', { class: 'btn primary', onclick: () => { if (!mt.decided.trim()) return; T.meetings.push({ ...mt, id: uid('tm') }); save(); } }, 'Log meeting')),
      T.meetings.length ? h('div', { class: 'stack-sm' }, [...T.meetings].reverse().map(m => h('div', { class: 'quote-row' }, h('div', null, h('div', { class: 'strong small' }, `${fmt(parse(m.date))} · ${m.who || 'team'}`), h('div', { class: 'small' }, m.decided), h('div', { class: 'tiny muted' }, m.actions)), h('button', { class: 'btn ghost sm', onclick: () => { T.meetings = T.meetings.filter(x => x.id !== m.id); save(); } }, icon('trash', 14))))) : null)));
}

function timeline(ctx, a, p) {
  const ts = projectTasks(p).filter(t => t.start && t.due).sort((x, y) => x.start.localeCompare(y.start));
  if (!ts.length) return h('div', { class: 'card' }, emptyState('calendar', 'No dated tasks', 'Give tasks a start and due date in the phase pages and they appear here.'));
  const origin = mondayOf(parse(ts.reduce((m, t) => t.start < m ? t.start : m, p.assigned))), last = parse(ts.reduce((m, t) => t.due > m ? t.due : m, p.due)), weeks = Math.max(8, Math.ceil((diffDays(last, origin) + 1) / 7)), days = weeks * 7;
  const col = d => Math.max(0, Math.min(days - 1, diffDays(parse(d), origin))), t0 = diffDays(today(), origin), dl = col(p.due);
  return h('div', { class: 'stack-lg' }, h('div', { class: 'row wrap legend' }, PROJECT_PHASES.map(ph => h('span', null, h('i', { style: { background: PH_COLOR[ph.id] } }), ph.name)), h('span', null, h('i', { style: { background: '#F52390', width: '3px', borderRadius: '2px' } }), 'Deadline')),
    h('div', { class: 'card gantt-wrap' }, h('div', { class: 'gantt', style: { '--cols': days, '--wk': weeks } },
      h('div', { class: 'g-head' }, h('div', { class: 'g-label' }, 'Task'), h('div', { class: 'g-weeks' }, Array.from({ length: weeks }, (_, i) => h('div', null, 'Wk ' + (i + 1), h('span', null, fmt(addDays(origin, i * 7))))))),
      ts.map(t => { const s = col(t.start), e = Math.max(s, col(t.due)); return h('div', { class: 'g-row' }, h('div', { class: 'g-label' + (t.status === 'done' ? ' done' : '') }, h('span', { class: 'dot-area', style: { background: PH_COLOR[t.phase] } }), t.text || 'Untitled task'), h('div', { class: 'g-track' }, h('div', { class: 'g-bar' + (t.status === 'done' ? ' done' : ''), style: { left: `calc(${s} / ${days} * 100%)`, width: `calc(${e - s + 1} / ${days} * 100%)`, background: PH_COLOR[t.phase] } }))); }),
      t0 >= 0 && t0 < days ? h('div', { class: 'g-today', style: { left: `calc(var(--lw) + (100% - var(--lw)) * ${t0 + .5} / ${days})` } }, h('span', null, 'Today')) : null,
      h('div', { class: 'g-dead', style: { left: `calc(var(--lw) + (100% - var(--lw)) * ${dl + 1} / ${days})` } }))));
}

function reflection(ctx, a, p) {
  return h('div', { class: 'stack-lg' }, callout('gold', 'edit', 'Complete within 48 hours of submitting', 'Capture what you learned about yourself as a learner, not just about the subject.'),
    sectionCard('Result', null, h('div', { class: 'grid g2' }, field('Grade or score received (when known)', bindText(p, 'grade', { multiline: false })))),
    PROJECT_REFLECTION.map(([k, q, hint, parent]) => sectionCard(q, parent ? 'Written by the parent' : hint, bindText(p.reflection, k, { rows: 3, placeholder: parent ? '' : hint }))));
}
