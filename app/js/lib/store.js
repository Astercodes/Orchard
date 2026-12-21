// Persistent state with a swappable storage adapter (localStorage now; API/DB later).
import { uid, debounce } from './dom.js';
const KEY = 'orchard.portal.v1';

// Browsers allow about 5 million characters per site. When a save is refused, the app says so instead of failing quietly.
export const storage = { failing: false, used: () => { try { return (localStorage.getItem(KEY) || '').length; } catch { return 0; } }, limit: 5 * 1024 * 1024 };
export const localAdapter = {
  load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); if (storage.failing) { storage.failing = false; dispatchEvent(new Event('orchard:storage')); } } catch (e) { console.warn('save failed', e); if (!storage.failing) { storage.failing = true; dispatchEvent(new Event('orchard:storage')); } } },
  clear() { localStorage.removeItem(KEY); },
};
let adapter = localAdapter;
export const setAdapter = a => { adapter = a; };

const blank = () => ({ v: 1, settings: { role: 'parent', openModule: 'goal' }, activeChildId: null, children: [], data: {} });
let state = adapter.load() || blank();
const subs = new Set();
export const hooks = { onSave: null };            // the cloud layer listens here
const persist = debounce(() => { adapter.save(state); hooks.onSave && hooks.onSave(state); }, 200);
addEventListener('pagehide', () => adapter.save(state));

export const store = {
  get state() { return state; },
  subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
  save() { persist(); },                       // silent save (typing)
  commit(fn) { fn(state); persist(); subs.forEach(f => f()); },  // save + notify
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
  importJSON(txt) { const o = JSON.parse(txt); if (!o || !o.children) throw new Error('Not an ORCHARDS export'); state = o; adapter.save(state); subs.forEach(f => f()); },
  reset() { adapter.clear(); state = blank(); subs.forEach(f => f()); },
  replace(s, quiet) { state = s; adapter.save(state); if (!quiet) subs.forEach(f => f()); },
};
