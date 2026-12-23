// Small toolkit shared by the Spiritual Development features. Each feature has its own layout; these are just the building blocks.
import { h, icon, field, selectEl, bindText, pageHead, uid, toast, confirmBox } from '../../lib/dom.js';
import { featureLayout } from '../goal-planning/common.js';
import { today, iso, parse, fmt, addDays, diffDays } from '../../lib/dates.js';
import { spi } from './model.js';

export const nf = x => +x || 0;
export const dm = x => x ? fmt(parse(x), { day: 'numeric', month: 'short' }) : '';
export const dmy = x => x ? fmt(parse(x), { day: 'numeric', month: 'short', year: 'numeric' }) : '';
export const todayISO = () => iso(today());
export const ageOfChild = c => c && c.dob ? Math.floor((today() - parse(c.dob)) / 3.156e10) : 9;
export const ago = x => x ? diffDays(today(), parse(x)) : 9999;      // days since a date (negative if in the future)
export const until = x => x ? diffDays(parse(x), today()) : -9999;   // days until a date
export const tally = (arr, f) => { const m = {}; arr.forEach(x => { const k = f(x); if (k) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
export { h, icon, uid, toast, confirmBox, today, iso, parse, addDays, diffDays, fmt };

// The journal collections a feature needs, created on demand.
export function cols(ctx, key, names) {
  const J = spi(ctx.data).journals, X = J[key] || (J[key] = { cols: {} });
  names.forEach(n => { if (!Array.isArray(X.cols[n])) X.cols[n] = []; });
  return X.cols;
}
export const saver = ctx => () => { ctx.store.save(); ctx.rerender(); };

// A feature page: heading, a left stepper and the section chosen by the URL.
export function page(ctx, key, { eyebrow, title, sub, sections, view }) {
  const cur = sections.some(s => s.id === ctx.parts[0]) ? ctx.parts[0] : sections[0].id;
  return h('div', null, pageHead({ eyebrow: `Spiritual Development · ${eyebrow}`, title, sub }),
    featureLayout({ base: `spiritual/${key}`, steps: sections, current: cur, content: view(cur) }));
}

// A small add form. Drafts survive a redraw so nothing typed is lost.
const drafts = {};
export function form(dk, fields, { add = 'Save', onAdd, title, sub, compact }) {
  const d = drafts[dk] || (drafts[dk] = {}), def = f => typeof f.def === 'function' ? f.def() : f.def;
  fields.forEach(f => { if (d[f.k] === undefined) d[f.k] = f.def !== undefined ? def(f) : f.t === 'sel' ? (typeof f.opts[0] === 'object' ? f.opts[0].value : f.opts[0]) : ''; });
  const input = f => f.t === 'area' ? bindText(d, f.k, { rows: 2 }) : f.t === 'sel' ? selectEl(f.opts, d[f.k], v => { d[f.k] = v; f.onPick && f.onPick(v, d); }) : f.t === 'date' ? h('input', { class: 'input', type: 'date', value: d[f.k] || '', onchange: e => { d[f.k] = e.target.value; } }) : f.t === 'num' ? h('input', { class: 'input', type: 'number', step: f.step || 1, min: f.min, max: f.max, value: d[f.k] ?? '', oninput: e => { d[f.k] = e.target.value === '' ? '' : +e.target.value; } }) : f.t === 'chips' ? chips(f.opts, d[f.k], v => { d[f.k] = v; }) : bindText(d, f.k, { multiline: false, placeholder: f.ph || '' });
  const go = () => { const first = fields.find(f => f.req); if (first && !String(d[first.k] ?? '').trim()) { toast(`Fill in: ${first.label}`, 'info'); return; } if (onAdd({ ...d }) !== false) { delete drafts[dk]; } };
  return h('div', { class: 'card pad stack-sm sp-form' }, title ? h('div', null, h('div', { class: 'strong' }, title), sub ? h('div', { class: 'muted small' }, sub) : null) : null,
    h('div', { class: compact ? 'grid g3' : 'grid g2' }, fields.filter(f => f.t !== 'area').map(f => field(f.label, input(f), f.hint))), fields.filter(f => f.t === 'area').map(f => field(f.label, input(f), f.hint)),
    h('div', null, h('button', { class: 'btn primary', onclick: go }, icon('plus', 16), add)));
}
// Single-choice chips that restyle in place (no redraw).
export function chips(opts, value, on) {
  const wrap = h('div', { class: 'row wrap', style: { gap: '6px' } });
  const draw = v => { wrap.replaceChildren(...opts.map(o => h('button', { type: 'button', class: 'pill-btn' + (o === v ? ' on' : ''), onclick: () => { on(o); draw(o); } }, o))); };
  draw(value); return wrap;
}
export const del = (label, fn) => h('button', { class: 'btn ghost danger sm', onclick: () => confirmBox('Delete this?', label, 'Delete', fn, true) }, icon('trash', 14), 'Delete');
export const empty = (ic, t, d) => h('div', { class: 'muted small', style: { padding: '18px', textAlign: 'center', border: '1px dashed var(--line, #ddd)', borderRadius: '14px' } }, icon(ic, 18), h('div', { class: 'strong', style: { marginTop: '6px' } }, t), d);
export const stars = (n, on) => h('div', { class: 'rate' }, [1, 2, 3, 4, 5].map(k => h('button', { type: 'button', class: 'rate-dot star' + (n >= k ? ' on' : ''), onclick: () => on(n === k ? 0 : k) }, icon('star', 13))));
export const bar = (v, max, color) => h('div', { class: 'sp-bar' }, h('i', { style: { width: Math.min(100, max ? 100 * v / max : 0) + '%', background: color || 'var(--grad)' } }));
export const ring = (v, max, label, sub, color = '#F5781E') => { const p = max ? Math.min(1, v / max) : 0, R = 34, C = 2 * Math.PI * R; return h('div', { class: 'sp-ring' }, h('div', { html: `<svg viewBox="0 0 80 80" width="84" height="84"><circle cx="40" cy="40" r="${R}" fill="none" stroke="rgba(120,120,130,.18)" stroke-width="8"/><circle cx="40" cy="40" r="${R}" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C * p} ${C}" transform="rotate(-90 40 40)"/></svg>` }), h('div', null, h('div', { class: 'h2' }, label), h('div', { class: 'muted small' }, sub))); };
export const quote = (text, who) => h('blockquote', { class: 'sp-quote' }, h('div', null, '“' + text + '”'), who ? h('cite', null, who) : null);
