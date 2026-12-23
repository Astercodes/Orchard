// Cloud account and sync (Supabase). Email + password sign-in, one saved copy of the family's data, and photos in private storage.
// The browser keeps working offline: every change is saved locally first, then pushed a moment later.
import { store, hooks } from './store.js';
import { fileHooks, allBlobIds, getBlob, putLocal } from './files.js';
import { debounce } from './dom.js';

const URL = 'https://sdundibebtmowdqmvqun.supabase.co';
const KEY = 'sb_publishable_tPicTZ5Tl8Upi0sC6Udkyw_RRV24lNr';   // publishable key: safe in the browser, access is enforced by row-level security
const AUTH = 'orchard.auth', META = 'orchard.cloud';
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)), del: k => localStorage.removeItem(k) };

export const cloud = { status: 'off', message: '', listeners: new Set() };   // off | idle | syncing | saved | offline | error
const set = (status, message = '') => { cloud.status = status; cloud.message = message; cloud.listeners.forEach(f => f()); };
export const session = () => ls.get(AUTH);
export const signedIn = () => !!session();
const meta = () => ls.get(META) || {};

async function raw(path, { method = 'GET', body, headers = {}, token, blob } = {}) {
  const r = await fetch(URL + path, { method, headers: { apikey: KEY, ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(blob ? {} : body ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: blob || (body ? JSON.stringify(body) : undefined) });
  return r;
}
async function token() {
  let s = session(); if (!s) throw new Error('Not signed in');
  if (s.expires_at - 60 < Date.now() / 1000) {
    const r = await raw('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh_token } }), j = await r.json();
    if (!r.ok) { ls.del(AUTH); set('off'); throw new Error('Session expired. Please sign in again.'); }
    s = keep(j);
  }
  return s.access_token;
}
const keep = j => { const s = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600), user: { id: j.user.id, email: j.user.email } }; ls.set(AUTH, s); return s; };
const api = async (path, o = {}) => raw(path, { ...o, token: await token() });

export async function signUp(email, password) {
  const r = await raw('/auth/v1/signup', { method: 'POST', body: { email, password, data: {}, gotrue_meta_security: {} } }), j = await r.json();
  if (!r.ok) throw new Error(j.msg || j.error_description || j.message || 'Could not create the account');
  if (!j.access_token) return { confirm: true };             // email confirmation required
  keep(j); return { confirm: false };
}
export async function signIn(email, password) {
  const r = await raw('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } }), j = await r.json();
  if (!r.ok) throw new Error(/confirm/i.test(j.msg || j.error_description || '') ? 'Please confirm your email first. Check your inbox.' : j.error_description || j.msg || 'Wrong email or password');
  keep(j);
}
export async function resetPassword(email) { const r = await raw('/auth/v1/recover', { method: 'POST', body: { email } }); if (!r.ok) throw new Error('Could not send the reset email'); }
export function signOut() { ls.del(AUTH); ls.del(META); set('off'); }

// ---------- family + state ----------
async function family() {
  const m = meta(); if (m.fid) return m.fid;
  const r = await api('/rest/v1/rpc/orchard_create_family', { method: 'POST', body: {} }), j = await r.json();
  if (!r.ok) throw new Error(j.message || 'Could not set up the family account');
  ls.set(META, { ...m, fid: j, version: 0 }); return j;
}
async function pull(fid) {
  const r = await api(`/rest/v1/orchard_goal_state?family_id=eq.${fid}&select=version,state,updated_at`), j = await r.json();
  if (!r.ok) throw new Error(j.message || 'Could not read the cloud copy');
  if (j[0]) { j[0].state = await unpack(j[0].state); await hydrateState(j[0].state); }
  return j[0] || null;
}
// Family data is compressed before it goes to the cloud (about ten times smaller), with the child names kept readable beside it
// so the server can still list versions and tell whether a family has data. Older uncompressed copies are read as they are.
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const pipe = async (data, T) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new T('gzip'))).arrayBuffer());
// Once the family's Module 1 data lives in the record tables, the whole-family save no longer carries it.
const flagged = st => ((st.settings && st.settings.tableModules) || []).filter(m => TABLE_MODULES.includes(m));
function stripTables(state) {
  const mods = flagged(state); if (!mods.length) return state;
  const out = { ...state, data: { ...state.data } };
  for (const cid of Object.keys(out.data)) { const d = { ...out.data[cid] }; mods.forEach(m => delete d[m]); out.data[cid] = d; }
  return out;
}
export async function pack(state) {
  state = stripTables(state);
  if (typeof CompressionStream === 'undefined') return JSON.parse(JSON.stringify(state));
  const gz = await pipe(JSON.stringify(state), CompressionStream);
  return { v: 2, children: (state.children || []).map(c => ({ id: c.id, name: c.name })), gz: b64(gz) };
}
export async function unpack(s) {
  if (!s || !s.gz) return s;
  const raw = await pipe(unb64(s.gz), DecompressionStream);
  return JSON.parse(new TextDecoder().decode(raw));
}
const isDemo = s => !!(s.settings && s.settings.sampleV);
const hasData = s => s.children && s.children.length > 0;
async function push(fid, state) {
  const m = meta(), s = await pack(state), me = session().user.id;
  if (!m.version) {
    const r = await api('/rest/v1/orchard_goal_state', { method: 'POST', body: { family_id: fid, version: 1, state: s, updated_by: me }, headers: { Prefer: 'return=minimal' } });
    if (r.status === 409) return 'conflict'; if (!r.ok) throw new Error('Could not save to the cloud');
    ls.set(META, { ...m, version: 1, at: Date.now() }); return 'ok';
  }
  const r = await api(`/rest/v1/orchard_goal_state?family_id=eq.${fid}&version=eq.${m.version}`, { method: 'PATCH', body: { state: s, version: m.version + 1, updated_at: new Date().toISOString(), updated_by: me }, headers: { Prefer: 'return=representation' } }), j = await r.json();
  if (!r.ok) throw new Error(j.message || 'Could not save to the cloud');
  if (!j.length) return 'conflict';
  ls.set(META, { ...m, version: m.version + 1, at: Date.now() }); return 'ok';
}

let busy = false, again = false;
export async function syncNow() {
  if (!signedIn() || isDemo(store.state)) { if (signedIn()) set('idle', 'Sample data is not saved to the cloud'); return; }
  if (!hasData(store.state)) return;
  if (busy) { again = true; return; }
  busy = true; set('syncing');
  try {
    const fid = await family(), res = await push(fid, store.state);
    if (res === 'conflict') { set('error', 'Another device saved changes. Open Cloud account to choose which copy to keep.'); cloud.conflict = true; }
    else { cloud.conflict = false; setDirty(false); set('saved'); uploadMissing(fid).catch(() => {}); syncGoalTables().then(syncAcademicTables).then(syncLearningTables).then(syncCognitiveTables).then(syncRoutineTables).then(syncHealthTables).then(syncNutritionTables).then(syncSocialTables).then(syncCharacterTables).then(syncFinanceTables).then(syncMemoryTables).then(syncReviewTables).then(syncTalentsTables).then(syncLifestagesTables).then(syncSpiritualTables).then(syncDocs).then(pruneChildren).then(maybeEnableTables).then(() => { if (cloud.moduleConflicts.length) setDirty(true); }, () => { if (flagged(store.state).length) setDirty(true); }).catch(() => {}); }
  } catch (e) { set(navigator.onLine === false || /fetch/i.test(String(e)) ? 'offline' : 'error', e.message); }
  busy = false; if (again) { again = false; syncNow(); }
}
const queue = debounce(syncNow, 2500);
const setDirty = v => { const m = meta(); if (m.fid && !!m.dirty !== v) ls.set(META, { ...m, dirty: v }); };
hooks.onSave = () => { if (signedIn() && !isDemo(store.state)) { setDirty(true); queue(); } };
addEventListener('online', () => signedIn() && syncNow());

