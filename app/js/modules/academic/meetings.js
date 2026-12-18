import { h, icon, pageHead, bindText, seg, callout, emptyState, toast, field, selectEl, pct, uid, confirmBox, touch } from '../../lib/dom.js';
import { radar } from '../../lib/charts.js';
import { today, iso, parse, fmt, fmtLong } from '../../lib/dates.js';
import { stat, sectionCard, featureLayout } from '../goal-planning/common.js';
import { acad, MEETING_TYPES, RATING_DIMS, SUPPORT, PREP_STARTERS, newMeeting, meetingAvg } from './model.js';

const SCALE = ['Significantly below', 'Below', 'As expected', 'Above', 'Significantly above'];

export function render(ctx) {
  const a = acad(ctx.data), [id, sec = 'prep'] = ctx.parts; if (id === 'new') { const m = newMeeting(ctx.child); a.meetings.push(m); ctx.store.save(); ctx.go(`academic/meetings/${m.id}/identity`); return h('div'); }
  const m = a.meetings.find(x => x.id === id); if (!m) return list(ctx, a);
  const save = () => { ctx.store.save(); ctx.rerender(); };
  const steps = [{ id: 'prep', label: 'Before: my questions', group: 'Prepare', state: m.prep.length ? 'done' : 0 }, { id: 'identity', label: 'A · Meeting identity', group: 'During', state: m.teacher ? 'done' : 0 }, { id: 'assessment', label: 'B · Teacher\'s assessment', state: pct(Object.keys(m.ratings).length, 8) }, { id: 'narrative', label: 'C · Overall comment', state: m.narrative.comment ? 'done' : 0 },
    { id: 'concerns', label: 'D · Concerns raised', state: m.concerns.teacher || m.concerns.parent ? 'done' : 0 }, { id: 'targets', label: 'E · Targets set', state: pct(m.targets.filter(t => t.text).length, 3) }, { id: 'actions', label: 'F · Agreed actions', state: m.actions.parent || m.actions.teacher ? 'done' : 0 },
    { id: 'reflect', label: 'H to J · Reflect & advocate', group: 'After', state: m.reflection.quality ? 'done' : 0 }];
  const view = { prep, identity, assessment, narrative, concerns, targets, actions, reflect }[sec] || prep;
  return h('div', null, pageHead({ eyebrow: 'Academic Command Center · Parent-Teacher Notes', title: m.teacher ? `${m.teacher}${m.subject ? ' · ' + m.subject : ''}` : 'New meeting note', sub: `${fmtLong(parse(m.date))} · ${m.type}`, actions: [h('a', { class: 'btn', href: '#/academic/meetings' }, icon('chevR', 14, 'rot-back'), 'All meetings')] }),
    m.flag.on && !m.flag.resolved ? callout('red', 'flag', 'Concern flagged', m.flag.reason || 'This concern stays on your dashboard until resolved.') : null,
    featureLayout({ base: `academic/meetings/${m.id}`, steps, current: sec, content: view(ctx, a, m, save) }));
}

