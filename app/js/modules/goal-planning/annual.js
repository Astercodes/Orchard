import { h, icon, pageHead, bindText, seg, callout, emptyState, toast, uid, pct, field, modal } from '../../lib/dom.js';
import { AREAS, AREA, goalQuality } from '../../data/areas.js';
import { VISION_QS, PROFILE_QS, QUARTERS, QUARTER_REVIEW, YEAR_END } from '../../data/prompts.js';
import { WORD_SUGGESTIONS } from '../../data/habits.js';
import { today, ageOn, parse } from '../../lib/dates.js';
import { areaIcon, areaDot, stat, sectionCard, featureLayout } from './common.js';

const CP = [{ value: 'pending', label: 'Pending' }, { value: 'done', label: 'Achieved', color: 'green' }, { value: 'partial', label: 'Partial', color: 'amber' }, { value: 'missed', label: 'Missed', color: 'red' }];
const CP_CYCLE = ['pending', 'done', 'partial', 'missed'];
const cpClass = s => s === 'done' ? 'done' : s === 'partial' ? 'partial' : s === 'missed' ? 'missed' : '';
let vStep = 0;

function yearOf(ctx) { return ctx.store.state.settings.annualYear || today().getFullYear(); }
function planOf(data, y) {
  const a = data.annual[y] || (data.annual[y] = {});
  a.profile = a.profile || {}; a.vision = a.vision || {}; a.areas = a.areas || {}; a.wishes = a.wishes || { items: [], dream: '', word: '' }; a.qreviews = a.qreviews || {}; a.review = a.review || {};
  AREAS.forEach(ar => { a.areas[ar.id] = a.areas[ar.id] || { why: '', goals: [] }; });
  return a;
}
const goalsFilled = a => AREAS.reduce((n, ar) => n + a.areas[ar.id].goals.filter(g => g.text.trim()).length, 0);
const visionDone = a => VISION_QS.every(q => (a.vision[q.id] || '').trim()) && (a.vision.word || '').trim();

export function render(ctx) {
  const y = yearOf(ctx), a = planOf(ctx.data, y), [sec = 'overview', arg] = ctx.parts;
  const child = ctx.child, age = ageOn(child.dob, new Date(y, 0, 1));
  const areaState = ar => { const g = a.areas[ar.id].goals.filter(x => x.text.trim()); return g.length ? (g.every(x => x.success.trim() && x.parent.trim()) ? 'done' : 40) : 0; };
  const steps = [
    { id: 'overview', label: 'Overview', group: 'Plan', state: '' },
    { id: 'vision', label: 'Annual vision', state: visionDone(a) ? 'done' : (a.vision.become ? 50 : 0) },
    ...AREAS.map((ar, i) => ({ id: 'area/' + ar.id, label: ar.name, group: i === 0 ? 'Life areas' : null, state: areaState(ar) })),
    { id: 'wishes', label: "Child's wishes", group: 'Together', state: a.wishes.items.some(w => w.text.trim()) ? 'done' : 0 },
    { id: 'quarterly', label: 'Quarterly view', group: 'Through the year', state: '' },
    { id: 'review', label: 'Year-end reflection', group: 'Close the year', state: YEAR_END.every(([k]) => (a.review[k] || '').trim()) ? 'done' : (Object.values(a.review).some(Boolean) ? 40 : 0) },
  ];
  const cur = sec === 'area' ? 'area/' + arg : sec;
  let body;
  if (sec === 'vision') body = vision(ctx, a, y, age);
  else if (sec === 'area') body = areaPage(ctx, a, AREA[arg] || AREAS[0], y);
  else if (sec === 'wishes') body = wishes(ctx, a, y, age);
  else if (sec === 'quarterly') body = quarterly(ctx, a, y);
  else if (sec === 'review') body = yearEnd(ctx, a, y);
  else body = overview(ctx, a, y, age);
  const yr = h('div', { class: 'row', style: { gap: '4px' } }, h('button', { class: 'btn sm', onclick: () => { ctx.store.state.settings.annualYear = y - 1; ctx.store.save(); ctx.rerender(); } }, icon('chevL', 16)), h('span', { class: 'badge navy', style: { height: '30px', padding: '0 12px', fontSize: '13px' } }, y), h('button', { class: 'btn sm', onclick: () => { ctx.store.state.settings.annualYear = y + 1; ctx.store.save(); ctx.rerender(); } }, icon('chevR', 16)));
  return h('div', null,
    pageHead({ eyebrow: 'Goal Planner OS · Annual Goal Planner', title: 'Annual Goal Planner', sub: 'Completed once a year, on the birthday or at the start of the school year. It holds the vision every monthly and weekly plan is built from.', actions: yr }),
    featureLayout({ base: 'goal-planning/annual', steps, current: cur, content: body }));
}

