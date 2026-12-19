// Dashboard chart primitives: dependency-free SVG/HTML, ORCHARDS palette only (orange, pink and their tints, plus ink).
import { h, svg } from './dom.js';
export const PAL = ['#F5781E', '#F52390', '#101013', '#FFB27A', '#FF8FC4', '#F74C5E', '#8A8F9C', '#F9A25B'];
const tx = (x, y, t, o = {}) => svg('text', { x, y, 'font-size': o.size || 10.5, fill: o.fill || '#667085', 'text-anchor': o.anchor || 'middle', 'font-weight': o.weight || 500 }, t);
const legend = items => h('div', { class: 'row wrap', style: { gap: '12px', justifyContent: 'center' } }, items.map(i => h('span', { class: 'small', style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } }, h('i', { style: { width: '10px', height: '10px', borderRadius: '3px', background: i[1], display: 'inline-block' } }), i[0])));
const fmtN = v => Math.abs(v) >= 1000 ? Math.round(v / 100) / 10 + 'k' : (Math.round(v * 10) / 10).toString();

export function donut(rows, { size = 190, center, unit = '' } = {}) {
  const tot = rows.reduce((s, r) => s + r[1], 0) || 1, R = 70, r = 44, c = size / 2; let a0 = -Math.PI / 2;
  const s = svg('svg', { viewBox: `0 0 ${size} ${size}`, width: '100%', style: `max-width:${size}px;display:block;margin:auto` });
  if (!rows.some(r => r[1])) s.append(svg('circle', { cx: c, cy: c, r: (R + r) / 2, fill: 'none', stroke: '#F1F2F5', 'stroke-width': R - r }));
  rows.forEach((row, i) => { if (!row[1]) return; const a1 = a0 + 2 * Math.PI * row[1] / tot, big = a1 - a0 > Math.PI ? 1 : 0, p = (rad, a) => [c + rad * Math.cos(a), c + rad * Math.sin(a)];
    if (rows.filter(x => x[1]).length === 1) { s.append(svg('circle', { cx: c, cy: c, r: (R + r) / 2, fill: 'none', stroke: row[2] || PAL[i % PAL.length], 'stroke-width': R - r })); return; }
    const [x0, y0] = p(R, a0), [x1, y1] = p(R, a1), [x2, y2] = p(r, a1), [x3, y3] = p(r, a0);
    s.append(svg('path', { d: `M${x0},${y0} A${R},${R} 0 ${big} 1 ${x1},${y1} L${x2},${y2} A${r},${r} 0 ${big} 0 ${x3},${y3} Z`, fill: row[2] || PAL[i % PAL.length], stroke: '#fff', 'stroke-width': 2 }, svg('title', {}, `${row[0]}: ${row[1]}${unit}`))); a0 = a1; });
  s.append(tx(c, c + 2, center != null ? center : fmtN(tot), { size: 24, weight: 800, fill: '#101013' }), tx(c, c + 18, unit ? unit.trim() : 'total', { size: 10 }));
  return h('div', { class: 'stack-sm' }, s, legend(rows.map((r, i) => [`${r[0]} (${r[1]}${unit})`, r[2] || PAL[i % PAL.length]])));
}

