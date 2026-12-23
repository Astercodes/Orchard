// Big Questions & Beliefs: a question board and a creed in the child's own words.
import { h, icon, page, cols, saver, form, uid, todayISO, dm, ageOfChild, del, empty, stars, tally, bar, today, ago } from './ui.js';
import { stat, sectionCard } from '../goal-planning/common.js';
import { callout } from '../../lib/dom.js';
import { Q_CATS, Q_FROM, BAND_NAMES, bandOf, PROMPTS, SPIRIT_RULES } from './bank.js';

const LANES = [['Open', 'Not yet talked through', '#F52390'], ['Exploring', 'We are looking into it', '#F5781E'], ['Settled for now', 'An answer the child owns', '#101013']];
const SRC = ['Our family tradition', 'A teaching or text', 'My own thinking', 'Someone I trust', 'Not sure yet'];

export function render(ctx) {
  const C = cols(ctx, 'questions', ['questions', 'beliefs']), Q = C.questions, B = C.beliefs, save = saver(ctx), band = bandOf(ageOfChild(ctx.child)), child = ctx.role === 'child';
  const sections = [{ id: 'board', label: 'Question board', group: 'Questions', badge: Q.length || null }, { id: 'creed', label: 'What I believe', badge: B.length || null }, { id: 'starters', label: 'Ask tonight' }, { id: 'rules', label: 'Guiding principles' }];
  const move = (q, to) => { q.status = to; save(); };
  const noteCard = q => h('div', { class: 'sp-note stack-sm' },
    h('div', { class: 'strong' }, q.question), h('div', { class: 'tiny muted' }, `${q.cat} · ${dm(q.date)} · ${q.from || ''}`),
    q.answer ? h('div', { class: 'small' }, h('b', null, 'We said: '), q.answer) : null, q.thinks ? h('div', { class: 'small' }, h('b', null, 'They think: '), q.thinks) : null, q.explore ? h('div', { class: 'small muted' }, 'Next: ' + q.explore) : null,
    h('details', null, h('summary', { class: 'tiny muted', style: { cursor: 'pointer' } }, 'Edit notes'), h('div', { class: 'stack-sm', style: { marginTop: '8px' } },
      ...[['answer', 'What we said'], ['thinks', 'What the child thinks now'], ['explore', 'Where to look next']].map(([k, l]) => h('label', { class: 'field' }, h('span', { class: 'label' }, l), h('textarea', { class: 'textarea', rows: 2, oninput: e => { q[k] = e.target.value; ctx.store.save(); } }, q[k] || ''))))),
    h('div', { class: 'row', style: { gap: '6px', flexWrap: 'wrap' } }, LANES.filter(l => l[0] !== q.status).map(l => h('button', { class: 'pill-btn', onclick: () => move(q, l[0]) }, icon('arrowR', 12), l[0])), child ? null : del(q.question, () => { Q.splice(Q.indexOf(q), 1); save(); })));
  const view = cur => {
    if (cur === 'board') return h('div', { class: 'stack-lg' },
      h('div', { class: 'grid g4' }, stat('Questions kept', Q.length, `${Q.filter(q => q.status === 'Open').length} waiting`, 'message'), stat('Settled for now', Q.filter(q => q.status === 'Settled for now').length, 'answers the child owns', 'checkCircle'), stat('This quarter', Q.filter(q => ago(q.date) <= 90 && ago(q.date) >= 0).length, 'asked in 90 days', 'calendar'), stat('Most asked about', tally(Q, q => q.cat)[0]?.[0] || '·', 'theme', 'compass')),
      form('q-add', [{ k: 'question', label: 'The question, in the child\'s own words', req: true, ph: 'Why do people pray?' }, { k: 'date', label: 'Date asked', t: 'date', def: todayISO }, { k: 'cat', label: 'About', t: 'sel', opts: Q_CATS }, { k: 'from', label: 'Where it came from', t: 'sel', opts: Q_FROM }],
        { title: 'Catch a question', sub: 'Write it down before you answer it. It lands in Open.', add: 'Add to the board', compact: true, onAdd: d => { Q.push({ id: uid('sq'), ...d, status: 'Open', answer: '', thinks: '', explore: '' }); save(); } }),
      Q.length ? h('div', { class: 'sp-board' }, LANES.map(([n, sub, col]) => h('div', { class: 'sp-col' }, h('h4', { style: { color: col } }, `${n} · ${Q.filter(q => q.status === n).length}`), h('div', { class: 'tiny muted' }, sub), ...Q.filter(q => q.status === n).sort((a, b) => b.date.localeCompare(a.date)).map(noteCard)))) : empty('message', 'Start with one question', 'The next time your child asks something big at bedtime, write it here first.'));
    if (cur === 'creed') return h('div', { class: 'stack-lg' },
      callout('blue', 'bulb', 'A creed in their own words', 'Not what they were told to believe. What they say they believe today, and how sure they are. It will change, and that is the point.'),
      form('b-add', [{ k: 'belief', label: 'I believe…', t: 'area', req: true }, { k: 'source', label: 'It comes from', t: 'sel', opts: SRC }, { k: 'date', label: 'Date', t: 'date', def: todayISO }], { add: 'Add to my creed', onAdd: d => { B.push({ id: uid('sb'), ...d, sure: 3, change: '' }); save(); } }),
      B.length ? h('div', { class: 'grid g2' }, [...B].sort((a, b) => b.date.localeCompare(a.date)).map(b => h('div', { class: 'card pad stack-sm', style: { borderTop: '4px solid ' + (b.sure >= 4 ? '#F5781E' : b.sure <= 2 ? '#101013' : '#F52390') } },
        h('div', { style: { fontSize: '17px', fontWeight: 600 } }, 'I believe ' + b.belief.replace(/^i believe\s*/i, '')), h('div', { class: 'tiny muted' }, `${b.source} · ${dm(b.date)}`),
        h('div', { class: 'row', style: { gap: '10px' } }, h('span', { class: 'small' }, 'How sure?'), stars(b.sure || 0, v => { b.sure = v; save(); })),
        h('label', { class: 'field' }, h('span', { class: 'label' }, 'Has this changed?'), h('textarea', { class: 'textarea', rows: 2, oninput: e => { b.change = e.target.value; ctx.store.save(); } }, b.change || '')),
        child ? null : del(b.belief, () => { B.splice(B.indexOf(b), 1); save(); })))) : empty('bulb', 'Nothing here yet', 'One honest sentence is enough.'));
    if (cur === 'starters') return h('div', { class: 'stack-lg' },
      callout('gold', 'message', 'Ask one, then wait', 'Wait longer than feels comfortable. Answer your own question only after the child has answered theirs.'),
      BAND_NAMES.map((n, i) => sectionCard(n + (i === band ? ' (this child)' : ''), null, h('div', { class: 'stack-sm' }, PROMPTS[i].map(p => h('div', { class: 'row between', style: { gap: '10px' } }, h('span', null, p), h('button', { class: 'pill-btn', onclick: () => { Q.push({ id: uid('sq'), question: p, date: todayISO(), cat: 'Other', from: 'A parent wondered', status: 'Open', answer: '', thinks: '', explore: '' }); save(); } }, icon('plus', 12), 'Put on the board')))))));
    return h('div', { class: 'stack-lg' }, sectionCard('Five principles', null, h('div', { class: 'stack-sm' }, SPIRIT_RULES.map(p => h('div', { class: 'enrich-row' }, h('div', { class: 'grow' }, h('div', { class: 'strong' }, p[0]), h('div', { class: 'muted small' }, p[1])))))));
  };
  return page(ctx, 'questions', { eyebrow: 'Big Questions', title: 'Big Questions & Beliefs', sub: 'Children ask the biggest questions at bedtime and in the car. Catch them on the board, answer honestly, and let the child see what they believe taking shape.', sections, view });
}