// ---------- Overview
function overview(ctx, a, y, age) {
  const gf = goalsFilled(a), qd = []; let pend = 0, ach = 0;
  AREAS.forEach(ar => a.areas[ar.id].goals.forEach(g => (g.q || []).forEach(c => { if (c.status === 'done') ach++; else if (c.status === 'pending' && c.text) pend++; })));
  const word = a.vision.word;
  const prog = [visionDone(a), gf > 0, a.wishes.items.some(w => w.text.trim()), Object.values(a.qreviews).some(q => Object.values(q).some(Boolean)), Object.values(a.review).some(Boolean)];
  const next = !(a.vision.become) ? ['vision', 'Write the annual vision', 'Vision precedes planning. Take a full quiet hour. This is the most important section.'] : !visionDone(a) ? ['vision', 'Finish the vision', 'A few questions remain, including the Word of the Year.'] : gf === 0 ? ['area/academics', 'Set goals for the first life area', 'Start with one goal per area in your first year.'] : null;
  return h('div', { class: 'stack-lg' },
    word ? h('div', { class: 'card pad-lg', style: { display: 'flex', alignItems: 'center', gap: '28px', flexWrap: 'wrap', background: 'linear-gradient(135deg,#FFF3E9,#FFE6F3)', borderColor: '#FFD9C4' } },
      h('div', null, h('div', { class: 'eyebrow' }, h('i'), `Word of ${y}`), h('div', { class: 'word-big', style: { marginTop: '8px' } }, word)),
      h('div', { class: 'grow', style: { minWidth: '240px' } }, h('p', { class: 'muted' }, 'Return to it when the year becomes difficult or uncertain. It guides every goal you set.'), a.vision.important ? h('p', { style: { marginTop: '10px', fontFamily: 'var(--display)', fontSize: '18px' } }, '"', a.vision.important, '"') : null)) : null,
    next ? callout('gold', 'sparkles', next[1], next[2], h('a', { class: 'btn gold sm', href: '#/goal-planning/annual/' + next[0], style: { alignSelf: 'center' } }, 'Continue', icon('arrowR', 14))) : null,
    h('div', { class: 'grid g4' }, stat('Vision', visionDone(a) ? 'Complete' : a.vision.become ? 'In progress' : 'Not started', '6 questions and a word', 'sparkles'), stat('Goals set', gf, `across ${AREAS.filter(ar => a.areas[ar.id].goals.some(g => g.text.trim())).length} of 10 areas`, 'target'), stat('Checkpoints achieved', ach, `${pend} still pending`, 'checkCircle'), stat("Child's wishes", a.wishes.items.filter(w => w.text.trim()).length, age != null && age < 5 ? 'Opens from age 5' : 'In their own words', 'message')),
    sectionCard('The year at a glance', 'Every goal, with its four quarterly checkpoints', h('div', { class: 'scroll-x' }, qMatrix(ctx, a, true))),
    h('div', { class: 'grid g4' }, QUARTERS.map(q => h('div', { class: 'card pad' }, h('div', { class: 'eyebrow' }, `Q${q.q} · ${q.months}`), h('div', { class: 'h3', style: { margin: '8px 0 4px' } }, q.name), h('p', { class: 'muted small' }, q.text)))),
    h('div', { class: 'grid g3' }, [['Vision section', '30 to 45 min', 'The most important section. Take a full quiet hour.'], ['Each life area', '5 to 10 min', '10 areas × 7 min = about 70 min, over two sittings.'], ["Child's wishes", '20 to 30 min', 'A relaxed conversation. This one cannot be rushed.']].map(x => h('div', { class: 'card pad' }, h('div', { class: 'row between' }, h('b', null, x[0]), h('span', { class: 'badge' }, x[1])), h('p', { class: 'muted small', style: { marginTop: '6px' } }, x[2])))));
}

