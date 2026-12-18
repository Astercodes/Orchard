// Dependency-free SVG charts.
import { svg } from './dom.js';
const T = (x, y, txt, o = {}) => svg('text', { x, y, 'font-size': o.size || 11, fill: o.fill || '#667085', 'text-anchor': o.anchor || 'middle', 'font-weight': o.weight || 500, 'dominant-baseline': o.base || 'auto' }, txt);

export function radar({ labels, values, colors, size = 320, fill = '#F5781E' }) {
  const c = size / 2, r = size / 2 - 52, n = labels.length;
  const pt = (i, v) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [c + Math.cos(a) * r * v, c + Math.sin(a) * r * v]; };
  const s = svg('svg', { viewBox: `0 0 ${size} ${size}`, width: '100%', style: `max-width:${size}px;margin:auto;display:block` });
  [0.25, 0.5, 0.75, 1].forEach(l => s.append(svg('polygon', { points: labels.map((_, i) => pt(i, l).join(',')).join(' '), fill: l === 1 ? '#FAFBFC' : 'none', stroke: '#E5E8EE', 'stroke-width': 1 })));
  labels.forEach((_, i) => { const [x, y] = pt(i, 1); s.append(svg('line', { x1: c, y1: c, x2: x, y2: y, stroke: '#E5E8EE' })); });
  const pts = values.map((v, i) => pt(i, Math.max(v, 0.02)).join(',')).join(' ');
  s.append(svg('polygon', { points: pts, fill, 'fill-opacity': .22, stroke: fill, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
  values.forEach((v, i) => { const [x, y] = pt(i, Math.max(v, 0.02)); s.append(svg('circle', { cx: x, cy: y, r: 4, fill: colors ? colors[i] : fill, stroke: '#fff', 'stroke-width': 2 })); });
  labels.forEach((l, i) => { const [x, y] = pt(i, 1.2); s.append(T(x, y, l, { size: 11, weight: 600, fill: '#344054', base: 'middle' })); });
  return s;
}

export function bars({ labels, series, colors, w = 400, h = 260, max, sub }) {
  const pad = { l: 30, r: 10, t: 14, b: 38 }; const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const m = max || Math.max(1, ...series.flat()); const s = svg('svg', { viewBox: `0 0 ${w} ${h}`, width: '100%' });
  for (let i = 0; i <= 4; i++) { const y = pad.t + ih - (ih * i) / 4; s.append(svg('line', { x1: pad.l, x2: w - pad.r, y1: y, y2: y, stroke: '#EEF0F4' }), T(pad.l - 6, y + 4, Math.round((m * i) / 4), { anchor: 'end', size: 10 })); }
  const gw = iw / labels.length, bw = Math.min(34, (gw - 14) / series.length);
  labels.forEach((l, i) => {
    series.forEach((ser, j) => {
      const v = ser[i] || 0, bh = (v / m) * ih, x = pad.l + gw * i + (gw - bw * series.length) / 2 + bw * j, y = pad.t + ih - bh;
      s.append(svg('rect', { x, y, width: bw - 3, height: Math.max(bh, 0), rx: 6, fill: colors[j] }));
      if (v) s.append(T(x + (bw - 3) / 2, y - 5, v, { size: 10.5, weight: 700, fill: '#344054' }));
    });
    s.append(T(pad.l + gw * i + gw / 2, h - 18, l, { size: 11, weight: 600, fill: '#344054' }));
    if (sub) s.append(T(pad.l + gw * i + gw / 2, h - 5, sub[i], { size: 9.5 }));
  });
  return s;
}

export function line({ values, labels, w = 520, h = 220, color = '#F52390', max, markEvery = 5 }) {
  const pad = { l: 30, r: 12, t: 14, b: 28 }; const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const m = max || Math.max(1, ...values); const n = values.length;
  const X = i => pad.l + (n === 1 ? iw / 2 : (iw * i) / (n - 1)), Y = v => pad.t + ih - (v / m) * ih;
  const s = svg('svg', { viewBox: `0 0 ${w} ${h}`, width: '100%' });
  for (let i = 0; i <= 4; i++) { const y = pad.t + ih - (ih * i) / 4; s.append(svg('line', { x1: pad.l, x2: w - pad.r, y1: y, y2: y, stroke: '#EEF0F4' }), T(pad.l - 6, y + 4, Math.round((m * i) / 4), { anchor: 'end', size: 10 })); }
  const pts = values.map((v, i) => [X(i), Y(v)]);
  let d = ''; pts.forEach((p, i) => { if (!i) d = `M${p[0]},${p[1]}`; else { const q = pts[i - 1], cx = (q[0] + p[0]) / 2; d += ` C${cx},${q[1]} ${cx},${p[1]} ${p[0]},${p[1]}`; } });
  const gid = 'g' + Math.random().toString(36).slice(2, 6);
  s.append(svg('defs', {}, svg('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 }, svg('stop', { offset: '0%', 'stop-color': color, 'stop-opacity': .28 }), svg('stop', { offset: '100%', 'stop-color': color, 'stop-opacity': 0 }))));
  if (n > 1) s.append(svg('path', { d: `${d} L${X(n - 1)},${pad.t + ih} L${X(0)},${pad.t + ih} Z`, fill: `url(#${gid})` }));
  s.append(svg('path', { d, fill: 'none', stroke: color, 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
  pts.forEach((p, i) => { s.append(svg('circle', { cx: p[0], cy: p[1], r: 3, fill: '#fff', stroke: color, 'stroke-width': 2 })); if (labels && (i % markEvery === 0 || i === n - 1)) s.append(T(p[0], h - 8, labels[i], { size: 10 })); });
  return s;
}

export function sparkline(values, { w = 120, h = 36, color = '#F5781E', fit = false } = {}) {
  const n = values.length; let lo = 0, m = Math.max(1, ...values);
  if (fit) { lo = Math.min(...values); m = Math.max(...values); if (m - lo < 12) { const c = (m + lo) / 2; lo = c - 6; m = c + 6; } }
  const pts = values.map((v, i) => `${(w * i) / Math.max(1, n - 1)},${h - 3 - ((v - lo) / (m - lo)) * (h - 6)}`).join(' ');
  return svg('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, svg('polyline', { points: pts, fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
}