export function columns({ labels, series, w = 520, h: ht = 230, max, unit = '', stacked = false }) {
  if (labels.length > 16) { const o = labels.length - 16; labels = labels.slice(o); series = series.map(x => ({ ...x, values: x.values.slice(o) })); }
  const pad = { l: 34, r: 8, t: 14, b: 34 }, iw = w - pad.l - pad.r, ih = ht - pad.t - pad.b, n = labels.length || 1;
  const tot = labels.map((_, i) => stacked ? series.reduce((s, x) => s + (+x.values[i] || 0), 0) : Math.max(...series.map(x => +x.values[i] || 0)));
  const m = max || Math.max(1, ...tot), s = svg('svg', { viewBox: `0 0 ${w} ${ht}`, width: '100%' });
  for (let i = 0; i <= 4; i++) { const y = pad.t + ih - ih * i / 4; s.append(svg('line', { x1: pad.l, x2: w - pad.r, y1: y, y2: y, stroke: '#EEF0F4' }), tx(pad.l - 6, y + 3, fmtN(m * i / 4), { anchor: 'end', size: 9.5 })); }
  const gw = iw / n, bw = Math.max(5, stacked ? Math.min(40, gw - 10) : Math.min(30, (gw - 10) / series.length));
  labels.forEach((l, i) => { let acc = 0;
    series.forEach((ser, j) => { const v = +ser.values[i] || 0, bh = v / m * ih, x = stacked ? pad.l + gw * i + (gw - bw) / 2 : pad.l + gw * i + (gw - bw * series.length) / 2 + bw * j, y = pad.t + ih - bh - (stacked ? acc / m * ih : 0);
      if (v) { s.append(svg('rect', { x, y, width: Math.max(2, bw - 2), height: Math.max(0, bh), rx: 5, fill: ser.color || PAL[j % PAL.length] }, svg('title', {}, `${ser.name || ''} ${l}: ${v}${unit}`))); if (!stacked && series.length < 3 && n < 14) s.append(tx(x + (bw - 2) / 2, y - 4, fmtN(v), { size: 9.5, weight: 700, fill: '#344054' })); } acc += v; });
    if (i % Math.ceil(n / 8) === 0) s.append(tx(pad.l + gw * i + gw / 2, ht - 14, String(l).length > 9 ? String(l).slice(0, 8) + '…' : l, { size: 10, weight: 600, fill: '#344054' })); });
  return h('div', { class: 'stack-sm' }, s, series.length > 1 || series[0].name ? legend(series.map((x, j) => [x.name || '', x.color || PAL[j % PAL.length]])) : null);
}