// ---------- Vision (guided)
function vision(ctx, a, y, age) {
  const total = PROFILE_QS.length ? 8 : 7; // 0 profile, 1..6 questions, 7 word
  vStep = Math.min(vStep, total - 1);
  const go = n => { vStep = Math.max(0, Math.min(total - 1, n)); ctx.rerender(); };
  const prev = ctx.data.annual[y - 1], ref = prev && prev.review && (prev.review.nextVision || prev.review.focus) ? prev.review : null;
  let stage;
  if (vStep === 0) {
    stage = h('div', null, h('div', { class: 'eyebrow' }, h('i'), 'Child profile & planning year'), h('h2', { class: 'vision-q', style: { marginTop: '10px' } }, `Let's anchor ${y} to ${ctx.child.name.split(' ')[0]}.`), h('p', { class: 'vision-help' }, 'A few key facts about this child this year. They anchor every goal that follows.'),
      h('div', { class: 'grid g2', style: { marginTop: '22px' } }, PROFILE_QS.map(([k, label]) => field(label, bindText(a.profile, k, { rows: 2, placeholder: '…' })))),
      ref ? h('div', { style: { marginTop: '20px' } }, callout('blue', 'rotate', `From ${y - 1}'s year-end reflection`, [ref.focus ? `Life area needing most focus: ${ref.focus}. ` : '', ref.nextVision ? `Your bridge: "${ref.nextVision}"` : ''].join(''))) : null);
  } else if (vStep <= 6) {
    const q = VISION_QS[vStep - 1];
    stage = h('div', null, h('div', { class: 'eyebrow' }, h('i'), `Vision · question ${vStep} of 6`), h('h2', { class: 'vision-q', style: { marginTop: '10px' } }, q.q), h('p', { class: 'vision-help' }, q.help),
      h('div', { style: { marginTop: '22px' } }, (() => { const ta = bindText(a.vision, q.id, { rows: 5, placeholder: 'Write honestly…', cls: 'vision-ta' }); return ta; })()),
      h('div', { class: 'vision-prompts' }, q.chips.map(c => h('button', { onclick: e => { const ta = e.target.closest('.vision-stage').querySelector('textarea'); ta.value = (ta.value ? ta.value + ' ' : '') + c; ta.dispatchEvent(new Event('input')); ta.focus(); } }, c))));
  } else {
    stage = h('div', null, h('div', { class: 'eyebrow' }, h('i'), 'Word of the year'), h('h2', { class: 'vision-q', style: { marginTop: '10px' } }, 'One word to define this child\'s year.'), h('p', { class: 'vision-help' }, 'Choose it carefully. It will surface throughout the app and guide you when the year becomes difficult.'),
      h('div', { style: { margin: '24px 0 14px' } }, h('input', { class: 'input', style: { fontSize: '28px', fontFamily: 'var(--display)', padding: '14px 18px', maxWidth: '360px' }, placeholder: 'Your word', value: a.vision.word || '', oninput: e => { a.vision.word = e.target.value.trim(); ctx.store.save(); } })),
      h('div', { class: 'vision-prompts' }, WORD_SUGGESTIONS.map(w => h('button', { onclick: () => { a.vision.word = w; ctx.store.save(); ctx.rerender(); } }, w))));
  }
  return h('div', { class: 'card pad-lg' }, h('div', { class: 'vision-stage' },
    h('div', { class: 'dots', style: { marginBottom: '28px' } }, Array.from({ length: total }, (_, i) => h('i', { class: i <= vStep ? 'on' : '' }))), stage,
    h('div', { class: 'row between', style: { marginTop: '28px' } }, h('button', { class: 'btn', disabled: vStep === 0, onclick: () => go(vStep - 1) }, icon('arrowL', 15), 'Back'),
      vStep < total - 1 ? h('button', { class: 'btn primary', onclick: () => go(vStep + 1) }, 'Continue', icon('arrowR', 15)) : h('button', { class: 'btn gold', onclick: () => { if (!a.vision.word) { toast('Choose a word first', 'info'); return; } toast('Vision saved'); ctx.go('goal-planning/annual/area/academics'); } }, 'Finish & set goals', icon('arrowR', 15)))));
}

