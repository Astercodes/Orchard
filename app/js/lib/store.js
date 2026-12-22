// Persistent state. The family's data lives in IndexedDB (room for hundreds of MB), not localStorage (about 5 MB).
// Data saved by older versions in localStorage is moved across automatically the first time the app opens.
import { uid, debounce } from './dom.js';
const KEY = 'orchard.portal.v1', DBN = 'orchards-state', ST = 'kv';

// When a save is refused, the app says so instead of failing quietly.
export const storage = { failing: false, mode: 'idb', used: () => JSON.stringify(state).length, estimate: async () => { try { const e = await navigator.storage.estimate(); return { usage: e.usage || 0, quota: e.quota || 0 }; } catch { return null; } } };
const flag = bad => { if (storage.failing !== bad) { storage.failing = bad; dispatchEvent(new Event('orchard:storage')); } };

let dbp;
const idb = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
const run = async (mode, fn) => { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction(ST, mode), q = fn(t.objectStore(ST)); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); };
const lsGet = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

const blank = () => ({ v: 1, settings: { role: 'parent', openModule: 'goal' }, activeChildId: null, children: [], data: {} });
let state = blank();
export async function initStore() {
  let s = null;
  try { s = await run('readonly', o => o.get(KEY)); } catch { storage.mode = 'ls'; }
  if (storage.mode === 'idb' && !s) {                       // first run on this version: move the old localStorage copy across
    const old = lsGet();
    if (old && old.children) {
      try { await run('readwrite', o => o.put(old, KEY)); const back = await run('readonly', o => o.get(KEY)); if (back && back.children.length === old.children.length) { s = back; localStorage.removeItem(KEY); } else s = old; }
      catch { s = old; storage.mode = 'ls'; }
    }
  }
  if (storage.mode === 'ls') s = lsGet();
  state = s || blank();
}

// Write now. The theme is mirrored in a tiny localStorage key so the page can pick light or dark before anything else loads.
// Two tabs open on the same family: when one saves, the other picks up the newer copy instead of overwriting it later.
const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('orchards-state') : null;
let pending = false, stale = false;
const adopt = async () => {
  if (pending || storage.mode !== 'idb') return;
  try { const s = await run('readonly', o => o.get(KEY)); if (s && s.children) { state = s; stale = false; subs.forEach(f => f()); hooks.onExternal && hooks.onExternal(); } } catch { /* keep what we have */ }
};
if (bc) {
  bc.onmessage = () => { if (document.hasFocus() && document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { stale = true; return; } adopt(); };
  addEventListener('focus', () => { if (stale) adopt(); });
}
const write = async () => {
  try { localStorage.setItem('orchard.theme', (state.settings && state.settings.theme) || 'light'); } catch { /* ignore */ }
  try {
    if (storage.mode === 'idb') await run('readwrite', o => o.put(state, KEY));
    else localStorage.setItem(KEY, JSON.stringify(state));
    flag(false); pending = false; bc && bc.postMessage('saved');
  } catch (e) { console.warn('save failed', e); flag(true); }
};
const clearAll = async () => { try { if (storage.mode === 'idb') await run('readwrite', o => o.delete(KEY)); else localStorage.removeItem(KEY); } catch { /* ignore */ } };
export const localAdapter = { save: write, clear: clearAll };

const subs = new Set();
export const hooks = { onSave: null, onExternal: null };            // onSave: the cloud layer listens; onExternal: another tab saved, redraw
const persist = debounce(() => { write(); hooks.onSave && hooks.onSave(state); }, 200);
addEventListener('pagehide', () => write());
document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && write());

export const store = {
  get state() { return state; },
  subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
  save() { pending = true; persist(); },                       // silent save (typing)
  commit(fn) { fn(state); pending = true; persist(); subs.forEach(f => f()); },  // save + notify
  hasChildren: () => state.children.length > 0,
  child() { return state.children.find(c => c.id === state.activeChildId) || state.children[0] || null; },
  data(id) {
    const c = id || (store.child() && store.child().id); if (!c) return null;
    const d = state.data[c] || (state.data[c] = {});
    for (const k of ['monthly', 'annual', 'sprints', 'habits']) d[k] = d[k] || {};
    d.milestones = d.milestones || [];
    return d;
  },
  addChild(c) {
    const child = { id: uid('c'), ...c };
    store.commit(s => { s.children.push(child); s.activeChildId = child.id; });
    return child;
  },
  setActive(id) { store.commit(s => { s.activeChildId = id; }); },
  exportJSON() { return JSON.stringify(state, null, 2); },
  importJSON(txt) { const o = JSON.parse(txt); if (!o || !o.children) throw new Error('Not an ORCHARDS export'); state = o; subs.forEach(f => f()); return write(); },
  reset() { state = blank(); subs.forEach(f => f()); return clearAll(); },
  replace(s, quiet) { state = s; const done = write(); if (!quiet) subs.forEach(f => f()); return done; },   // the promise resolves once the copy is safely stored
  flush: () => write(),
};