// Stay in step with the other parent: look for newer cloud data when the app opens, regains focus, and every minute.
// If this device has no unsaved changes, the newer copy is loaded quietly; otherwise the person is asked.
cloud.onRemote = null;
async function checkBlob() {
  if (!signedIn() || isDemo(store.state) || busy || navigator.onLine === false) return;
  try {
    const m = meta(); if (!m.fid || !m.version) return;
    const r = await api(`/rest/v1/orchard_goal_state?family_id=eq.${m.fid}&select=version`), j = await r.json();
    if (!r.ok || !j[0] || j[0].version <= m.version) return;
    if (m.dirty) { cloud.conflict = true; set('error', 'The other parent saved changes. Open Cloud account to choose which copy to keep.'); return; }
    const full = await pull(m.fid); if (!full || !full.state) return;
    ls.set(META, { ...m, version: full.version, at: Date.now() }); await store.replace(full.state, true); set('saved', 'Updated from the cloud');
    cloud.onRemote && cloud.onRemote();
  } catch { /* offline or signed out: try again later */ }
}
// Module 1 can change in the record tables without the whole-family copy changing (the other parent's two saves land a moment apart),
// so the part version numbers are checked on their own. A part this device has changed and not yet sent is never overwritten.
async function checkModules() {
  if (!signedIn() || isDemo(store.state) || navigator.onLine === false || !flagged(store.state).length || meta().dirty) return;
  try {
    const vers = await rpc('orchard_module_versions'), mine = modVer(), mods = flagged(store.state), take = [];
    for (const v of vers) {
      const k = modKey(v.child, v.module), live = store.state.data[v.child] && store.state.data[v.child][v.module];
      if (!mods.includes(v.module) || !store.state.children.some(c => c.id === v.child) || v.version <= (mine[k] || 0)) continue;
      const pending = live !== undefined && goalSeen[v.child + 'd' + v.module] !== undefined && goalSeen[v.child + 'd' + v.module] !== 'd' + JSON.stringify(live);
      if (!pending) take.push(v);
    }
    if (!take.length) return;
    const st = JSON.parse(JSON.stringify(store.state));
    for (const v of take) { const val = await readModule(v.child, v.module); st.data[v.child][v.module] = val; setModVer(modKey(v.child, v.module), v.version); goalSeen[v.child + 'd' + v.module] = 'd' + JSON.stringify(val); }
    await store.replace(st, true); set('saved', 'Updated from the cloud'); cloud.onRemote && cloud.onRemote();
  } catch { /* offline or signed out: try again later */ }
}
export async function checkRemote() { await checkBlob(); await checkModules(); }
setInterval(checkRemote, 60000);
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && checkRemote());

// Connect after sign-in: decide which copy wins when both exist.
export async function connect() {
  const fid = await family(), remote = await pull(fid), local = store.state;
  if (!remote) { ls.set(META, { fid, version: 0 }); if (hasData(local) && !isDemo(local)) await syncNow(); else set('idle'); return { result: 'empty' }; }
  const remoteHas = remote.state && hasData(remote.state);
  if (!hasData(local) || isDemo(local)) {
    if (remoteHas) { ls.set(META, { fid, version: remote.version, at: Date.now() }); await store.replace(remote.state); set('saved'); return { result: 'downloaded' }; }
    ls.set(META, { fid, version: remote.version }); set('idle'); return { result: 'empty' };
  }
  ls.set(META, { fid, version: remote.version });
  return { result: 'choose', remote, remoteChildren: (remote.state.children || []).map(c => c.name), localChildren: local.children.map(c => c.name) };
}
export async function useCloudCopy() { const m = meta(), fid = await family(), r = await pull(fid); if (r && r.state) { await hydrateState(r.state, { force: true }); ls.set(META, { ...m, fid, version: r.version }); await store.replace(r.state); cloud.conflict = false; set('saved'); } }
export async function useThisDevice() { const fid = await family(), r = await pull(fid); ls.set(META, { ...meta(), fid, version: r ? r.version : 0 }); cloud.conflict = false; await syncNow(); }

// ---------- family and parent invites ----------
const rpc = async (fn, body = {}) => { const r = await api('/rest/v1/rpc/' + fn, { method: 'POST', body }), j = await r.json().catch(() => null); if (!r.ok) throw new Error((j && j.message) || 'Something went wrong'); return j; };
export const listFamily = () => rpc('orchard_list_family');
export const createInvite = email => rpc('orchard_create_invite', { p_email: email || null });
export const revokeInvite = code => rpc('orchard_revoke_invite', { p_code: code });
export const removeMember = uid => rpc('orchard_remove_member', { p_user: uid });
export const inviteLink = code => `${location.origin}${location.pathname}?invite=${code}`;
export async function acceptInvite(code) {
  const fid = await rpc('orchard_accept_invite', { p_code: code });
  ls.set(META, { fid, version: 0 }); return fid;   // connect() then loads the family's data
}

