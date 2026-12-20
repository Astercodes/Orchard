// Tiny DOM toolkit: hyperscript, icons, overlays, toasts.
const SVG_NS = 'http://www.w3.org/2000/svg';

export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv; } }
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked' || k === 'disabled' || k === 'readOnly' || k === 'selected') el[k] = !!v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  append(el, kids);
  return el;
}
function append(el, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false) continue;
    el.append(k.nodeType ? k : document.createTextNode(String(k)));
  }
}
export const frag = (...k) => { const f = document.createDocumentFragment(); append(f, k); return f; };
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const P = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  calendar: 'M5 4.5h14a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2zM8 2.5v4M16 2.5v4M3 10h18',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  flag: 'M5 21V4m0 0h12l-2.5 4L17 12H5',
  checkCircle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6',
  zap: 'M13 2 4 14h7l-1 8 9-12h-7z',
  chevR: 'm9 6 6 6-6 6', chevL: 'm15 6-6 6 6 6', chevD: 'm6 9 6 6 6-6',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0',
  check: 'm5 12 5 5L20 7', x: 'M18 6 6 18M6 6l12 12',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  sparkles: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z',
  lock: 'M6 11h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1zM8 11V7a4 4 0 0 1 8 0v4',
  book: 'M4 19.5V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0 0 4h13',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z',
  heart: 'M12 20s-8-4.7-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.3 12 20 12 20z',
  users: 'M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 20v-1.5a4 4 0 0 0-3-3.9M16 4.2a3.5 3.5 0 0 1 0 6.6',
  activity: 'M3 12h4l3-8 4 16 3-8h4',
  shield: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z',
  leaf: 'M5 19c0-9 5-14 15-14 0 10-5 15-14 15M5 19c2-4 5-7 9-9',
  pen: 'M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z',
  bookOpen: 'M12 6.5C10.5 5 8 4.5 3 4.5v14c5 0 7.5.5 9 2 1.5-1.5 4-2 9-2v-14c-5 0-7.5.5-9 2zM12 6.5v14',
  coins: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5V8m0 8v1.5',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z',
  download: 'M12 3v12m0 0-4-4m4 4 4-4M4 21h16', upload: 'M12 15V3m0 0L8 7m4-4 4 4M4 21h16',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01',
  arrowR: 'M5 12h14m-6-6 6 6-6 6', arrowL: 'M19 12H5m6-6-6 6 6 6',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  menu: 'M4 7h16M4 12h16M4 17h16',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  gift: 'M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H8a2.5 2.5 0 1 1 0-5c3 0 4 5 4 5zm0 0h4a2.5 2.5 0 1 0 0-5c-3 0-4 5-4 5z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  flame: 'M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z',
  star: 'm12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  copy: 'M9 9h11v11H9zM5 15V4h11',
  layers: 'm12 3 9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5',
  rocket: 'M5 15c-1.5 1-2 4-2 6 2 0 5-.5 6-2M14 4c3-1.5 6-1 7-1 0 1 .5 4-1 7l-5 5-5-5zM9 14l-3-.5L9 10M14 15l.5 3 4-3M15.5 8.5h.01',
  hourglass: 'M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9',
  rotate: 'M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  message: 'M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-5.4A8 8 0 1 1 21 12z',
  mail: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 7l9 6 9-6',
  brain: 'M9.5 2A2.5 2.5 0 0 0 7 4.5 2.5 2.5 0 0 0 4.5 7 3 3 0 0 0 3 10a3 3 0 0 0 1.5 2.6A3 3 0 0 0 6 17.5 2.5 2.5 0 0 0 9.5 20 2.5 2.5 0 0 0 12 17.5v-13A2.5 2.5 0 0 0 9.5 2zM14.5 2A2.5 2.5 0 0 1 17 4.5 2.5 2.5 0 0 1 19.5 7 3 3 0 0 1 21 10a3 3 0 0 1-1.5 2.6A3 3 0 0 1 18 17.5 2.5 2.5 0 0 1 14.5 20 2.5 2.5 0 0 1 12 17.5v-13A2.5 2.5 0 0 1 14.5 2z',
  puzzle: 'M12 3a2 2 0 0 1 2 2v1h4v4h-1a2 2 0 1 0 0 4h1v4h-4v-1a2 2 0 1 0-4 0v1H6v-4h1a2 2 0 1 0 0-4H6V6h4V5a2 2 0 0 1 2-2z',
  palette: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.5-1.2.3-2.3 1.7-2.3H17a4 4 0 0 0 4-4c0-5-4-9.5-9-9.5zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01M17 11h.01',
  flask: 'M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3M7.5 15h9',
  pill: 'M10.5 20.5a5 5 0 0 1-7-7l10-10a5 5 0 0 1 7 7zM8.5 8.5l7 7',
  syringe: 'M18 2l4 4M15 5l4 4M17 7 8 16l-3 .5.5-3L14.5 4.5M3 21l4-4M10 12l2 2',
  stethoscope: 'M5 3v6a4 4 0 0 0 8 0V3M9 13v2a5 5 0 0 0 10 0v-2M19 11a2 2 0 1 0 0 .01',
  alert: 'M12 3 2 20h20zM12 10v4M12 17.5v.01',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  idcard: 'M3 5h18v14H3zM7 10h4M7 14h6M16 9.5a1.5 1.5 0 1 0 0 .01M14 15c.5-1.5 3.5-1.5 4 0',
  music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z',
  medal: 'M8 3h8l-2 6h-4zM12 21a5 5 0 1 0 0-10 5 5 0 0 0 0 10z',
  paperclip: 'm21 11.5-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.6-8.6a3.7 3.7 0 0 1 5.2 5.2l-8.6 8.6a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9',
  folder: 'M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  file: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7',
  camera: 'M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  printer: 'M7 8V3h10v5M7 17H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-3M7 14h10v7H7z',
  share: 'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
  briefcase: 'M3 8h18v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM8 8V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v3M3 13h18',
  cake: 'M4 21h16M5 21v-7h14v7M5 17c2 1.5 3.5 1.5 7 0s5 1.5 7 0M12 14V9M12 9c-1-1-1-2 0-3 1 1 1 2 0 3z',
  plane: 'M10 14 3 11l1-2 8 1 4-5a2 2 0 0 1 3 3l-5 4 1 8-2 1-3-7-3 3',
  users2: 'M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  command: 'M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z',
};
export function icon(name, size = 18, extra = '') {
  const s = document.createElementNS(SVG_NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
  s.setAttribute('aria-hidden', 'true');
  if (extra) s.setAttribute('class', extra);
  const p = document.createElementNS(SVG_NS, 'path'); p.setAttribute('d', P[name] || P.info); s.append(p);
  return s;
}
export function svg(tag, attrs = {}, ...kids) {
  const e = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
}

export const uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 9);
export const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
export const initials = (n = '') => n.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase() || '?';

