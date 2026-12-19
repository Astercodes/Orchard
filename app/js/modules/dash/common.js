import { h, icon } from '../../lib/dom.js';
import { today, iso, parse, MON } from '../../lib/dates.js';
export const card = (title, what, read, body, cls = '') => h('div', { class: 'card pad stack ' + cls },
  h('div', null, h('h3', { class: 'h3', style: { margin: 0 } }, title), h('p', { class: 'small', style: { margin: '4px 0 0', color: 'var(--ink-2)' } }, h('b', null, 'What it shows: '), what), h('p', { class: 'small muted', style: { margin: '2px 0 0' } }, h('b', null, 'How to read it: '), read)), body);
export const tile = (k, v, d, ic) => h('div', { class: 'card pad stat' }, h('div', { class: 'row between' }, h('span', { class: 'small muted' }, k), icon(ic || 'activity', 16)), h('div', { class: 'big-num' }, v), h('div', { class: 'small muted' }, d));
export const empty = t => h('p', { class: 'muted small' }, t);
export const insight = (tone, ic, title, text) => h('div', { class: 'callout ' + tone }, icon(ic, 18), h('div', null, h('b', null, title), h('div', { class: 'small' }, text)));
export const nf = x => +x || 0;
export const sum = a => a.reduce((s, x) => s + nf(x), 0);
export const avg = a => { a = a.filter(x => x !== '' && x != null && !isNaN(+x)); return a.length ? Math.round(10 * sum(a) / a.length) / 10 : 0; };
export const cols = (d, m, j, c) => ((((d[m] || {}).journals || {})[j] || {}).cols || {})[c] || [];
export const countBy = (arr, f) => { const o = {}; arr.forEach(x => { const k = f(x); if (k !== '' && k != null) o[k] = (o[k] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
export const clean = s => String(s || '').replace(/^\d+:\s*/, '').split(/[:(]/)[0].trim();
// Last n calendar months as [key, label].
export const months = (n = 6) => { const t = today(), out = []; for (let i = n - 1; i >= 0; i--) { const d = new Date(t.getFullYear(), t.getMonth() - i, 1); out.push([iso(d).slice(0, 7), MON[d.getMonth()]]); } return out; };
export const byMonth = (arr, dateKey, val, n = 6) => months(n).map(([k]) => { const r = arr.filter(x => String(x[dateKey] || '').slice(0, 7) === k); return val ? val(r) : r.length; });
export const sorted = (arr, k) => [...arr].sort((a, b) => String(a[k]).localeCompare(String(b[k])));
export const shortDate = d => d ? d.slice(5) : '';