// ---------- Module 1 (Goal Planner OS) in its own tables ----------
// The app still saves the whole family above. This also writes the Goal Planner records into real tables
// (monthly goals, annual goals, sprints, habits and ticks, milestones) so the server can read and total them.
export function goalPayload(d, child) {
  const pl = { child: { id: child.id, name: child.name, dob: child.dob || null, parent: child.parent || null }, sheets: [], goals: [], annualPlans: [], annualGoals: [], sprints: [], habits: [], ticks: [], milestones: [] };
  for (const [mk, sh] of Object.entries(d.monthly || {})) { pl.sheets.push({ month: mk, focus: sh.focusWord, reflection: sh.reflection || null }); (sh.goals || []).forEach(g => pl.goals.push({ ...g, month: mk })); }
  for (const [y, a] of Object.entries(d.annual || {})) {
    pl.annualPlans.push({ year: y, vision: a.vision || null, profile: a.profile || null, wishes: a.wishes || null });
    for (const [area, ar] of Object.entries(a.areas || {})) (ar.goals || []).forEach(g => pl.annualGoals.push({ id: g.id, year: y, area, text: g.text, success: g.success, parent: g.parent, q: g.q }));
  }
  for (const [qk, sp] of Object.entries(d.sprints || {})) (sp.sprints || []).forEach((x, i) => pl.sprints.push({ quarter: qk, idx: i, theme: sp.theme, start: sp.start, end: sp.end, area: x.area, goal: x.goal, success: x.success, commitment: x.commitment, why: x.why, weeks: x.weeks, checkins: i === 0 ? sp.checkins : null }));
  for (const [mk, hb] of Object.entries(d.habits || {})) { (hb.selected || []).forEach(x => pl.habits.push({ month: mk, id: x.id, area: x.area, name: x.name, word: hb.word })); for (const [id, days] of Object.entries(hb.ticks || {})) pl.ticks.push({ month: mk, id, days }); }
  (d.milestones || []).forEach(m => pl.milestones.push({ id: m.id, name: m.name, date: m.date, type: m.type, readiness: m.readiness, vision: m.vision, weeks: m.weeks, detail: { day: m.day, celebration: m.celebration, reflection: m.reflection, created: m.created } }));
  return pl;
}
const goalSeen = {};
export async function syncGoalTables() {
  if (!signedIn() || isDemo(store.state)) return;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d) continue;
    const pl = goalPayload(d, c), key = JSON.stringify(pl); if (goalSeen[c.id] === key) continue;
    await rpc('orchard_sync_goal_planner', { p: pl }); goalSeen[c.id] = key;
  }
}
export function academicPayload(d, child) {
  const a = d.academic || {}, pl = { child_id: child.id, weights: a.weights || null, rules: { rules: a.homework && a.homework.rules, own: a.homework && a.homework.rulesOwn },
    subjects: (a.subjects || []).map(x => ({ ...x })), entries: a.entries || [], comments: a.comments || [], homework: [], long: (a.homework && a.homework.long) || [],
    exams: (a.exams || []).map(x => ({ id: x.id, name: x.name, type: x.type, date: x.date, hours: x.hours, subjects: x.subjects, detail: { topics: x.topics, papers: x.papers, days: x.days, prefs: x.prefs, checklist: x.checklist, reflection: x.reflection } })),
    meetings: (a.meetings || []).map(x => ({ id: x.id, date: x.date, type: x.type, teacher: x.teacher, role: x.role, subject: x.subject, school: x.school, flagged: !!(x.flag && x.flag.on), flagResolved: !!(x.flag && x.flag.resolved), detail: x })),
    semesters: (a.semesters || []).map(x => ({ id: x.id, name: x.name, school: x.school, yearGroup: x.yearGroup, start: x.start, mid: x.mid, end: x.end, detail: x })),
    projects: (a.projects || []).map(x => ({ id: x.id, title: x.title, subject: x.subject, type: x.type, teacher: x.teacher, assigned: x.assigned, due: x.due, mode: x.mode, marks: x.marks, grade: x.grade, detail: x })) };
  for (const [wk, w] of Object.entries((a.homework && a.homework.weeks) || {})) (w.items || []).forEach(i => pl.homework.push({ id: i.id, week: wk, goal: w.goal, subject: i.subject, task: i.task, due: i.due, est: i.est, priority: i.priority, days: i.days, status: i.status }));
  return pl;
}
export async function syncAcademicTables() {
  if (!signedIn() || isDemo(store.state)) return;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d || !d.academic) continue;
    const pl = academicPayload(d, c), key = 'a' + JSON.stringify(pl); if (goalSeen[c.id + 'a'] === key) continue;
    await rpc('orchard_sync_academic', { p: pl }); goalSeen[c.id + 'a'] = key;
  }
}
export const academicOverview = childId => rpc('orchard_academic_overview', { p_child: childId });
export function learningPayload(d, child) {
  const l = d.learning || {}, pl = { child_id: child.id, interest: l.interest || [], books: l.books || [], readGoals: l.readGoals || {}, enrich: l.enrich || [], mentors: l.mentors || [],
    mentorNotes: [...(l.msessions || []).map(x => ({ ...x, kind: 'session' })), ...(l.mcomms || []).map(x => ({ ...x, kind: 'communication' }))],
    performances: [...(l.events || []).map(x => ({ ...x, kind: 'event' })), ...(l.shows || []).map(x => ({ ...x, kind: 'show' })), ...(l.pbs || []).map(x => ({ ...x, kind: 'personal_best', name: x.metric }))], journals: [] };
  const first = (o, ks) => { for (const k of ks) if (o[k] != null && o[k] !== '') return o[k]; return null; };
  for (const [jk, j] of Object.entries(l.journals || {})) for (const [col, arr] of Object.entries(j.cols || {})) if (Array.isArray(arr)) arr.forEach(x => x && x.id && pl.journals.push({ journal: jk, collection: col, id: x.id,
    date: first(x, ['date', 'finished', 'start', 'set']), title: first(x, ['title', 'word', 'topic', 'show', 'theme', 'name']), rating: first(x, ['rating', 'score', 'quality', 'rate']), detail: x }));
  return pl;
}
export async function syncLearningTables() {
  if (!signedIn() || isDemo(store.state)) return;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d || !d.learning) continue;
    const pl = learningPayload(d, c), key = 'l' + JSON.stringify(pl); if (goalSeen[c.id + 'l'] === key) continue;
    await rpc('orchard_sync_learning', { p: pl }); goalSeen[c.id + 'l'] = key;
  }
}
export const learningOverview = childId => rpc('orchard_learning_overview', { p_child: childId });
export function cognitivePayload(d, child) {
  const c = d.cognitive || {}, first = (o, ks) => { for (const k of ks) if (o[k] != null && o[k] !== '') return o[k]; return null; },
    pl = { child_id: child.id, entries: [], brainDone: (c.brain && c.brain.done) || {}, brainMonths: (c.brain && c.brain.months) || {}, maths: (c.maths && c.maths.c) || {}, mathsReviews: (c.maths && c.maths.reviews) || [] };
  for (const [jk, j] of Object.entries(c.journals || {})) for (const [col, arr] of Object.entries(j.cols || {})) if (Array.isArray(arr)) arr.forEach(x => x && x.id && pl.entries.push({ journal: jk, collection: col, id: x.id,
    date: first(x, ['date', 'from']), title: first(x, ['title', 'name', 'q', 'problem', 'subject']), domain: first(x, ['domain', 'genre', 'cat']), score: first(x, ['ret', 'ct', 'diff', 'rating']), detail: x }));
  return pl;
}
export async function syncCognitiveTables() {
  if (!signedIn() || isDemo(store.state)) return;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d || !d.cognitive) continue;
    const pl = cognitivePayload(d, c), key = 'c' + JSON.stringify(pl); if (goalSeen[c.id + 'c'] === key) continue;
    await rpc('orchard_sync_cognitive', { p: pl }); goalSeen[c.id + 'c'] = key;
  }
}
export const cognitiveOverview = childId => rpc('orchard_cognitive_overview', { p_child: childId });
// ---------- lossless record tables: the tables can rebuild a child's data on their own ----------
import { shardAny, unshardAny } from './docs.js';
// Same content regardless of the order keys are stored in (the database keeps its own key order).
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v;
const sameJson = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
// Modules whose records are version-checked on the server (the same list as orchard_table_modules() in the database).
export const TABLE_MODULES = ['monthly', 'annual', 'sprints', 'habits', 'milestones', 'academic', 'learning', 'cognitive', 'routine', 'health', 'nutrition', 'social', 'character', 'finance', 'memory', 'review', 'talents', 'lifestages', 'spiritual'];
const MODULE_LABEL = { monthly: 'Goal Planner monthly goals', annual: 'Goal Planner annual goals', sprints: 'Goal Planner sprints', habits: 'Goal Planner habits', milestones: 'Goal Planner milestones', academic: 'Academic Command Center', learning: 'Knowledge & Learning OS', cognitive: 'Cognitive Growth Lab', routine: 'Routine & Discipline', health: 'Health & Wellbeing', nutrition: 'Nutrition', social: 'Social Life & Friendship', character: 'Character & Values', finance: 'Financial Literacy & Future Planning', memory: 'Memory & Legacy Vault', review: 'Parent-Child Review System', talents: 'Talents & Interests Discovery', lifestages: 'Life Stages & Family Essentials', spiritual: 'Spiritual Development' };
export const moduleLabel = m => MODULE_LABEL[m] || m;
const MV = 'orchard.modver', modKey = (c, m) => c + '/' + m;
const modVer = () => ls.get(MV) || {};
const setModVer = (k, v) => ls.set(MV, { ...modVer(), [k]: v });
cloud.moduleConflicts = [];   // parts another parent changed while this device also changed them
export async function syncDocs() {
  if (!signedIn() || isDemo(store.state)) return;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d) continue;
    for (const [mod, val] of Object.entries(d)) {
      if (!val || typeof val !== 'object') continue;
      const key = 'd' + JSON.stringify(val), k = modKey(c.id, mod); if (goalSeen[c.id + 'd' + mod] === key) continue;
      const checked = TABLE_MODULES.includes(mod), body = { child_id: c.id, module: mod, docs: shardAny(val) };
      if (checked) body.expected = modVer()[k] || 0;
      try { const r = await rpc('orchard_store_docs', { p: body }); setModVer(k, r.version); goalSeen[c.id + 'd' + mod] = key; cloud.moduleConflicts = cloud.moduleConflicts.filter(x => x.key !== k); }
      catch (e) {
        if (!/^conflict/.test(e.message)) throw e;
        // The cloud moved on. If it already holds exactly what this device holds, just take its version number; otherwise ask.
        const [server, vers] = await Promise.all([readModule(c.id, mod), rpc('orchard_module_versions')]), ver = (vers.find(x => x.child === c.id && x.module === mod) || {}).version || 0;
        if (sameJson(server, val)) { setModVer(k, ver); goalSeen[c.id + 'd' + mod] = key; }
        else if (!cloud.moduleConflicts.some(x => x.key === k)) { cloud.moduleConflicts.push({ key: k, childId: c.id, child: c.name, module: mod, version: ver }); set('error', `The other parent changed the ${moduleLabel(mod)} data for ${c.name.split(' ')[0]}. Open Cloud account to choose which version to keep.`); }
      }
    }
  }
}
// Fills the Module 1 parts of a downloaded family copy from the record tables. A part this device changed and has not yet sent is kept.
const TM_DEFAULT = { monthly: {}, annual: {}, sprints: {}, habits: {}, milestones: [], academic: {}, learning: {}, cognitive: {}, routine: {}, health: {}, nutrition: {}, social: {}, character: {}, finance: {}, memory: {}, review: {}, talents: {}, lifestages: {}, spiritual: {} };
export async function hydrateState(st, { force = false } = {}) {
  const mods = flagged(st); if (!mods.length || !signedIn()) return st;
  const [counts, vers] = await Promise.all([rpc('orchard_doc_counts'), rpc('orchard_module_versions')]);
  for (const c of st.children || []) {
    st.data[c.id] = st.data[c.id] || {};
    for (const mod of mods) {
      const k = modKey(c.id, mod), live = store.state.data && store.state.data[c.id] && store.state.data[c.id][mod];
      const pending = !force && live !== undefined && goalSeen[c.id + 'd' + mod] !== undefined && goalSeen[c.id + 'd' + mod] !== 'd' + JSON.stringify(live);
      if (pending) { st.data[c.id][mod] = live; continue; }
      if (counts.some(x => x.child === c.id && x.module === mod)) {
        st.data[c.id][mod] = await readModule(c.id, mod);
        const v = vers.find(x => x.child === c.id && x.module === mod); if (v) setModVer(k, v.version);
      } else if (st.data[c.id][mod] === undefined) st.data[c.id][mod] = JSON.parse(JSON.stringify(TM_DEFAULT[mod]));
    }
  }
  return st;
}
// Switches the family over once the record tables are proven to hold exactly what this device holds.
export async function maybeEnableTables() {
  if (!signedIn() || isDemo(store.state) || !store.state.children.length) return false;
  if (flagged(store.state).length === TABLE_MODULES.length) return true;
  await syncDocs(); if (cloud.moduleConflicts.length) return false;
  for (const c of store.state.children) for (const mod of TABLE_MODULES) {
    const local = (store.state.data[c.id] || {})[mod]; if (local === undefined) continue;
    if (!sameJson(await readModule(c.id, mod), local)) return false;
  }
  store.commit(s => { s.settings.tableModules = [...TABLE_MODULES]; });
  return true;
}
// Resolving a clash: take the cloud's version of that part, or keep this device's and overwrite.
export async function useCloudModule(x) {
  const server = await readModule(x.childId, x.module), d = store.state.data[x.childId]; if (!d) return;
  store.commit(s => { s.data[x.childId][x.module] = server; }); setModVer(x.key, x.version); goalSeen[x.childId + 'd' + x.module] = 'd' + JSON.stringify(server);
  cloud.moduleConflicts = cloud.moduleConflicts.filter(y => y.key !== x.key); set('saved');
}
export async function keepMyModule(x) {
  setModVer(x.key, x.version); delete goalSeen[x.childId + 'd' + x.module]; cloud.moduleConflicts = cloud.moduleConflicts.filter(y => y.key !== x.key); await syncDocs(); set('saved');
}
export const pruneChildren = () => !store.state.children.length || isDemo(store.state) ? null : rpc('orchard_prune_children', { p_keep: store.state.children.map(c => c.id) });
const readModule = (child, mod) => rpc('orchard_read_docs', { p_child: child, p_module: mod }).then(unshardAny);
// Compares what the tables hold with what this device holds, module by module.
export async function checkTables() {
  const res = []; await syncDocs();
  for (const c of store.state.children) {
    const d = store.state.data[c.id] || {};
    for (const [mod, val] of Object.entries(d)) { if (!val || typeof val !== 'object') continue; const back = await readModule(c.id, mod); res.push({ child: c.name, module: mod, same: sameJson(back, val) }); }
  }
  return res;
}
// Replaces this device's module data with what the tables hold (after saving a version to go back to).
export async function rebuildFromTables() {
  await snapshotNow('before rebuild from tables');
  const counts = await rpc('orchard_doc_counts'), st = JSON.parse(JSON.stringify(store.state));
  let n = 0;
  for (const c of st.children) {
    const mods = counts.filter(x => x.child === c.id).map(x => x.module); if (!mods.length) continue;
    st.data[c.id] = st.data[c.id] || {};
    for (const mod of mods) { const v = await readModule(c.id, mod); if (v) { st.data[c.id][mod] = v; n++; } }
  }
  await store.replace(st, true); return n;
}
export function routinePayload(d, child) {
  const r = d.routine || {}, rt = r.rt || {}, J = r.journals || {}, first = (o, ks) => { for (const k of ks) if (o[k] != null && o[k] !== '') return o[k]; return null; },
    pl = { child_id: child.id, tasks: [...(rt.morning || []).map(x => ({ ...x, period: 'morning' })), ...(rt.evening || []).map(x => ({ ...x, period: 'evening' }))], pilot: rt.pilot || [], checks: [], entries: [],
      stickerGrid: (J.sticker && J.sticker.grid) || {}, agreements: [] };
  for (const [date, day] of Object.entries(rt.child || {})) for (const per of ['morning', 'evening']) for (const [task, done] of Object.entries((day && day[per]) || {})) pl.checks.push({ date, period: per, task, done: !!done });
  for (const [jk, j] of Object.entries(J)) for (const [col, arr] of Object.entries(j.cols || {})) if (Array.isArray(arr)) arr.forEach(x => x && x.id && pl.entries.push({ journal: jk, collection: col, id: x.id,
    date: first(x, ['date', 'week', 'due']), title: first(x, ['task', 'chore', 'goal', 'what', 'saw', 'action', 'name', 'who']), category: first(x, ['cat', 'domain']), score: first(x, ['sev', 'mood', 'rate']), detail: x }));
  if (r.charter) pl.agreements.push({ kind: 'charter', established: r.charter.established, review: r.charter.review, version: r.charter.version, detail: r.charter });
  if (r.screen) pl.agreements.push({ kind: 'screen', date: r.screen.date, review: r.screen.review, detail: r.screen });
  return pl;
}
export async function syncRoutineTables() {
  if (!signedIn() || isDemo(store.state)) return;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d || !d.routine) continue;
    const pl = routinePayload(d, c), key = 'r' + JSON.stringify(pl); if (goalSeen[c.id + 'r'] === key) continue;
    await rpc('orchard_sync_routine', { p: pl }); goalSeen[c.id + 'r'] = key;
  }
}
export const routineOverview = childId => rpc('orchard_routine_overview', { p_child: childId });
export function healthPayload(d, child) {
  const h = d.health || {}, J = h.journals || {}, first = (o, ks) => { for (const k of ks) if (o[k] != null && o[k] !== '') return o[k]; return null; },
    typed = { vacc: ['log', 'schedule', 'travel', 'school'], allergy: ['allergens', 'reactions'], meds: ['history'], sleep: ['nights'], fitness: ['sessions'] },
    cols = (jk, col) => ((J[jk] || {}).cols || {})[col] || [],
    pl = { child_id: child.id, profile: h.profile || {}, vaccinations: ['log', 'schedule', 'travel', 'school'].flatMap(k => cols('vacc', k).map(x => ({ ...x, kind: k }))),
      allergens: cols('allergy', 'allergens'), reactions: cols('allergy', 'reactions'), medications: cols('meds', 'history'), sleep: cols('sleep', 'nights'), fitness: cols('fitness', 'sessions'), entries: [] };
  for (const [jk, j] of Object.entries(J)) for (const [col, arr] of Object.entries(j.cols || {})) if (Array.isArray(arr) && !(typed[jk] || []).includes(col)) arr.forEach(x => x && x.id && pl.entries.push({ journal: jk, collection: col, id: x.id,
    date: first(x, ['date', 'start', 'due', 'renewal']), title: first(x, ['dx', 'proc', 'event', 'name', 'role', 'service', 'q', 'action', 'skill', 'what', 'provider', 'vac', 'med']), detail: x }));
  return pl;
}
export async function syncHealthTables() {
  if (!signedIn() || isDemo(store.state)) return;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d || !d.health) continue;
    const pl = healthPayload(d, c), key = 'h' + JSON.stringify(pl); if (goalSeen[c.id + 'h'] === key) continue;
    await rpc('orchard_sync_health', { p: pl }); goalSeen[c.id + 'h'] = key;
  }
}
export const healthOverview = childId => rpc('orchard_health_overview', { p_child: childId });
export function nutritionPayload(d, child) {
  const n = d.nutrition || {}, J = n.journals || {}, cols = (jk, col) => ((J[jk] || {}).cols || {})[col] || [],
    typed = { growth: ['measurements'], food: ['log', 'allergens', 'reactions'], intolerance: ['allergens', 'reactions'], recipes: ['recipes'], supps: ['active', 'costs'] },
    first = (o, ks) => { for (const k of ks) if (o[k] != null && o[k] !== '') return o[k]; return null; },
    pl = { child_id: child.id, profile: n.profile || {}, growth: cols('growth', 'measurements'), foods: cols('food', 'log'),
      allergens: [...cols('food', 'allergens').map(x => ({ ...x, source: 'introduction' })), ...cols('intolerance', 'allergens').map(x => ({ ...x, source: 'intolerance' }))],
      reactions: [...cols('food', 'reactions').map(x => ({ ...x, source: 'introduction' })), ...cols('intolerance', 'reactions').map(x => ({ ...x, source: 'intolerance' }))],
      recipes: cols('recipes', 'recipes'), supplements: cols('supps', 'active'), supplementCosts: cols('supps', 'costs'), entries: [] };
  for (const [jk, j] of Object.entries(J)) {
    for (const [col, arr] of Object.entries(j.cols || {})) if (Array.isArray(arr) && !(typed[jk] || []).includes(col)) arr.forEach(x => x && x.id && pl.entries.push({ journal: jk, collection: col, id: x.id, date: first(x, ['date', 'last', 'review']), title: first(x, ['food', 'item', 'name', 'dish', 'what', 'concern', 'setting']), detail: x }));
    for (const [k, v] of Object.entries(j)) if (k !== 'cols' && v && typeof v === 'object' && !Array.isArray(v)) for (const [key, val] of Object.entries(v)) pl.entries.push({ journal: jk, collection: k, id: key, date: key, title: null, detail: val });
  }
  return pl;
}
export async function syncNutritionTables() {
  if (!signedIn() || isDemo(store.state)) return;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d || !d.nutrition) continue;
    const pl = nutritionPayload(d, c), key = 'n' + JSON.stringify(pl); if (goalSeen[c.id + 'n'] === key) continue;
    await rpc('orchard_sync_nutrition', { p: pl }); goalSeen[c.id + 'n'] = key;
  }
}
export const nutritionOverview = childId => rpc('orchard_nutrition_overview', { p_child: childId });
export function socialPayload(d, child) {
  const n = d.social || {}, J = n.journals || {}, cols = (jk, col) => ((J[jk] || {}).cols || {})[col] || [],
    typed = { circle: ['people'], group: ['projects'], skills: ['skills'], peer: ['entries'] },
    first = (o, ks) => { for (const k of ks) if (o[k] != null && o[k] !== '') return o[k]; return null; },
    pl = { child_id: child.id, people: cols('circle', 'people'), projects: cols('group', 'projects'), skills: cols('skills', 'skills'), scenarios: cols('peer', 'entries'), entries: [] };
  for (const [jk, j] of Object.entries(J)) {
    for (const [col, arr] of Object.entries(j.cols || {})) if (Array.isArray(arr) && !(typed[jk] || []).includes(col)) arr.forEach(x => x && x.id && pl.entries.push({ journal: jk, collection: col, id: x.id, date: first(x, ['date', 'month', 'when']), title: first(x, ['role', 'decision', 'who', 'skill', 'situation']), detail: x }));
    for (const [k, v] of Object.entries(j)) if (k !== 'cols' && v && typeof v === 'object' && !Array.isArray(v)) for (const [key, val] of Object.entries(v)) pl.entries.push({ journal: jk, collection: k, id: key, date: val && val.date || key, title: null, detail: val });
  }
  return pl;
}
export async function syncSocialTables() {
  if (!signedIn() || isDemo(store.state)) return;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d || !d.social) continue;
    const pl = socialPayload(d, c), key = 's' + JSON.stringify(pl); if (goalSeen[c.id + 's'] === key) continue;
    await rpc('orchard_sync_social', { p: pl }); goalSeen[c.id + 's'] = key;
  }
}
export const socialOverview = childId => rpc('orchard_social_overview', { p_child: childId });
export function characterPayload(d, child) {
  const n = d.character || {}, J = n.journals || {}, cols = (jk, col) => ((J[jk] || {}).cols || {})[col] || [],
    typed = { kindness: ['acts'], service: ['log'], gratitude: ['daily'], integrity: ['entries'], virtue: ['sunday'] },
    first = (o, ks) => { for (const k of ks) if (o[k] != null && o[k] !== '') return o[k]; return null; },
    pl = { child_id: child.id, kindness: cols('kindness', 'acts'), service: cols('service', 'log'), gratitude: cols('gratitude', 'daily'), integrity: cols('integrity', 'entries'), virtueReviews: cols('virtue', 'sunday'), entries: [] };
  for (const [jk, j] of Object.entries(J)) {
    for (const [col, arr] of Object.entries(j.cols || {})) if (Array.isArray(arr) && !(typed[jk] || []).includes(col)) arr.forEach(x => x && x.id && pl.entries.push({ journal: jk, collection: col, id: x.id, date: first(x, ['date', 'week', 'begin', 'written']), title: first(x, ['virtue', 'to', 'source', 'moment', 'community', 'tradition', 'believe', 'month']), detail: x }));
    for (const [k, v] of Object.entries(j)) {
      if (k === 'cols' || v == null) continue;
      if (typeof v !== 'object') pl.entries.push({ journal: jk, collection: k, id: k, date: null, title: null, detail: v });
      else if (Array.isArray(v)) { if (v.every(x => x && typeof x === 'object' && x.id)) v.forEach(x => pl.entries.push({ journal: jk, collection: k, id: x.id, date: first(x, ['date', 'written', 'year']), title: first(x, ['name', 'year']), detail: x })); else pl.entries.push({ journal: jk, collection: k, id: k, date: null, title: null, detail: v }); }
      else for (const [key, val] of Object.entries(v)) pl.entries.push({ journal: jk, collection: k, id: key, date: val && val.date || key, title: null, detail: val });
    }
  }
  return pl;
}
export async function syncCharacterTables() {
  if (!signedIn() || isDemo(store.state)) return;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d || !d.character) continue;
    const pl = characterPayload(d, c), key = 'ch' + JSON.stringify(pl); if (goalSeen[c.id + 'ch'] === key) continue;
    await rpc('orchard_sync_character', { p: pl }); goalSeen[c.id + 'ch'] = key;
  }
}
export const characterOverview = childId => rpc('orchard_character_overview', { p_child: childId });
export function financePayload(d, child) {
  const n = d.finance || {}, J = n.journals || {}, cols = (jk, col) => ((J[jk] || {}).cols || {})[col] || [],
    typed = { allowance: ['weeks'], savings: ['goals'], hustle: ['log'], fund: ['contributions', 'valuations'], wants: ['audit'] },
    first = (o, ks) => { for (const k of ks) if (o[k] != null && o[k] !== '') return o[k]; return null; },
    pl = { child_id: child.id, allowance: cols('allowance', 'weeks'), goals: cols('savings', 'goals'), hustle: cols('hustle', 'log'),
      fund: [...cols('fund', 'contributions').map(x => ({ ...x, kind: 'contribution' })), ...cols('fund', 'valuations').map(x => ({ ...x, kind: 'valuation' }))], audit: cols('wants', 'audit'), entries: [] };
  for (const [jk, j] of Object.entries(J)) {
    for (const [col, arr] of Object.entries(j.cols || {})) if (Array.isArray(arr) && !(typed[jk] || []).includes(col)) arr.forEach(x => x && x.id && pl.entries.push({ journal: jk, collection: col, id: x.id, date: first(x, ['date', 'start']), title: first(x, ['chore', 'product', 'idea', 'name', 'what']), detail: x }));
    for (const [k, v] of Object.entries(j)) {
      if (k === 'cols' || v == null) continue;
      if (typeof v !== 'object') pl.entries.push({ journal: jk, collection: k, id: k, date: null, title: null, detail: v });
      else if (Array.isArray(v)) { if (v.every(x => x && typeof x === 'object' && x.id)) v.forEach(x => pl.entries.push({ journal: jk, collection: k, id: x.id, date: first(x, ['date']), title: first(x, ['name']), detail: x })); else pl.entries.push({ journal: jk, collection: k, id: k, date: null, title: null, detail: v }); }
      else for (const [key, val] of Object.entries(v)) pl.entries.push({ journal: jk, collection: k, id: key, date: val && val.date || key, title: null, detail: val });
    }
  }
  return pl;
}
export async function syncFinanceTables() {
  if (!signedIn() || isDemo(store.state)) return;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d || !d.finance) continue;
    const pl = financePayload(d, c), key = 'fi' + JSON.stringify(pl); if (goalSeen[c.id + 'fi'] === key) continue;
    await rpc('orchard_sync_finance', { p: pl }); goalSeen[c.id + 'fi'] = key;
  }
}
export const financeOverview = childId => rpc('orchard_finance_overview', { p_child: childId });
export function memoryPayload(d, child) {
  const n = d.memory || {}, J = n.journals || {}, cols = (jk, col) => ((J[jk] || {}).cols || {})[col] || [],
    typed = { bucket: ['items'], stories: ['stories', 'traditions'], capsule: ['items'], voice: ['answers'], milestones: ['letters'] },
    first = (o, ks) => { for (const k of ks) if (o[k] != null && o[k] !== '') return o[k]; return null; },
    pl = { child_id: child.id, bucket: cols('bucket', 'items'), stories: [...cols('stories', 'stories').map(x => ({ ...x, kind: 'story' })), ...cols('stories', 'traditions').map(x => ({ ...x, kind: 'tradition' }))],
      capsule: cols('capsule', 'items'), voice: cols('voice', 'answers'), letters: cols('milestones', 'letters'), entries: [] };
  for (const [jk, j] of Object.entries(J)) {
    for (const [col, arr] of Object.entries(j.cols || {})) if (Array.isArray(arr) && !(typed[jk] || []).includes(col)) arr.forEach(x => x && x.id && pl.entries.push({ journal: jk, collection: col, id: x.id, date: first(x, ['date']), title: first(x, ['age', 'surprise', 'title']), detail: x }));
    for (const [k, v] of Object.entries(j)) {
      if (k === 'cols' || v == null) continue;
      if (typeof v !== 'object') pl.entries.push({ journal: jk, collection: k, id: k, date: null, title: null, detail: v });
      else if (Array.isArray(v)) { if (v.every(x => x && typeof x === 'object' && x.id)) v.forEach(x => pl.entries.push({ journal: jk, collection: k, id: x.id, date: first(x, ['date']), title: first(x, ['name']), detail: x })); else pl.entries.push({ journal: jk, collection: k, id: k, date: null, title: null, detail: v }); }
      else for (const [key, val] of Object.entries(v)) pl.entries.push({ journal: jk, collection: k, id: key, date: val && val.date || key, title: null, detail: val });
    }
  }
  return pl;
}
export async function syncMemoryTables() {
  if (!signedIn() || isDemo(store.state)) return;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d || !d.memory) continue;
    const pl = memoryPayload(d, c), key = 'me' + JSON.stringify(pl); if (goalSeen[c.id + 'me'] === key) continue;
    await rpc('orchard_sync_memory', { p: pl }); goalSeen[c.id + 'me'] = key;
  }
}
export const memoryOverview = childId => rpc('orchard_memory_overview', { p_child: childId });
export function reviewPayload(d, child) {
  const n = d.review || {}, J = n.journals || {}, cols = (jk, col) => ((J[jk] || {}).cols || {})[col] || [],
    typed = { weekly: ['weeks'], monthly: ['months'], quarterly: ['quarters'], annual: ['years'] },
    first = (o, ks) => { for (const k of ks) if (o[k] != null && o[k] !== '') return o[k]; return null; },
    pl = { child_id: child.id, reviews: [...cols('weekly', 'weeks').map(x => ({ ...x, period: 'weekly' })), ...cols('monthly', 'months').map(x => ({ ...x, period: 'monthly' })), ...cols('quarterly', 'quarters').map(x => ({ ...x, period: 'quarterly' })), ...cols('annual', 'years').map(x => ({ ...x, period: 'annual' }))], entries: [] };
  for (const [jk, j] of Object.entries(J)) {
    for (const [col, arr] of Object.entries(j.cols || {})) if (Array.isArray(arr) && !(typed[jk] || []).includes(col)) arr.forEach(x => x && x.id && pl.entries.push({ journal: jk, collection: col, id: x.id, date: first(x, ['date']), title: first(x, ['name', 'theme']), detail: x }));
    for (const [k, v] of Object.entries(j)) {
      if (k === 'cols' || v == null) continue;
      if (typeof v !== 'object') pl.entries.push({ journal: jk, collection: k, id: k, date: null, title: null, detail: v });
      else if (Array.isArray(v)) { if (v.every(x => x && typeof x === 'object' && x.id)) v.forEach(x => pl.entries.push({ journal: jk, collection: k, id: x.id, date: first(x, ['date']), title: first(x, ['name']), detail: x })); else pl.entries.push({ journal: jk, collection: k, id: k, date: null, title: null, detail: v }); }
      else for (const [key, val] of Object.entries(v)) pl.entries.push({ journal: jk, collection: k, id: key, date: val && val.date || key, title: null, detail: val });
    }
  }
  return pl;
}
export async function syncReviewTables() {
  if (!signedIn() || isDemo(store.state)) return;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d || !d.review) continue;
    const pl = reviewPayload(d, c), key = 'rv' + JSON.stringify(pl); if (goalSeen[c.id + 'rv'] === key) continue;
    await rpc('orchard_sync_review', { p: pl }); goalSeen[c.id + 'rv'] = key;
  }
}
export const reviewOverview = childId => rpc('orchard_review_overview', { p_child: childId });
export function talentsPayload(d, child) {
  const n = d.talents || {}, J = n.journals || {}, cols = (jk, col) => ((J[jk] || {}).cols || {})[col] || [],
    typed = { activities: ['log'], auditions: ['log'], performances: ['log'], coaches: ['profiles', 'ratings'], wall: ['log'] },
    first = (o, ks) => { for (const k of ks) if (o[k] != null && o[k] !== '') return o[k]; return null; },
    pl = { child_id: child.id, activities: cols('activities', 'log'), auditions: cols('auditions', 'log'), performances: cols('performances', 'log'),
      mentors: [...cols('coaches', 'profiles').map(x => ({ ...x, kind: 'profile' })), ...cols('coaches', 'ratings').map(x => ({ ...x, kind: 'rating' }))], wall: cols('wall', 'log'), entries: [] };
  for (const [jk, j] of Object.entries(J)) {
    for (const [col, arr] of Object.entries(j.cols || {})) if (Array.isArray(arr) && !(typed[jk] || []).includes(col)) arr.forEach(x => x && x.id && pl.entries.push({ journal: jk, collection: col, id: x.id, date: first(x, ['date']), title: first(x, ['name', 'event', 'audition']), detail: x }));
    for (const [k, v] of Object.entries(j)) {
      if (k === 'cols' || v == null) continue;
      if (typeof v !== 'object') pl.entries.push({ journal: jk, collection: k, id: k, date: null, title: null, detail: v });
      else if (Array.isArray(v)) { if (v.every(x => x && typeof x === 'object' && x.id)) v.forEach(x => pl.entries.push({ journal: jk, collection: k, id: x.id, date: first(x, ['date', 'start']), title: first(x, ['name']), detail: x })); else pl.entries.push({ journal: jk, collection: k, id: k, date: null, title: null, detail: v }); }
      else for (const [key, val] of Object.entries(v)) pl.entries.push({ journal: jk, collection: k, id: key, date: val && val.date || key, title: null, detail: val });
    }
  }
  return pl;
}
export async function syncTalentsTables() {
  if (!signedIn() || isDemo(store.state)) return;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d || !d.talents) continue;
    const pl = talentsPayload(d, c), key = 'ta' + JSON.stringify(pl); if (goalSeen[c.id + 'ta'] === key) continue;
    await rpc('orchard_sync_talents', { p: pl }); goalSeen[c.id + 'ta'] = key;
  }
}
export const talentsOverview = childId => rpc('orchard_talents_overview', { p_child: childId });
export function lifestagesPayload(d, child) {
  const n = d.lifestages || {}, J = n.journals || {}, cols = (jk, col) => ((J[jk] || {}).cols || {})[col] || [],
    typed = { early: ['milestones'], digital: ['incidents'], pathways: ['careers'], travel: ['trips'], idvault: ['docs'] },
    first = (o, ks) => { for (const k of ks) if (o[k] != null && o[k] !== '') return o[k]; return null; },
    pl = { child_id: child.id, basics: n.basics || {}, milestones: cols('early', 'milestones'), incidents: cols('digital', 'incidents'), careers: cols('pathways', 'careers'), trips: cols('travel', 'trips'), ids: cols('idvault', 'docs'), entries: [] };
  for (const [jk, j] of Object.entries(J)) {
    for (const [col, arr] of Object.entries(j.cols || {})) if (Array.isArray(arr) && !(typed[jk] || []).includes(col)) arr.forEach(x => x && x.id && pl.entries.push({ journal: jk, collection: col, id: x.id, date: first(x, ['date', 'due', 'checked']), title: first(x, ['topic', 'device', 'platform', 'item', 'subject', 'check', 'doc', 'vaccine']), detail: x }));
    for (const [k, v] of Object.entries(j)) {
      if (k === 'cols' || v == null) continue;
      if (typeof v !== 'object') pl.entries.push({ journal: jk, collection: k, id: k, date: null, title: null, detail: v });
      else if (Array.isArray(v)) { if (v.every(x => x && typeof x === 'object' && x.id)) v.forEach(x => pl.entries.push({ journal: jk, collection: k, id: x.id, date: first(x, ['date']), title: first(x, ['name']), detail: x })); else pl.entries.push({ journal: jk, collection: k, id: k, date: null, title: null, detail: v }); }
      else for (const [key, val] of Object.entries(v)) pl.entries.push({ journal: jk, collection: k, id: key, date: val && val.date || key, title: null, detail: val });
    }
  }
  return pl;
}
export async function syncLifestagesTables() {
  if (!signedIn() || isDemo(store.state)) return;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d || !d.lifestages) continue;
    const pl = lifestagesPayload(d, c), key = 'ls' + JSON.stringify(pl); if (goalSeen[c.id + 'ls'] === key) continue;
    await rpc('orchard_sync_lifestages', { p: pl }); goalSeen[c.id + 'ls'] = key;
  }
}
export const lifestagesOverview = childId => rpc('orchard_lifestages_overview', { p_child: childId });
export function spiritualPayload(d, child) {
  const n = d.spiritual || {}, J = n.journals || {}, cols = (jk, col) => ((J[jk] || {}).cols || {})[col] || [],
    typed = { questions: ['questions'], practice: ['log'], community: ['gatherings'], rites: ['rites', 'festivals'], family: ['giving'], bible: ['memory', 'plans', 'log'] },
    first = (o, ks) => { for (const k of ks) if (o[k] != null && o[k] !== '') return o[k]; return null; },
    pl = { child_id: child.id, questions: cols('questions', 'questions'), practice: cols('practice', 'log'), gatherings: cols('community', 'gatherings'),
      rites: [...cols('rites', 'rites').map(x => ({ ...x, kind: 'rite' })), ...cols('rites', 'festivals').map(x => ({ ...x, kind: 'festival' }))], giving: cols('family', 'giving'), bible: [...cols('bible', 'memory').map(x => ({ ...x, kind: 'verse' })), ...cols('bible', 'plans').map(x => ({ ...x, kind: 'plan' })), ...cols('bible', 'log').map(x => ({ ...x, kind: 'read' }))], entries: [] };
  for (const [jk, j] of Object.entries(J)) {
    for (const [col, arr] of Object.entries(j.cols || {})) if (Array.isArray(arr) && !(typed[jk] || []).includes(col)) arr.forEach(x => x && x.id && pl.entries.push({ journal: jk, collection: col, id: x.id, date: first(x, ['date', 'since', 'start']), title: first(x, ['name', 'question', 'source', 'what', 'item', 'belief', 'thing', 'topic']), detail: x }));
    for (const [k, v] of Object.entries(j)) {
      if (k === 'cols' || v == null) continue;
      if (typeof v !== 'object') pl.entries.push({ journal: jk, collection: k, id: k, date: null, title: null, detail: v });
      else if (Array.isArray(v)) { if (v.every(x => x && typeof x === 'object' && x.id)) v.forEach(x => pl.entries.push({ journal: jk, collection: k, id: x.id, date: first(x, ['date', 'start']), title: first(x, ['name']), detail: x })); else pl.entries.push({ journal: jk, collection: k, id: k, date: null, title: null, detail: v }); }
      else for (const [key, val] of Object.entries(v)) pl.entries.push({ journal: jk, collection: k, id: key, date: val && val.date || key, title: null, detail: val });
    }
  }
  return pl;
}
export async function syncSpiritualTables() {
  if (!signedIn() || isDemo(store.state)) return;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d || !d.spiritual) continue;
    const pl = spiritualPayload(d, c), key = 'sp' + JSON.stringify(pl); if (goalSeen[c.id + 'sp'] === key) continue;
    await rpc('orchard_sync_spiritual', { p: pl }); goalSeen[c.id + 'sp'] = key;
  }
}
export const spiritualOverview = childId => rpc('orchard_spiritual_overview', { p_child: childId });
export const goalOverview = childId => rpc('orchard_goal_overview', { p_child: childId });