// ---------- Life area page
function areaPage(ctx, a, ar, y) {
  const ap = a.areas[ar.id], wishes = a.wishes.items.filter(w => w.area === ar.id && w.text.trim());
  const addGoal = () => { ap.goals.push({ id: uid('ag'), text: '', success: '', parent: '', q: QUARTERS.map(() => ({ text: '', status: 'pending' })) }); ctx.store.save(); ctx.rerender(); };
  const idx = AREAS.indexOf(ar), nextA = AREAS[idx + 1];
  return h('div', { class: 'stack-lg' },
    h('div', { class: 'card pad', style: { display: 'flex', gap: '16px', alignItems: 'center', borderLeft: `4px solid ${ar.color}` } }, areaIcon(ar.id, 22, ''), h('div', { class: 'grow' }, h('h2', { class: 'h2' }, ar.name), h('p', { class: 'muted small' }, ar.blurb)), h('span', { class: 'badge' }, `${ap.goals.length} / 3 goals`)),
    wishes.length ? callout('gold', 'message', "From the child's wishes", wishes.map(w => `“${w.text}”`).join('  ·  ')) : null,
    sectionCard(`Why ${ar.name} deserves focus this year`, 'One sentence', bindText(ap, 'why', { rows: 2, placeholder: 'Be honest about why this area matters for this child now.' })),
    ap.goals.map((g, i) => h('article', { class: 'card' },
      h('div', { class: 'card-head' }, h('div', { class: 'goal-slot', style: { color: ar.color } }, `Goal ${i + 1}`), h('div', { class: 'grow' }), h('button', { class: 'btn ghost sm', onclick: () => { ap.goals.splice(i, 1); ctx.store.save(); ctx.rerender(); } }, icon('trash', 15))),
      h('div', { class: 'stack', style: { padding: '18px 20px' } }, (() => { const q = h('div', { class: 'q-hint' }); const set = v => { const r = goalQuality(v); q.replaceChildren(...(r ? [icon(r.ok ? 'check' : 'info', 14), r.msg] : [])); q.className = 'q-hint' + (r && r.ok ? ' ok' : ''); q.style.display = r ? 'flex' : 'none'; }; set(g.text);
        return h('div', { class: 'stack-sm' }, h('div', { class: 'mini-label' }, 'Annual goal: be specific and measurable'), bindText(g, 'text', { rows: 2, placeholder: '"Maintain a B average in Maths and read one non-fiction book per month"', cls: 'goal-title', onInput: set }), q); })(),
        h('div', { class: 'grid g2' }, h('div', null, h('div', { class: 'mini-label' }, 'What success looks like at year-end'), bindText(g, 'success', { rows: 2, placeholder: 'Present tense, as if the year has ended.' })), h('div', null, h('div', { class: 'mini-label' }, 'How you as parent will support it'), bindText(g, 'parent', { rows: 2, placeholder: 'An action, not an intention.' }))),
        h('div', null, h('div', { class: 'mini-label' }, 'Quarterly checkpoints'), h('div', { class: 'chk-grid' }, QUARTERS.map((qq, qi) => { const c = g.q[qi] || (g.q[qi] = { text: '', status: 'pending' });
          return h('div', { class: 'chk ' + cpClass(c.status) }, h('div', { class: 'row between' }, h('span', { class: 'q' }, `Q${qq.q}`), h('span', { class: 'qn' }, qq.months)), bindText(c, 'text', { rows: 2, placeholder: 'A milestone, not a task', cls: 'sm' }),
            h('select', { class: 'select sm', onchange: e => { c.status = e.target.value; ctx.store.save(); ctx.rerender(); } }, CP.map(o => h('option', { value: o.value, selected: o.value === c.status }, o.label)))); })))))),
    ap.goals.length < 3 ? h('button', { class: 'add-goal', onclick: addGoal }, icon('plus', 16), ap.goals.length ? 'Add another goal' : `Add a ${ar.name} goal`) : null,
    ap.goals.length ? h('div', { class: 'row between' }, h('span', { class: 'muted small' }, 'Autosaved'), nextA ? h('a', { class: 'btn primary', href: `#/goal-planning/annual/area/${nextA.id}` }, `Next: ${nextA.name}`, icon('arrowR', 15)) : h('a', { class: 'btn gold', href: '#/goal-planning/annual/wishes' }, "Child's wishes", icon('arrowR', 15))) : null);
}