function list(ctx, a) {
  const q = ctx.store.state.settings.mtQuery || '', ms = [...a.meetings].sort((x, y) => y.date.localeCompare(x.date)).filter(m => !q || (m.teacher + ' ' + m.subject + ' ' + m.type + ' ' + m.date).toLowerCase().includes(q.toLowerCase()));
  const flags = a.meetings.filter(m => m.flag.on && !m.flag.resolved);
  const box = h('input', { class: 'input', placeholder: 'Search by teacher, subject, type or date', value: q, oninput: e => { ctx.store.state.settings.mtQuery = e.target.value; ctx.store.save(); clearTimeout(box._t); box._t = setTimeout(() => { ctx.rerender(); setTimeout(() => { const el = document.querySelector('.mt-search input'); el && (el.focus(), el.setSelectionRange(99, 99)); }, 0); }, 250); } });
  return h('div', null, pageHead({ eyebrow: 'Academic Command Center · Parent-Teacher Notes', title: 'Parent-Teacher Meeting Notes', sub: 'A chronological, searchable record of every meeting. A parent who arrives with documented evidence advocates from a fundamentally different position.', actions: [h('a', { class: 'btn gold', href: '#/academic/meetings/new' }, icon('plus', 16), 'New meeting note')] }),
    h('div', { class: 'stack-lg' },
      flags.length ? h('div', { class: 'stack-sm' }, flags.map(m => h('a', { href: `#/academic/meetings/${m.id}/reflect` }, callout('red', 'flag', `Open concern: ${m.teacher || 'Meeting'}${m.subject ? ' · ' + m.subject : ''}`, m.flag.reason || 'Flagged for formal follow-up', h('div', { style: { alignSelf: 'center' } }, icon('arrowR', 16)))))) : null,
      h('div', { class: 'grid g4' }, stat('Meetings', a.meetings.length, 'on record', 'message'), stat('Open concerns', flags.length, flags.length ? 'until resolved' : 'all clear', 'flag'), stat('Avg meeting quality', a.meetings.filter(m => m.reflection.quality).length ? (a.meetings.reduce((t, m) => t + (m.reflection.quality || 0), 0) / a.meetings.filter(m => m.reflection.quality).length).toFixed(1) + '/5' : '·', 'your rating', 'star'), stat('Targets open', a.meetings.reduce((t, m) => t + m.targets.filter(x => x.text && !x.done).length, 0), 'set at meetings', 'target')),
      h('div', { class: 'mt-search' }, box),
      ms.length ? h('div', { class: 'timeline' }, ms.map(m => { const avg = meetingAvg(m);
        return h('a', { class: 'tl-item card', href: `#/academic/meetings/${m.id}/${m.teacher ? 'identity' : 'prep'}` }, h('div', { class: 'tl-date' }, h('b', null, parse(m.date).getDate()), h('span', null, parse(m.date).toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }))),
          h('div', { class: 'grow' }, h('div', { class: 'row wrap' }, h('h3', { class: 'h3' }, m.teacher || 'Untitled meeting'), m.subject ? h('span', { class: 'badge' }, m.subject) : null, h('span', { class: 'badge gold' }, m.type), m.flag.on && !m.flag.resolved ? h('span', { class: 'badge red' }, h('span', { class: 'pip' }), 'Concern') : null), h('p', { class: 'muted small' }, m.narrative.comment ? m.narrative.comment.slice(0, 150) + (m.narrative.comment.length > 150 ? '…' : '') : 'No overall comment recorded yet.')),
          avg ? h('div', { class: 'tl-score' }, h('b', null, avg), h('span', null, 'avg /5')) : null, icon('chevR', 16)); }))
        : h('div', { class: 'card' }, emptyState('message', q ? 'No meetings match' : 'No meetings recorded', q ? 'Try a different search.' : 'Write your questions beforehand, fill the note during the meeting, and it files itself in date order.', q ? null : h('a', { class: 'btn gold', href: '#/academic/meetings/new' }, icon('plus', 16), 'New meeting note')))));
}

function prep(ctx, a, m, save) {
  const nq = { text: '' };
  return h('div', { class: 'stack-lg' }, callout('gold', 'bulb', 'A parent who attends with written questions gets more from every minute', 'Write them here the night before. During the meeting, note the answer beside each one.'),
    sectionCard('My questions', null, h('div', { class: 'stack' }, m.prep.length ? m.prep.map(p => h('div', { class: 'prep-row' }, h('div', { class: 'grow stack-sm' }, h('div', { class: 'strong small' }, p.text), bindText(p, 'answer', { rows: 2, placeholder: 'What the teacher said' })), h('button', { class: 'btn ghost sm', onclick: () => { m.prep = m.prep.filter(x => x.id !== p.id); save(); } }, icon('trash', 14)))) : h('p', { class: 'muted small' }, 'No questions yet. Start from a suggestion below.'),
      h('div', { class: 'row' }, h('input', { class: 'input', placeholder: 'Add a question', oninput: e => nq.text = e.target.value, onkeydown: e => { if (e.key === 'Enter' && nq.text.trim()) { m.prep.push({ id: uid('q'), text: nq.text.trim(), answer: '' }); save(); } } }), h('button', { class: 'btn primary', onclick: () => { if (!nq.text.trim()) return; m.prep.push({ id: uid('q'), text: nq.text.trim(), answer: '' }); save(); } }, 'Add')),
      h('div', { class: 'row wrap' }, PREP_STARTERS.filter(s => !m.prep.some(p => p.text === s)).map(s => h('button', { class: 'pill-btn', onclick: () => { m.prep.push({ id: uid('q'), text: s, answer: '' }); save(); } }, icon('plus', 12), s.length > 56 ? s.slice(0, 54) + '…' : s))))));
}