// ---------- version history ----------
export const listSnapshots = () => rpc('orchard_list_snapshots');
export const snapshotNow = reason => rpc('orchard_snapshot_now', { p_reason: reason });
export async function restoreSnapshot(id) {
  await snapshotNow('before restore');
  const r = await api(`/rest/v1/orchard_snapshots?id=eq.${id}&select=state`), j = await r.json();
  if (!r.ok || !j[0]) throw new Error('That version could not be loaded');
  const snap = await unpack(j[0].state);
  const rest = await rpc('orchard_restore_docs', { p_snapshot: id }).catch(() => null);   // the record tables go back to the same version
  await hydrateState(snap, { force: true });                                                // and this device takes those records
  // A version saved before a module moved to the tables still holds that module whole: this device's copy wins over what the tables hold now.
  const covered = (rest && rest.modules) || [];
  if (signedIn()) { const vers = await rpc('orchard_module_versions').catch(() => []); for (const v of vers) if (!covered.includes(v.module) && TABLE_MODULES.includes(v.module)) { setModVer(modKey(v.child, v.module), v.version); delete goalSeen[v.child + 'd' + v.module]; } }
  await store.replace(snap);
  await syncNow();
}

// ---------- share links for teachers and doctors ----------
export const createShare = (title, html, days) => rpc('orchard_create_share', { p_title: title, p_html: html, p_days: days });
export const listShares = () => rpc('orchard_list_shares');
export const revokeShare = t => rpc('orchard_revoke_share', { p_token: t });
export const shareUrl = t => `${location.origin}${location.pathname.replace(/\/app\/.*$/, '/app/')}share.html?t=${t}`;