// ---------- Child's wishes
function wishes(ctx, a, y, age) {
  const w = a.wishes, first = ctx.child.name.split(' ')[0];
  const gate = age != null && age < 5 && !ctx.store.state.settings.wishOpen;
  if (gate) return h('div', { class: 'card' }, emptyState('message', `Child's wishes open at age 5`, `${first} is ${age}. From age five, children can say what they want to learn, try and achieve, and goals they choose for themselves are pursued with far more persistence.`, h('button', { class: 'btn', onclick: () => { ctx.store.state.settings.wishOpen = true; ctx.store.save(); ctx.rerender(); } }, 'Open anyway')));
  if (!w.items.length) w.items.push({ text: '', area: '', onPlan: 'no', note: '' }, { text: '', area: '', onPlan: 'no', note: '' }, { text: '', area: '', onPlan: 'no', note: '' });
  const aOpts = [{ value: '', label: 'Which area?' }, ...AREAS.map(x => ({ value: x.id, label: x.name }))];
  return h('div', { class: 'stack-lg' },
    h('div', { class: 'crayon' }, h('div', { class: 'eyebrow' }, h('i'), `This is my year · age ${age ?? '?'}`), h('h2', { class: 'page-title', style: { marginTop: '8px' } }, `Hi ${first}! What do you want to do, learn, try and achieve this year?`),
      h('p', { class: 'muted', style: { marginTop: '8px', maxWidth: '60ch' } }, 'Parents: sit beside your child, not opposite. Write exactly what they say, without editing or redirecting. Ages 5 to 8: you are the scribe. Ages 8+: they write.')),
    h('div', { class: 'card pad stack' },
      h('div', { class: 'row', style: { fontSize: '11px', fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--muted)' } }, h('div', { style: { flex: 2 } }, 'What I want to do or achieve'), h('div', { style: { width: '170px' } }, 'Area of my life'), h('div', { style: { width: '130px' } }, 'On the plan?'), h('div', { style: { flex: 1.2 } }, 'Mum/Dad note'), h('div', { style: { width: '32px' } })),
      w.items.map((it, i) => h('div', { class: 'wish-row' }, bindText(it, 'text', { rows: 1, placeholder: 'I want to…' }),
        h('select', { class: 'select', onchange: e => { it.area = e.target.value; ctx.store.save(); } }, aOpts.map(o => h('option', { value: o.value, selected: o.value === it.area }, o.label))),
        h('select', { class: 'select', onchange: e => { it.onPlan = e.target.value; ctx.store.save(); } }, [['no', 'Not yet'], ['yes', 'Yes']].map(([v, l]) => h('option', { value: v, selected: v === it.onPlan }, l))),
        bindText(it, 'note', { rows: 1, placeholder: '…' }), h('button', { class: 'btn ghost sm', onclick: () => { w.items.splice(i, 1); ctx.store.save(); ctx.rerender(); } }, icon('x', 15)))),
      w.items.length < 12 ? h('button', { class: 'add-goal', onclick: () => { w.items.push({ text: '', area: '', onPlan: 'no', note: '' }); ctx.store.save(); ctx.rerender(); } }, icon('plus', 16), 'Add another wish') : null),
    h('div', { class: 'grid g2' }, sectionCard('My biggest dream for this year is…', 'As big as you want', bindText(w, 'dream', { rows: 3, placeholder: 'Write it here' })), sectionCard('My word for this year', null, bindText(w, 'word', { multiline: false, placeholder: 'One word' }))),
    callout('blue', 'info', 'After the session', 'Open each life-area page. Where a wish matches an area, it now appears at the top of that page. Return here at every quarterly review and ask which wish is closest to happening.'));
}

// ---------- Quarterly view
function qMatrix(ctx, a, compact) {
  const cells = [h('div'), ...QUARTERS.map(q => h('div', { class: 'mini-label', style: { justifyContent: 'center' } }, `Q${q.q} · ${q.months}`))];
  const any = AREAS.some(ar => a.areas[ar.id].goals.some(g => g.text.trim()));
  if (!any) return emptyState('target', 'No goals yet', 'Set goals on the life-area pages and they appear here.', h('a', { class: 'btn gold', href: '#/goal-planning/annual/area/academics' }, 'Set first goals'));
  AREAS.forEach(ar => { const gs = a.areas[ar.id].goals.filter(g => g.text.trim()); if (!gs.length) return;
    cells.push(h('a', { href: '#/goal-planning/annual/area/' + ar.id, class: 'row', style: { fontWeight: 650, fontSize: '13px' } }, areaIcon(ar.id, 14, 'sm'), ar.name));
    QUARTERS.forEach((q, qi) => cells.push(h('div', { class: 'stack-sm' }, gs.map((g, gi) => { const c = (g.q || [])[qi] || { status: 'pending', text: '' };
      return h('button', { class: 'qm-cell ' + cpClass(c.status), style: { textAlign: 'left', cursor: compact ? 'default' : 'pointer' }, title: g.text, onclick: () => { if (compact) return; c.status = CP_CYCLE[(CP_CYCLE.indexOf(c.status) + 1) % 4]; ctx.store.save(); ctx.rerender(); } },
        h('div', { class: 'row between' }, h('b', { style: { fontSize: '11px' } }, `Goal ${gi + 1}`), h('span', { class: 'tiny muted' }, CP.find(o => o.value === c.status).label)), h('span', { class: 'tiny', style: { color: 'var(--ink-2)' } }, c.text || '·')); }))));
  });
  return h('div', { class: 'qmatrix' }, cells);
}
function quarterly(ctx, a, y) {
  const t = today(), curQ = t.getFullYear() === y ? Math.floor(t.getMonth() / 3) + 1 : 1;
  const sel = ctx.store.state.settings.annualQ || curQ; const rq = a.qreviews[sel] || (a.qreviews[sel] = {});
  const Q = QUARTERS[sel - 1];
  const dueNote = sel === curQ ? 'This quarter' : sel < curQ ? 'Past' : 'Upcoming';
  return h('div', { class: 'stack-lg' },
    sectionCard('Quarterly master view', 'All ten areas × four quarters. Click a checkpoint to cycle its status.', h('div', { class: 'scroll-x' }, qMatrix(ctx, a, false))),
    h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('div', { class: 'grow' }, h('h3', null, 'Quarterly review'), h('div', { class: 'sub' }, '20 to 30 minutes at the start of each quarter')), seg({ options: QUARTERS.map(q => ({ value: q.q, label: `Q${q.q}` })), value: sel, onChange: v => { ctx.store.state.settings.annualQ = v; ctx.store.save(); ctx.rerender(); } })),
      h('div', { class: 'stack', style: { padding: '18px 20px' } }, h('div', { class: 'row' }, h('span', { class: 'badge gold' }, dueNote), h('b', null, Q.name), h('span', { class: 'muted small' }, Q.months)),
        QUARTER_REVIEW[sel].map((q, i) => h('div', null, h('div', { class: 'mini-label' }, q), bindText(rq, 'q' + i, { rows: 2, placeholder: 'Your answer…' }))),
        h('div', { class: 'callout' }, h('div', { class: 'ico', style: { background: 'var(--grey-bg)' } }, icon('message', 15)), h('div', null, h('div', { class: 't' }, "Ask your child"), h('div', { class: 'd' }, "Open the Child's Wishes page. Which of your wishes is closest to happening?"))))));
}

