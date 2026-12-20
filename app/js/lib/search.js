// Search across what has been written: every record for every child, found by words inside it.
import { MODULES, findFeature } from '../modules/registry.js';
import { CFG } from '../modules/learning/journals.js';
import { MOD } from '../modules/cognitive/model.js';

let ready;
// Journal configs register themselves when a feature loads, so load them once before the first search.
export const prepare = () => ready || (ready = Promise.all(MODULES.filter(m => m.live).flatMap(m => m.features.map(f => f.loader().catch(() => null)))));

const FIXED = { monthly: ['goal-planning', 'monthly', 'Monthly goals'], annual: ['goal-planning', 'annual', 'Annual plan'], sprints: ['goal-planning', 'sprint', '90-day sprints'], habits: ['goal-planning', 'habits', 'Habits'], milestones: ['goal-planning', 'milestone', 'Milestones'], vault: ['documents', '', 'Documents'] };
const ACAD = { entries: ['grades', 'Grades'], meetings: ['meetings', 'Parent-teacher notes'], exams: ['exams', 'Exams'], projects: ['projects', 'Projects'], homework: ['homework', 'Homework'], semesters: ['semester', 'Semester goals'] };
const SKIP = new Set(['id', 'photo', 'files', 'file', 'color', 'icon', 'created', 'updated', 'seed']);
const textOf = o => { const out = []; for (const [k, v] of Object.entries(o)) if (!SKIP.has(k) && typeof v === 'string' && v.length > 1 && !/^(\d{4}-\d{2}(-\d{2})?|[a-z]+_[a-z0-9]{6,})$/.test(v)) out.push([k, v]); return out; };

function* records(node, ctx, depth = 0) {
  if (!node || typeof node !== 'object' || depth > 7) return;
  if (Array.isArray(node)) { for (const x of node) { if (x && typeof x === 'object' && !Array.isArray(x)) { if (textOf(x).length) yield [x, ctx]; yield* records(x, ctx, depth + 1); } } return; }
  for (const [k, v] of Object.entries(node)) { if (v && typeof v === 'object') yield* records(v, ctx, depth + 1); }
}

export async function buildIndex(store) {
  await prepare();
  const idx = [], s = store.state;
  for (const c of s.children) {
    const d = s.data[c.id] || {};
    for (const [top, val] of Object.entries(d)) {
      if (!val || typeof val !== 'object') continue;
      if (MOD[top] && val.journals) {
        for (const [jk, j] of Object.entries(val.journals)) {
          const cfg = CFG[jk], feat = findFeature(MOD[top].base, jk); if (!feat || !feat.feature) continue;
          for (const [col, arr] of Object.entries((j && j.cols) || {})) {
            if (!Array.isArray(arr)) continue; const cc = cfg && cfg.cols[col];
            for (const x of arr) { const t = textOf(x); if (!t.length) continue; let title = ''; try { title = cc && cc.title ? String(cc.title(x)) : ''; } catch { /* fall back */ } idx.push({ cid: c.id, child: c.name, where: `${MOD[top].name} · ${feat.feature.name}`, sub: cc ? cc.label : col, href: `#/${MOD[top].base}/${jk}/${col}`, icon: feat.feature.icon, title: title || t[0][1], text: t.map(a => a[1]).join(' \n '), f: t.map(a => a[1]) }); }
          }
        }
      } else if (FIXED[top]) {
        const [m, f, label] = FIXED[top];
        for (const [x] of records(val, 0)) { const t = textOf(x); if (t.length) idx.push({ cid: c.id, child: c.name, where: label, sub: '', href: m === 'documents' ? '#/documents' : `#/${m}/${f}`, icon: m === 'documents' ? 'folder' : 'target', title: t[0][1], text: t.map(a => a[1]).join(' \n '), f: t.map(a => a[1]) }); }
      } else if (top === 'academic') {
        for (const [ak, [f, label]] of Object.entries(ACAD)) for (const [x] of records(val[ak], 0)) { const t = textOf(x); if (t.length) idx.push({ cid: c.id, child: c.name, where: 'Academic · ' + label, sub: '', href: `#/academic/${f}`, icon: 'bookOpen', title: t[0][1], text: t.map(a => a[1]).join(' \n '), f: t.map(a => a[1]) }); }
      }
    }
  }
  return idx;
}
export function search(idx, q, limit = 30) {
  const toks = q.toLowerCase().split(/\s+/).filter(t => t.length > 1); if (!toks.length) return [];
  const out = [];
  const seen = new Set();
  for (const r of idx) {
    const low = (r.title + ' ' + r.text).toLowerCase(); if (!toks.every(t => low.includes(t))) continue;
    const key = r.cid + r.href + r.title + r.f.join('|'); if (seen.has(key)) continue; seen.add(key);
    const hit = r.f.find(v => v !== r.title && v.toLowerCase().includes(toks[0])) || r.f.find(v => v !== r.title) || '', at = hit.toLowerCase().indexOf(toks[0]), from = Math.max(0, at - 40), snip = hit ? (from > 0 ? '…' : '') + hit.slice(from, from + 130) : '';
    out.push({ ...r, snip, score: (r.title.toLowerCase().includes(toks[0]) ? 2 : 0) + toks.filter(t => r.title.toLowerCase().includes(t)).length });
    if (out.length > 400) break;
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}