// ---------- erase cloud data ----------
// Removes this family's cloud copy (data, versions, share links, photos). The data on this device is kept.
export async function eraseCloud(deleteAccount) {
  const L = await rpc('orchard_list_family'), others = L.members.filter(m => !m.me && m.role === 'parent').length, fid = meta().fid;
  if (others && !deleteAccount) throw new Error('Another parent shares this family. Remove them first, or delete only your account.');
  if (!others && fid) {
    for (let page = 0; page < 20; page++) {                       // photos first, while access still exists
      const r = await api('/storage/v1/object/list/orchard-files', { method: 'POST', body: { prefix: fid, limit: 100 } }), objs = r.ok ? await r.json() : [];
      if (!objs.length) break;
      await api('/storage/v1/object/orchard-files', { method: 'DELETE', body: { prefixes: objs.map(o => `${fid}/${o.name}`) } });
    }
  }
  await rpc('orchard_erase_cloud', { p_delete_account: !!deleteAccount });
  signOut();
}

// ---------- photos ----------
const path = id => `${meta().fid}/${id}`;
fileHooks.up = async (id, blob) => { if (!signedIn() || isDemo(store.state)) return; try { await family(); const r = await api(`/storage/v1/object/orchard-files/${path(id)}`, { method: 'POST', blob, headers: { 'Content-Type': blob.type || 'application/octet-stream', 'x-upsert': 'true' } }); if (!r.ok) throw 0; } catch { /* uploadMissing retries on the next sync */ } };
fileHooks.down = async id => { if (!signedIn() || !meta().fid) return null; const r = await api(`/storage/v1/object/authenticated/orchard-files/${path(id)}`); return r.ok ? r.blob() : null; };
fileHooks.del = async id => { if (!signedIn() || !meta().fid) return; try { await api(`/storage/v1/object/orchard-files/${path(id)}`, { method: 'DELETE' }); } catch { /* ignore */ } };
export async function uploadMissing(fid) {
  if (isDemo(store.state)) return 0;
  const r = await api(`/storage/v1/object/list/orchard-files`, { method: 'POST', body: { prefix: fid, limit: 1000 } }), have = new Set((r.ok ? await r.json() : []).map(o => o.name)); let n = 0;
  for (const id of await allBlobIds()) if (!have.has(id)) { const b = await getBlob(id); if (b) { await fileHooks.up(id, b); n++; } }
  return n;
}
if (signedIn()) { set('idle'); setTimeout(async () => { await checkRemote(); syncNow(); }, 1500); }