export function lines({ labels, series, w = 520, h: ht = 230, max, min = 0, unit = '', area = true }) {
  if (labels.length > 40) { const o = labels.length - 40; labels = labels.slice(o); series = series.map(x => ({ ...x, values: x.values.slice(o) })); }
  const pad = { l: 34, r: 12, t: 14, b: 30 }, iw = w - pad.l - pad.r, ih = ht - pad.t - pad.b, all = series.flatMap(x => x.values.filter(v => v != null)), M = max || Math.max(1, ...all) * 1.1, n = labels.length;
  const X = i => pad.l + (n > 1 ? iw * i / (n - 1) : iw / 2), Y = v => pad.t + ih - ih * (v - min) / ((M - min) || 1), s = svg('svg', { viewBox: `0 0 ${w} ${ht}`, width: '100%' });
  const gid = 'g' + Math.random().toString(36).slice(2, 7);
  s.append(svg('defs', {}, ...series.map((x, j) => svg('linearGradient', { id: gid + j, x1: 0, y1: 0, x2: 0, y2: 1 }, svg('stop', { offset: '0%', 'stop-color': x.color || PAL[j], 'stop-opacity': .28 }), svg('stop', { offset: '100%', 'stop-color': x.color || PAL[j], 'stop-opacity': 0 })))));
  for (let i = 0; i <= 4; i++) { const v = min + (M - min) * i / 4, y = Y(v); s.append(svg('line', { x1: pad.l, x2: w - pad.r, y1: y, y2: y, stroke: '#EEF0F4' }), tx(pad.l - 6, y + 3, fmtN(v), { anchor: 'end', size: 9.5 })); }
  const every = Math.ceil(n / 7); labels.forEach((l, i) => { if (i % every === 0 || i === n - 1) s.append(tx(X(i), ht - 10, l, { size: 9.5 })); });
  series.forEach((x, j) => { const col = x.color || PAL[j], pts = x.values.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean); if (!pts.length) return;
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ',' + p[1]).join(' ');
    if (area && series.length < 3 && pts.length > 1) s.append(svg('path', { d: d + ` L${pts[pts.length - 1][0]},${pad.t + ih} L${pts[0][0]},${pad.t + ih} Z`, fill: `url(#${gid}${j})` }));
    s.append(svg('path', { d, fill: 'none', stroke: col, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' })); pts.forEach(p => s.append(svg('circle', { cx: p[0], cy: p[1], r: 3.5, fill: '#fff', stroke: col, 'stroke-width': 2 }, svg('title', {}, String(x.name || ''))))); });
  return h('div', { class: 'stack-sm' }, s, series.length > 1 ? legend(series.map((x, j) => [x.name, x.color || PAL[j]])) : null);
}

export function radar2({ labels, series, size = 320 }) {
  const c = size / 2, r = size / 2 - 56, n = labels.length, pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [c + Math.cos(a) * r * v, c + Math.sin(a) * r * v]; };
  const s = svg('svg', { viewBox: `0 0 ${size} ${size}`, width: '100%', style: `max-width:${size}px;margin:auto;display:block` });
  [.25, .5, .75, 1].forEach(l => s.append(svg('polygon', { points: labels.map((_, i) => pt(i, l).join(',')).join(' '), fill: l === 1 ? '#FAFBFC' : 'none', stroke: '#E5E8EE' })));
  labels.forEach((_, i) => { const [x, y] = pt(i, 1); s.append(svg('line', { x1: c, y1: c, x2: x, y2: y, stroke: '#E5E8EE' })); });
  series.forEach((x, j) => { const col = x.color || PAL[j]; s.append(svg('polygon', { points: x.values.map((v, i) => pt(i, Math.max(v, .02)).join(',')).join(' '), fill: col, 'fill-opacity': .18, stroke: col, 'stroke-width': 2.2, 'stroke-linejoin': 'round' })); x.values.forEach((v, i) => { const [px, py] = pt(i, Math.max(v, .02)); s.append(svg('circle', { cx: px, cy: py, r: 3.5, fill: col, stroke: '#fff', 'stroke-width': 1.5 })); }); });
  labels.forEach((l, i) => { const [x, y] = pt(i, 1.2); s.append(tx(x, y + 3, l, { size: 10.5, weight: 600, fill: '#344054' })); });
  return h('div', { class: 'stack-sm' }, s, series.length > 1 ? legend(series.map((x, j) => [x.name, x.color || PAL[j]])) : null);
}

export function ring(pct, { label = '', size = 150, color } = {}) {
  const c = size / 2, r = c - 14, L = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct)), id = 'rg' + Math.random().toString(36).slice(2, 7);
  const s = svg('svg', { viewBox: `0 0 ${size} ${size}`, width: '100%', style: `max-width:${size}px;display:block;margin:auto` },
    svg('defs', {}, svg('linearGradient', { id, x1: 0, y1: 0, x2: 1, y2: 1 }, svg('stop', { offset: '0%', 'stop-color': '#F5781E' }), svg('stop', { offset: '100%', 'stop-color': '#F52390' }))),
    svg('circle', { cx: c, cy: c, r, fill: 'none', stroke: '#F1F2F5', 'stroke-width': 12 }),
    svg('circle', { cx: c, cy: c, r, fill: 'none', stroke: color || `url(#${id})`, 'stroke-width': 12, 'stroke-linecap': 'round', 'stroke-dasharray': `${L * p / 100} ${L}`, transform: `rotate(-90 ${c} ${c})` }),
    tx(c, c + 7, Math.round(p) + '%', { size: 26, weight: 800, fill: '#101013' }));
  return h('div', { class: 'stack-sm' }, s, label ? h('div', { class: 'small muted', style: { textAlign: 'center' } }, label) : null);
}

export function hbars(rows, { unit = '', max, color } = {}) {
  const m = max || Math.max(1, ...rows.map(r => r[1]));
  return h('div', { class: 'stack-sm' }, rows.map((r, i) => h('div', { class: 'row', style: { gap: '10px' } }, h('span', { class: 'small', style: { width: '150px', flex: 'none' } }, r[0]),
    h('div', { style: { flex: 1, background: '#F1F2F5', borderRadius: '8px', height: '12px', overflow: 'hidden', position: 'relative' } }, h('div', { style: { width: Math.min(100, 100 * r[1] / m) + '%', height: '100%', background: r[2] || color || 'linear-gradient(90deg,#F5781E,#F52390)', borderRadius: '8px' } }), r[3] != null ? h('i', { style: { position: 'absolute', left: Math.min(100, 100 * r[3] / m) + '%', top: 0, bottom: 0, width: '2px', background: '#101013' }, title: 'Target' }) : null),
    h('span', { class: 'small strong', style: { width: '56px', textAlign: 'right' } }, fmtN(r[1]) + unit))));
}
export const heatRow = (vals, max) => h('div', { class: 'row', style: { gap: '4px' } }, vals.map(v => h('div', { title: String(v), style: { width: '30px', height: '20px', borderRadius: '6px', background: v ? `rgba(245,120,30,${.18 + .82 * v / (max || 1)})` : '#F1F2F5' } })));
