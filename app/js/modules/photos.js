// Photos: every picture attached anywhere in the portal, gathered in one place and grouped.
import { h, icon, pageHead, emptyState } from '../lib/dom.js';
import { openFile, thumb, isImage } from '../lib/files.js';
import { MODULES } from './registry.js';
import { fmt, parse } from '../lib/dates.js';

const cap = s => String(s || '').replace(/[-_]/g, ' ').replace(/^./, c => c.toUpperCase());
const dateOf = x => { for (const k of ['date', 'when', 'start', 'taken', 'day']) if (typeof x[k] === 'string' && /^\d{4}-\d\d-\d\d/.test(x[k])) return x[k].slice(0, 10); return ''; };
const titleOf = x => { for (const k of ['title', 'name', 'item', 'what', 'ms', 'moment', 'q', 'event']) if (typeof x[k] === 'string' && x[k].trim()) return x[k]; for (const v of Object.values(x)) if (typeof v === 'string' && v.trim() && !/^\d{4}-/.test(v) && v.length < 80) return v; return 'Photo'; };

// Walk a child's data and list every image with where it came from.
export function collect(d, child) {
  const out = [];
  const where = path => { const mod = MODULES.find(m => m.id === path[0]), f = mod && mod.features.find(z => z.id === path[2]); return { area: mod ? mod.name : cap(path[0]), feature: f ? f.name : cap(path[2] || path[1]), href: mod && f ? `#/${mod.id}/${f.id}` : '#/documents' }; };
  const walk = (o, path, ctxItem, depth) => {
    if (!o || typeof o !== 'object' || depth > 7) return;
    if (Array.isArray(o)) { o.forEach(x => walk(x, path, ctxItem, depth + 1)); return; }
    if (Array.isArray(o.files)) { const w = where(path); o.files.filter(m => m && m.id && isImage(m)).forEach(m => out.push({ meta: m, title: titleOf(o), date: dateOf(o), child, ...w })); }
    for (const [k, v] of Object.entries(o)) if (k !== 'files' && v && typeof v === 'object') walk(v, [...path, ...(depth < 3 ? [k] : [])].slice(0, 4), ctxItem, depth + 1);
  };
  for (const [mk, v] of Object.entries(d || {})) {
    if (mk === 'vault') { (v || []).forEach(x => x.file && isImage(x.file) && out.push({ meta: x.file, title: x.title || 'Document', date: x.date || '', child, area: 'Documents vault', feature: 'All documents', href: '#/documents' })); continue; }
    walk(v, [mk], null, 0);
  }
  return out;
}

export function render(ctx) {
  const st = ctx.store.state.settings, by = st.photoGroup || 'area', all = !!st.photoAll, kids = ctx.store.state.children;
  const pool = (all ? kids : [ctx.child]).flatMap(c => collect(ctx.store.state.data[c.id], c.name));
  const key = p => by === 'year' ? (p.date ? p.date.slice(0, 4) : 'Undated') : by === 'month' ? (p.date ? fmt(parse(p.date), { month: 'long', year: 'numeric' }) : 'Undated') : by === 'child' ? p.child : `${p.area} · ${p.feature}`;
  const groups = new Map(); pool.sort((a, b) => (b.date || '').localeCompare(a.date || '')).forEach(p => { const k = key(p); (groups.get(k) || groups.set(k, []).get(k)).push(p); });
  const names = [...groups.keys()].sort((a, b) => by === 'year' || by === 'month' ? (a === 'Undated') - (b === 'Undated') : a.localeCompare(b));
  const set = (k, v) => { st[k] = v; ctx.store.save(); ctx.rerender(); };
  return h('div', null,
    pageHead({ eyebrow: 'Platform', title: 'Photos', sub: `Every photo attached anywhere in ORCHARDS, gathered in one place${all ? ' for the whole family' : ' for ' + ctx.child.name}. Click a photo to view it; click its caption to open the record it belongs to.` }),
    h('div', { class: 'row wrap', style: { marginBottom: '16px', gap: '8px' } }, h('span', { class: 'muted small' }, 'Group by'), [['area', 'Where from'], ['year', 'Year'], ['month', 'Month'], ...(all ? [['child', 'Child']] : [])].map(([v, l]) => h('button', { class: 'pill-btn' + (by === v ? ' on' : ''), onclick: () => set('photoGroup', v) }, l)),
      kids.length > 1 ? h('button', { class: 'pill-btn' + (all ? ' on' : ''), style: { marginLeft: 'auto' }, onclick: () => { st.photoAll = !all; if (all && st.photoGroup === 'child') st.photoGroup = 'area'; set('photoAll', !all); } }, icon('users', 13), all ? 'All children' : 'This child only') : null, h('span', { class: 'badge' }, `${pool.length} photo${pool.length === 1 ? '' : 's'}`)),
    pool.length ? h('div', { class: 'stack-lg' }, names.map(n => h('div', { class: 'card pad stack' }, h('div', { class: 'row between' }, h('h3', { class: 'h3' }, n), h('span', { class: 'badge' }, groups.get(n).length)),
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: '12px' } }, groups.get(n).map(p => h('figure', { style: { margin: 0, display: 'flex', flexDirection: 'column', gap: '4px' } }, (() => { const t = thumb(p.meta, 'file-thumb'); Object.assign(t.style, { width: '100%', height: '120px', borderRadius: '10px', backgroundSize: 'cover', backgroundPosition: 'center', backgroundColor: '#F1F2F5', display: 'flex', alignItems: 'center', justifyContent: 'center' }); return t; })(), h('a', { href: p.href, class: 'small strong', style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: p.title }, p.title), h('span', { class: 'tiny muted' }, [by === 'child' ? null : all ? p.child : null, by === 'area' ? null : p.feature, p.date ? fmt(parse(p.date), { day: 'numeric', month: 'short', year: 'numeric' }) : null].filter(Boolean).join(' · ')))))))) : h('div', { class: 'card' }, emptyState('camera', 'No photos yet', 'Attach a photo to any entry (bucket list, milestone letters, stories, the Documents vault) and it will appear here, grouped.')));
}