function identity(ctx, a, m, save) {
  const subs = a.subjects.map(s => s.name);
  return h('div', { class: 'stack-lg' }, sectionCard('A · Meeting identity', null, h('div', { class: 'stack' },
    h('div', { class: 'grid g3' }, field('Date of meeting', h('input', { class: 'input', type: 'date', value: m.date, onchange: e => { m.date = e.target.value; save(); } })), field('Teacher\'s name', bindText(m, 'teacher', { multiline: false })), field('Teacher\'s role', bindText(m, 'role', { multiline: false, placeholder: 'e.g. Form tutor, Head of Year' }))),
    h('div', { class: 'grid g3' }, field('Subject', h('div', null, h('input', { class: 'input', list: 'mt-subs', value: m.subject, placeholder: 'Subject or "General"', oninput: e => { m.subject = e.target.value; touch(); } }), h('datalist', { id: 'mt-subs' }, subs.map(s => h('option', { value: s }))))), field('School / setting', bindText(m, 'school', { multiline: false })), field('Year group', bindText(m, 'yearGroup', { multiline: false }))),
    h('div', { class: 'grid g3' }, field('Who attended', bindText(m, 'attended', { multiline: false, placeholder: 'e.g. Both parents and Mara' })), field('Meeting number this year', bindText(m, 'number', { multiline: false })), field('Next meeting arranged for', h('input', { class: 'input', type: 'date', value: m.nextDate, onchange: e => { m.nextDate = e.target.value; save(); } }))),
    field('Meeting type', h('div', { class: 'row wrap' }, MEETING_TYPES.map(t => h('button', { type: 'button', class: 'pill-btn' + (m.type === t ? ' on' : ''), onclick: () => { m.type = t; save(); } }, t)))),
    field('Method of follow-up', bindText(m, 'follow', { multiline: false, placeholder: 'Email, phone, next parents evening…' })))),
    h('div', null, h('button', { class: 'btn danger ghost', onclick: () => confirmBox('Delete this note?', 'It will be removed from your record.', 'Delete', () => { a.meetings = a.meetings.filter(x => x.id !== m.id); ctx.store.save(); ctx.go('academic/meetings'); }, true) }, icon('trash', 15), 'Delete this note')));
}

function assessment(ctx, a, m, save) {
  const vals = RATING_DIMS.map(([k]) => (m.ratings[k] || {}).score || 0), has = vals.some(Boolean);
  return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g2 asym' },
    sectionCard('B · Teacher\'s assessment of your child', '1 = significantly below expected · 5 = significantly above. One rating per row, with a comment.', h('div', { class: 'stack' }, RATING_DIMS.map(([k, label, hint]) => { const r = m.ratings[k] || (m.ratings[k] = { score: 0, comment: '' });
      return h('div', { class: 'rate-row' }, h('div', { class: 'row between wrap' }, h('div', null, h('div', { class: 'strong small' }, label), h('div', { class: 'tiny muted' }, hint)), h('div', { class: 'rate' }, [1, 2, 3, 4, 5].map(n => h('button', { type: 'button', class: 'rate-dot' + (r.score === n ? ' on' : ''), title: SCALE[n - 1], onclick: () => { r.score = r.score === n ? 0 : n; save(); } }, n)))), bindText(r, 'comment', { rows: 1, placeholder: 'Comment' })); }))),
    sectionCard('Profile', 'Eight dimensions at a glance', has ? radar({ labels: RATING_DIMS.map(d => d[1].split(' ')[0]), values: vals.map(v => v / 5), size: 340 }) : h('p', { class: 'muted' }, 'Rate a few dimensions to see the shape.'))));
}

function narrative(ctx, a, m) {
  return h('div', { class: 'stack-lg' }, sectionCard('C · Teacher\'s overall narrative assessment', null, h('div', { class: 'stack' }, field('Overall comment on your child\'s progress and performance this term', bindText(m.narrative, 'comment', { rows: 4 })), h('div', { class: 'grid g2' }, field('Strengths the teacher mentioned', bindText(m.narrative, 'strengths', { rows: 4 })), field('Areas needing more work', bindText(m.narrative, 'work', { rows: 4 }))))));
}

function concerns(ctx, a, m) {
  return h('div', { class: 'stack-lg' }, sectionCard('D · Concerns raised in this meeting', 'Quote the teacher directly where possible. Be specific.', h('div', { class: 'stack' }, field('Concerns raised by the teacher', bindText(m.concerns, 'teacher', { rows: 3 })), h('div', { class: 'grid g2' }, field('Concerns or questions you raised', bindText(m.concerns, 'parent', { rows: 3 })), field('How the teacher responded', bindText(m.concerns, 'response', { rows: 3 }))))));
}

function targets(ctx, a, m, save) {
  return h('div', { class: 'stack' }, callout('gold', 'target', 'Vague targets produce vague effort', 'What specifically will change, and by when? Decide how progress will be measured before leaving the room.'),
    m.targets.map((t, i) => h('section', { class: 'card pad' }, h('div', { class: 'row between' }, h('h3', { class: 'h3' }, 'Target ' + (i + 1)), h('label', { class: 'row small' }, h('input', { type: 'checkbox', checked: !!t.done, onchange: e => { t.done = e.target.checked; save(); } }), 'Achieved')),
      h('div', { class: 'stack' }, field('What will change, and by when?', bindText(t, 'text', { rows: 2 })), h('div', { class: 'grid g3' }, field('Set by', bindText(t, 'by', { multiline: false, placeholder: 'Teacher, me, together' })), field('Review date', h('input', { class: 'input', type: 'date', value: t.review || '', onchange: e => { t.review = e.target.value; save(); } })), field('How progress is measured', bindText(t, 'measure', { multiline: false })))))));
}

