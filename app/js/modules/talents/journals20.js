// Talents & Interests Discovery part three: Skill Progression Tracker and Talent Showcase Preparation Planner.
import { h, icon, callout, field, bindText, selectEl, toast } from '../../lib/dom.js';
import { today, iso, parse, fmt } from '../../lib/dates.js';
import { stat, sectionCard } from '../goal-planning/common.js';
import { CFG, H } from '../learning/journals.js';
import { uid2, weeksBetween } from './model.js';
import { LADDERS, SKILL_WHY, PLATEAUS, SHOW_TYPES, SHOW_SESSION, SHOW_PRIORITY, SHOW_MEM, SHOW_READY, SHOW_STATUS, SHOW_CAT, SHOW_COUNTDOWN, SHOW_PHASES, SHOW_MENTAL, SHOW_CHECK, SHOW_READINESS, SHOW_DEBRIEF, SHOW_GOALS } from './bank.js';
const { T, A, D, N, S } = H;
const MC = { mod: 'talents' };
const dt = x => x ? fmt(parse(x), { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const nf = x => +x || 0, avg = a => a.length ? Math.round(10 * a.reduce((s, x) => s + x, 0) / a.length) / 10 : 0;
const rules = rows => h('div', { class: 'stack-sm' }, rows.map(p => h('div', { class: 'enrich-row' }, h('div', { class: 'grow' }, h('div', { class: 'strong' }, p[0]), h('div', { class: 'muted small' }, p[1])))));
const bar = (v, max, color) => h('div', { style: { background: '#F1F2F5', borderRadius: '8px', height: '10px', overflow: 'hidden', flex: 1 } }, h('div', { style: { width: Math.min(100, 100 * v / max) + '%', height: '100%', background: color || 'var(--grad)', borderRadius: '8px' } }));

// ---------- Skill Progression Tracker ----------
const stats = d => {
  const L = d.levels, done = L.filter(l => l.date).sort((a, b) => a.date.localeCompare(b.date)), ci = L.findIndex(l => !l.date);
  const gaps = done.slice(1).map((l, i) => weeksBetween(parse(done[i].date), parse(l.date)));
  const since = done.length ? done[done.length - 1].date : d.start, wk = since ? weeksBetween(parse(since), today()) : 0, a = gaps.length ? Math.round(gaps.reduce((s, x) => s + x, 0) / gaps.length) : 0;
  const plateau = ci >= 0 && !!since && (wk >= 13 || (a > 0 && wk >= 2 * a));
  return { done: done.length, ci, cur: ci >= 0 ? L[ci] : null, wk, avg: a, plateau, total: L.length };
};
const newDom = (name, cat, levels) => ({ id: uid2('dm'), name, cat, start: iso(today()), levels: levels.map(l => ({ id: uid2('lv'), name: l[0], req: l[1] || '', date: '', note: '', coach: '' })) });
const doms = X => X.dom || (X.dom = []);
CFG.ladders = { ...MC, title: 'Skill Progression Tracker', eyebrow: 'Skill Progression Tracker', sub: 'A ladder for each skill: named levels, the date each was reached and what it required. It makes invisible progress visible, shows plateaus in weeks rather than months, and gives every coach the same record.', childOk: true,
  cols: {},
  overview: (ctx, X) => { const D2 = doms(X).map(d => [d, stats(d)]), pl = D2.filter(r => r[1].plateau);
    return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g4' }, stat('Skills tracked', D2.length, '', 'layers'), stat('Levels achieved', D2.reduce((s, r) => s + r[1].done, 0), 'across all skills', 'trophy'), stat('Possible plateaus', pl.length, '13 weeks, or twice the usual pace', 'alert'), stat('Fastest skill', D2.length ? D2.slice().sort((a, b) => (a[1].avg || 99) - (b[1].avg || 99))[0][0].name : '·', 'shortest average per level', 'rocket')),
      pl.length ? callout('gold', 'alert', 'Check these skills first', pl.map(r => `${r[0].name} (${r[1].wk} weeks at ${r[1].cur ? r[1].cur.name : 'this level'})`).join(' · ') + '. Work out which kind of plateau it is below.') : null,
      D2.length ? null : callout('blue', 'layers', 'Add the first ladder', 'Open "Skill ladders" and start from a template (guitar, swimming, karate, chess, Python, watercolour) or build your own.'),
      sectionCard('Why a ladder', null, rules(SKILL_WHY)), sectionCard('Three kinds of plateau', 'Diagnose before you respond', rules(PLATEAUS)));
  },
  views: {
    domains: { label: 'Skill ladders', fn: (ctx, X, cfg, save) => { const st = ctx.store.state.settings, list = doms(X), tpl = st.ladderTpl || 'guitar', draft = st.ladderDraft || (st.ladderDraft = { name: '', n: '8' });
      const add = h('div', { class: 'card pad stack-sm' }, h('h3', null, 'Add a skill ladder'), h('div', { class: 'row wrap', style: { gap: '10px', alignItems: 'end' } },
        field('Start from a template', selectEl(Object.entries(LADDERS).map(([k, v]) => ({ value: k, label: v.name })), tpl, v => { st.ladderTpl = v; ctx.store.save(); })),
        h('button', { class: 'btn gold', onclick: () => { const t = LADDERS[st.ladderTpl || 'guitar']; list.push(newDom(t.name, t.cat, t.levels)); toast('Ladder added'); save(); } }, icon('plus', 16), 'Use template')),
        h('div', { class: 'row wrap', style: { gap: '10px', alignItems: 'end' } }, field('Or a custom skill', bindText(draft, 'name', { rows: 1, placeholder: 'e.g. Piano: ABRSM grades' })), field('Number of levels', bindText(draft, 'n', { rows: 1, placeholder: '8' })),
          h('button', { class: 'btn', onclick: () => { if (!(draft.name || '').trim()) { toast('Name the skill first'); return; } const n = Math.max(2, Math.min(20, parseInt(draft.n, 10) || 8)); list.push(newDom(draft.name.trim(), 'Custom', Array.from({ length: n }, (_, i) => ['Level ' + (i + 1), '']))); draft.name = ''; save(); } }, icon('plus', 16), 'Create custom ladder')));
      return h('div', { class: 'stack-lg' }, add, list.map(d => { const s = stats(d); return h('div', { class: 'card pad stack', key: d.id },
        h('div', { class: 'row', style: { justifyContent: 'space-between', gap: '10px' } }, h('div', null, h('h3', { style: { margin: 0 } }, d.name), h('div', { class: 'muted small' }, `${d.cat} · ${s.done} of ${s.total} levels · ${s.cur ? `now: ${s.cur.name}` : 'all levels achieved'}`)),
          h('div', { class: 'row', style: { gap: '8px' } }, s.cur ? h('button', { class: 'btn gold', onclick: () => { s.cur.date = iso(today()); toast('Level achieved: ' + s.cur.name); save(); } }, icon('check', 16), 'Achieve and advance') : null, h('button', { class: 'btn ghost', onclick: () => { list.splice(list.indexOf(d), 1); save(); } }, icon('trash', 16)))),
        bar(s.done, s.total), h('div', { class: 'row wrap small muted', style: { gap: '14px' } }, h('span', null, `${s.wk} weeks at current level`), h('span', null, s.avg ? `average ${s.avg} weeks per level` : 'average needs two achieved levels'), s.plateau ? h('span', { class: 'badge' }, 'Possible plateau') : h('span', { class: 'badge green' }, 'Moving')),
        h('div', { class: 'stack-sm' }, d.levels.map((l, i) => h('div', { class: 'enrich-row', style: { alignItems: 'flex-start', opacity: l.date || i === s.ci ? 1 : .6 } },
          h('div', { style: { width: '26px', fontWeight: 700, color: l.date ? 'var(--orange)' : 'var(--muted)' } }, l.date ? '✓' : i === s.ci ? '★' : i + 1),
          h('div', { class: 'grow stack-sm' }, h('div', { class: 'strong' }, l.name), l.req ? h('div', { class: 'muted small' }, l.req) : null,
            h('div', { class: 'row wrap', style: { gap: '8px' } }, field('Date reached', h('input', { type: 'date', value: l.date || '', onchange: e => { l.date = e.target.value; save(); } })), field('Coach / parent note', bindText(l, 'note', { rows: 1, placeholder: 'What this level took' }))))))));
      }));
    } },
  } };

// ---------- Talent Showcase Preparation Planner ----------
const evOf = (X, id) => X.cols.events.find(e => e.id === id);
CFG.showcase = { ...MC, title: 'Talent Showcase Preparation Planner', eyebrow: 'Talent Showcase Planner', sub: 'A twelve-week countdown for a recital, exhibition, championship or show: material, rehearsals, mental preparation, equipment and a debrief. Preparation is a skill the child is learning, not just the performance.', childOk: true,
  cols: {
    events: { label: 'Showcase events', add: 'Plan a showcase', title: x => x.name, meta: x => `${x.type} · ${dt(x.date)} · ${x.status}`, status: 'status', done: 'Performed',
      fields: [T('name', 'Event name'), S('type', 'Type', SHOW_TYPES), D('date', 'Event date'), T('venue', 'Venue / address'), T('time', 'Arrival and performance time'), T('what', 'What will be performed or shown'), S('status', 'Status', ['Planning', 'In preparation', 'Performed', 'Postponed']), ...SHOW_GOALS.map(g => A('g_' + g[0], g[1], { hint: g[2] }))] },
    sessions: { label: 'Rehearsal log', add: 'Log a rehearsal', title: x => `${x.event}: ${x.type}`, meta: x => `${dt(x.date)} · ${x.mins || '·'} min · readiness ${x.ready}`, fields: [T('event', 'Event'), D('date', 'Date'), S('type', 'Session type', SHOW_SESSION), N('mins', 'Duration (minutes)'), S('ready', 'Readiness after session', SHOW_READY, { def: '3: In hands/body' }), A('worked', 'What was worked on'), A('next', 'What comes next')] },
    material: { label: 'Material tracker', add: 'Add a piece or item', title: x => `${x.event}: ${x.item}`, meta: x => `${x.priority} · memorised: ${x.mem} · readiness ${x.ready}`, fields: [T('event', 'Event'), T('item', 'Piece / routine / work'), S('priority', 'Priority', SHOW_PRIORITY), S('mem', 'Memorised?', SHOW_MEM, { def: 'In progress' }), S('ready', 'Readiness', SHOW_READY), A('hard', 'Hardest section and the plan for it')] },
    mental: { label: 'Mental preparation', add: 'Write mental preparation', title: x => x.event, meta: x => (x.confidence || '').slice(0, 100), fields: [T('event', 'Event'), ...SHOW_MENTAL.map(p => A(p[0], p[1], { hint: p[2] }))] },
    checklist: { label: 'Equipment checklist', seed: () => SHOW_CHECK.map(c => ({ id: uid2('ck'), event: '', item: c[0], cat: c[1], status: 'Not started' })), add: 'Add a checklist item', title: x => x.item, meta: x => `${x.cat}${x.event ? ' · ' + x.event : ''} · ${x.status}`, status: 'status', done: 'Ready: confirmed', fields: [T('item', 'Item'), T('event', 'Event (optional)'), S('cat', 'Category', SHOW_CAT), S('status', 'Status', SHOW_STATUS)] },
    debrief: { label: 'Debrief', add: 'Write a debrief', title: x => x.event, meta: x => (x.lesson || '').slice(0, 100), fields: [T('event', 'Event'), D('date', 'Debrief date'), ...SHOW_DEBRIEF.map(p => A(p[0], p[1], { hint: p[2] }))] },
  },
  overview: (ctx, X) => { const ev = X.cols.events, up = ev.filter(e => e.status !== 'Performed' && e.date && e.date >= iso(today())).sort((a, b) => a.date.localeCompare(b.date)), nx = up[0], ck = X.cols.checklist;
    return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g4' }, stat('Next showcase', nx ? nx.name : '·', nx ? `${Math.max(0, Math.round((parse(nx.date) - today()) / 864e5))} days away` : 'none planned', 'calendar'), stat('Rehearsals logged', X.cols.sessions.length, `${Math.round(X.cols.sessions.reduce((s, x) => s + nf(x.mins), 0) / 60 * 10) / 10} hours`, 'clock'), stat('Checklist ready', `${ck.filter(c => c.status === 'Ready: confirmed').length}/${ck.length}`, '', 'checkCircle'), stat('Performed', ev.filter(e => e.status === 'Performed').length, 'debriefs: ' + X.cols.debrief.length, 'star')),
      sectionCard('Four phases', null, rules(SHOW_PHASES.map(p => [`${p[0]} · ${p[1]}`, p[2]]))));
  },
  views: { countdown: { label: '12-week countdown', fn: (ctx, X, cfg, save) => { const ev = X.cols.events, st = ctx.store.state.settings, cd = X.cd || (X.cd = {}), sel = st.cdEvent && evOf(X, st.cdEvent) ? st.cdEvent : (ev[0] && ev[0].id) || '', e = evOf(X, sel), rd = sel ? (cd[sel] || (cd[sel] = {})) : {}, wkNow = e && e.date ? Math.ceil((parse(e.date) - today()) / 6.048e8) : null;
    return h('div', { class: 'stack-lg' }, ev.length ? h('div', { class: 'card pad row wrap', style: { gap: '12px', alignItems: 'end' } }, field('Event', selectEl(ev.map(x => ({ value: x.id, label: x.name })), sel, v => { st.cdEvent = v; ctx.store.save(); ctx.rerender(); })), wkNow !== null ? h('span', { class: 'badge gold' }, wkNow > 0 && wkNow <= 12 ? `You are in week ${13 - wkNow} of 12` : wkNow <= 0 ? 'Event week or past' : 'More than 12 weeks away') : null) : callout('blue', 'calendar', 'Plan a showcase first', 'Add an event under "Showcase events" and its countdown appears here.'),
      e ? h('div', { class: 'stack-sm' }, SHOW_COUNTDOWN.map((w, i) => { const k = 'w' + i, v = nf(rd[k]), cur = wkNow !== null && wkNow === 12 - i; return h('div', { class: 'card pad stack-sm', style: cur ? { outline: '2px solid var(--orange)' } : {} }, h('div', { class: 'row', style: { justifyContent: 'space-between' } }, h('div', { class: 'strong' }, w[0]), h('span', { class: 'badge' + (v >= 4 ? ' green' : '') }, w[1])),
        h('div', { class: 'small' }, h('b', null, 'Technical: '), w[2]), h('div', { class: 'small' }, h('b', null, 'Mental: '), w[3]), h('div', { class: 'small muted' }, 'Milestone: ' + w[4]),
        h('div', { class: 'row', style: { gap: '8px' } }, h('span', { class: 'small muted' }, 'Readiness'), selectEl(['0', '1', '2', '3', '4', '5'].map(n => ({ value: n, label: n === '0' ? 'Not rated' : n })), String(v), x => { rd[k] = x; save(); }))); })) : null,
      sectionCard('Final readiness check', 'Rate each from 1 to 5 in event week. Below 4 on any row, name the specific gap.', e ? h('div', { class: 'stack' }, SHOW_READINESS.map(r => h('div', { class: 'stack-sm' }, h('div', { class: 'strong' }, r[1]), h('div', { class: 'muted small' }, r[2]), h('div', { class: 'row', style: { gap: '8px' } }, selectEl(['0', '1', '2', '3', '4', '5'].map(n => ({ value: n, label: n === '0' ? 'Not rated' : n })), String(rd['r_' + r[0]] || 0), x => { rd['r_' + r[0]] = x; save(); }), bindText(rd, 'rn_' + r[0], { rows: 1, placeholder: 'Specific gap or note' }))))) : h('p', { class: 'muted' }, 'Choose an event.'))); } } } };