// ---------- Year-end
function yearEnd(ctx, a, y) {
  const filled = YEAR_END.filter(([k]) => (a.review[k] || '').trim()).length;
  return h('div', { class: 'stack-lg' },
    callout('gold', 'heart', 'Not a performance review', 'An honest, compassionate accounting of a year in a child\'s life. It becomes a permanent record in the Memory & Legacy Vault, and its bridge feeds next year\'s vision.', h('span', { class: 'badge navy', style: { alignSelf: 'center' } }, `${filled}/${YEAR_END.length}`)),
    YEAR_END.map(([k, title, help], i) => h('div', { class: 'card pad' + (k === 'letter' ? ' letter' : '') }, h('div', { class: 'row', style: { marginBottom: '4px' } }, h('span', { class: 'goal-slot' }, String(i + 1).padStart(2, '0')), h('h3', { class: 'h3' }, title)), h('p', { class: 'muted small', style: { marginBottom: '10px' } }, help),
      k === 'grew' || k === 'focus' ? h('select', { class: 'select', style: { marginBottom: '8px' }, onchange: e => { a.review[k] = e.target.value; ctx.store.save(); } }, [['', 'Choose an area'], ...AREAS.map(x => [x.name, x.name])].map(([v, l]) => h('option', { value: v, selected: v === a.review[k] }, l))) : null,
      k === 'grew' || k === 'focus' ? bindText(a.review, k + 'Why', { rows: 2, placeholder: 'Why?' }) : bindText(a.review, k, { rows: k === 'letter' ? 8 : 3, placeholder: 'Write freely…' }))));
}