export function autosize(ta) {
  const fit = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 2 + 'px'; };
  requestAnimationFrame(fit); ta.addEventListener('input', fit); return ta;
}

// ----- toasts
export function toast(msg, ic = 'check') {
  let box = $('.toasts'); if (!box) { box = h('div', { class: 'toasts' }); document.body.append(box); }
  const t = h('div', { class: 'toast' }, icon(ic, 16), msg); box.append(t);
  setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = 0; setTimeout(() => t.remove(), 300); }, 2400);
}

// ----- overlays
export function modal({ title, body, actions = [], wide = false, onClose }) {
  const close = () => { ov.remove(); document.removeEventListener('keydown', esc); onClose && onClose(); };
  const esc = e => { if (e.key === 'Escape') close(); };
  const foot = h('div', { class: 'modal-foot' }, actions.map(a => h('button', {
    class: 'btn ' + (a.kind || ''), onclick: () => { const r = a.onClick ? a.onClick(close) : undefined; if (r !== false && !a.keep) close(); }
  }, a.label)));
  const ov = h('div', { class: 'overlay', onmousedown: e => { if (e.target === ov) close(); } },
    h('div', { class: 'modal' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true' },
      h('div', { class: 'modal-head' }, h('h3', null, title), h('button', { class: 'btn ghost sm', onclick: close, 'aria-label': 'Close' }, icon('x', 16))),
      h('div', { class: 'modal-body' }, body), actions.length ? foot : null));
  document.body.append(ov); document.addEventListener('keydown', esc);
  const f = $('input,textarea,select', ov); f && setTimeout(() => f.focus(), 30);
  return close;
}
export function confirmBox(title, text, okLabel, onOk, danger = false) {
  modal({ title, body: h('p', { class: 'muted' }, text), actions: [{ label: 'Cancel' }, { label: okLabel, kind: danger ? 'primary' : 'gold', onClick: onOk }] });
}
export function drawer({ title, body }) {
  const close = () => { sc.remove(); d.remove(); document.removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') close(); };
  const sc = h('div', { class: 'overlay', style: { zIndex: 100 }, onmousedown: close });
  const d = h('aside', { class: 'drawer' }, h('div', { class: 'drawer-head' }, h('h3', null, title), h('button', { class: 'btn ghost sm', onclick: close }, icon('x', 16))), h('div', { class: 'drawer-body' }, body));
  document.body.append(sc, d); document.addEventListener('keydown', esc); return close;
}

// ----- form bindings: write straight into the store object without re-rendering
export function bindText(obj, key, { rows, placeholder = '', readOnly = false, cls = '', multiline = true, onInput, fk } = {}) {
  const common = {
    class: (multiline ? 'textarea ' : 'input ') + cls, placeholder, readOnly,
    'data-fk': fk, oninput: e => { obj[key] = e.target.value; touch(); onInput && onInput(e.target.value, e.target); },
  };
  if (!multiline) return h('input', { ...common, type: 'text', value: obj[key] || '' });
  const ta = h('textarea', { ...common, rows: rows || 1 }); ta.value = obj[key] || ''; return autosize(ta);
}
let touchFn = () => {};
export const onTouch = fn => { touchFn = fn; };
export const touch = () => touchFn();

export function seg({ options, value, onChange, kind = '', disabled = false }) {
  return h('div', { class: 'seg ' + kind, 'data-disabled': disabled ? '1' : null },
    options.map(o => h('button', { type: 'button', class: (o.value === value ? 'on ' : '') + (o.color || ''), title: o.title || '', onclick: () => onChange(o.value) },
      o.icon ? icon(o.icon, 14) : null, o.label)));
}
export function field(label, input, hint, opt) {
  return h('label', { class: 'field' }, label ? h('span', { class: 'label' }, label, opt ? h('span', { class: 'opt' }, 'optional') : null) : null, input, hint ? h('span', { class: 'hint' }, hint) : null);
}
export function selectEl(opts, value, onChange, cls = '') {
  const s = h('select', { class: 'select ' + cls, onchange: e => onChange(e.target.value) },
    opts.map(o => { const v = typeof o === 'string' ? { value: o, label: o } : o; return h('option', { value: v.value, selected: v.value === value }, v.label); }));
  return s;
}
export function pageHead({ eyebrow, title, sub, actions }) {
  return h('div', { class: 'page-head' }, h('div', { class: 'titles' },
    eyebrow ? h('div', { class: 'eyebrow' }, h('i'), eyebrow) : null, h('h1', { class: 'page-title' }, title), sub ? h('p', { class: 'page-sub' }, sub) : null),
    actions ? h('div', { class: 'head-actions' }, actions) : null);
}
export function callout(kind, ic, title, desc, extra) {
  return h('div', { class: 'callout ' + kind }, h('div', { class: 'ico' }, icon(ic, 16)), h('div', { class: 'grow' }, h('div', { class: 't' }, title), desc ? h('div', { class: 'd' }, desc) : null), extra || null);
}
export function emptyState(ic, title, text, action) {
  return h('div', { class: 'empty' }, h('div', { class: 'em-ico' }, icon(ic, 24)), h('h3', null, title), h('p', null, text), action ? h('div', { style: { marginTop: '16px' } }, action) : null);
}

// Child avatar: the child's photo when there is one, otherwise their initials.
export const childAvatar = (c, cls = '') => c && c.photo
  ? h('div', { class: 'avatar photo ' + cls, style: { backgroundImage: `url(${c.photo})` }, title: c.name })
  : h('div', { class: 'avatar ' + cls }, initials(c ? c.name : ''));