function actions(ctx, a, m) {
  return h('div', { class: 'stack-lg' }, sectionCard('F · Agreed actions: who will do what', null, h('div', { class: 'grid g3' }, field('Parent commits to', bindText(m.actions, 'parent', { rows: 5, placeholder: 'Specific, recurring actions at home' })), field('Teacher / school commits to', bindText(m.actions, 'teacher', { rows: 5, placeholder: 'Specific support' })), field('Child\'s own agreed actions', bindText(m.actions, 'child', { rows: 5, placeholder: 'What the child will do' })))));
}

function reflect(ctx, a, m, save) {
  const feed = () => { const sub = a.subjects.find(s => s.name.toLowerCase() === (m.subject || '').toLowerCase()); const text = (m.narrative.comment || m.narrative.work || '').trim(); if (!sub) { toast('Set the meeting subject to a Grade Tracker subject first', 'info'); return; } if (!text) { toast('Add an overall comment first', 'info'); return; } a.comments.push({ id: uid('c'), subject: sub.id, date: m.date, text: text.slice(0, 220), source: m.teacher || 'parent-teacher meeting' }); m.fed = true; toast('Added to ' + sub.name + ' teacher comments'); save(); };
  return h('div', { class: 'stack-lg' },
    sectionCard('H · Key quote from this meeting', 'The most important thing said, verbatim where possible', h('div', { class: 'stack' }, bindText(m.quote, 'text', { rows: 2, placeholder: '"…"' }), h('div', { class: 'row small' }, 'Said by', seg({ options: ['The teacher', 'Me', 'My child', 'Another attendee'].map(v => ({ value: v, label: v })), value: m.quote.who, onChange: v => { m.quote.who = v; save(); } })))),
    sectionCard('I · Your reflection', null, h('div', { class: 'stack' }, field('Overall impression: was the teacher open? Did you feel heard?', bindText(m.reflection, 'impression', { rows: 3 })),
      field('Meeting quality', h('div', { class: 'rate' }, [1, 2, 3, 4, 5].map(n => h('button', { type: 'button', class: 'rate-dot' + (m.reflection.quality === n ? ' on' : ''), onclick: () => { m.reflection.quality = n; save(); } }, n))), 'Poor · Fair · Good · Very good · Excellent'),
      field('Do you feel the school is adequately supporting your child?', seg({ options: SUPPORT.map(v => ({ value: v, label: v })), value: m.reflection.support, onChange: v => { m.reflection.support = v; save(); } })))),
    sectionCard('J · Advocacy and next steps', 'Complete within 48 hours of the meeting', h('div', { class: 'stack' }, h('div', { class: 'grid g2' }, field('If satisfied: how to support and consolidate at home', bindText(m.advocacy, 'satisfied', { rows: 3 })), field('If concerned: who you will contact next, and by when', bindText(m.advocacy, 'concerned', { rows: 3 }))),
      field('What to feed into the Goal Planner, Semester Goal Sheet or Grade Tracker', bindText(m.advocacy, 'feed', { rows: 2 })),
      h('div', { class: 'row wrap' }, h('button', { class: 'btn', onclick: feed }, icon('activity', 15), m.fed ? 'Added to Grade Tracker' : 'Send teacher comment to Grade Tracker')))),
    sectionCard('Concern escalation flag', 'For issues needing formal documentation. The flag shows on your dashboard until resolved.', h('div', { class: 'stack' }, h('label', { class: 'row small' }, h('input', { type: 'checkbox', checked: m.flag.on, onchange: e => { m.flag.on = e.target.checked; save(); } }), 'Flag a concern from this meeting'),
      m.flag.on ? h('div', { class: 'stack' }, field('What is the concern?', bindText(m.flag, 'reason', { rows: 2 })), h('label', { class: 'row small' }, h('input', { type: 'checkbox', checked: m.flag.resolved, onchange: e => { m.flag.resolved = e.target.checked; save(); } }), 'This concern is resolved')) : null)),
    sectionCard('Private parent observation', 'Only for you', bindText(m, 'private', { rows: 3, placeholder: 'Anything you noticed about the teacher\'s relationship with your child, or how you felt.' })));
}
