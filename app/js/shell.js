import { h, svg, childAvatar, $, $$, icon, modal, toast, drawer, field, selectEl, uid, initials } from './lib/dom.js';
import { store, storage, hooks } from './lib/store.js';
import { ageOn, today, iso } from './lib/dates.js';
import { mergeDuplicates, migrateBucket } from './lib/migrate.js';
import { MODULES, findFeature, MOVED } from './modules/registry.js';
import { progress as startProgress } from './modules/start.js';
import { buildIndex, search as searchRecords } from './lib/search.js';
import { photoDataUrl, exportFiles, importFiles } from './lib/files.js';
import { reminders } from './modules/goal-planning/reminders.js';
import { cloudChip, cloudModal, inviteFromLink } from './lib/cloud-ui.js';
import { seedSample, refreshStaleSample, SAMPLE_V } from './data/sample.js';

let ctxState = { feature: null, mod: null, parts: [] };
const mount = () => document.getElementById('app');
const nav = path => { location.hash = '#/' + path.replace(/^#?\/?/, ''); };
export const go = nav;

function parseHash() { return (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean); }

hooks.onExternal = () => render({ keepScroll: true });   // another tab saved: show its changes
export async function render({ keepScroll = false } = {}) {
  applyTheme(store.state.settings.theme || 'light');
  const app = mount(); app.classList.remove('boot');
  refreshStaleSample(); mergeDuplicates(store); migrateBucket(store); inviteFromLink(render);
  if (!store.hasChildren()) { app.replaceChildren(onboarding()); return; }
  const parts = parseHash(), role = store.state.settings.role;
  let [mid, fid, ...rest] = parts;
  let main, crumbs = [h('b', null, 'Dashboard')];
  const child = store.child();
  const M = MODULES.find(x => x.id === mid && x.live);
  if (mid === 'family') { store.state.settings.dashView = 'all'; store.save(); nav(''); return; }
  const PAGES = { documents: ['./modules/documents.js', 'Documents'], photos: ['./modules/photos.js', 'Photos'], reports: ['./modules/reports.js', 'Reports & printing'], family: ['./modules/family.js', 'Whole family'], start: ['./modules/start.js', 'Getting started'] };
  if (PAGES[mid]) {
    const mod = await import(PAGES[mid][0]);
    main = mod.render({ child, data: store.data(), role, parts: [fid, ...rest].filter(Boolean), go: nav, rerender: () => render({ keepScroll: true }), store });
    crumbs = [h('span', { class: 'hide-m' }, 'ORCHARDS'), icon('chevR', 14), h('b', null, PAGES[mid][1])];
  } else if (M && fid && MOVED[mid + '/' + fid]) {
    nav(MOVED[mid + '/' + fid]); return;
  } else if (M && fid) {
    const f = findFeature(mid, fid);
    if (!f || !f.feature) { nav(mid); return; }
    if (role === 'child' && !f.feature.childOk) { nav(M.features.find(x => x.childOk) ? `${mid}/${M.features.find(x => x.childOk).id}` : 'goal-planning/habits'); return; }
    const mod = await f.feature.loader();
    const ctx = { child, data: store.data(), role, parts: rest, go: nav, rerender: () => render({ keepScroll: true }), store };
    main = mod.render(ctx);
    crumbs = [h('span', { class: 'hide-m' }, M.name), icon('chevR', 14), h('b', null, f.feature.name)];
  } else if (M) {
    const mod = await M.hub();
    main = mod.render({ child, data: store.data(), role, go: nav, rerender: () => render({ keepScroll: true }) });
    crumbs = [h('span', { class: 'hide-m' }, 'ORCHARDS'), icon('chevR', 14), h('b', null, M.name)];
  } else {
    const multi = store.state.children.length > 1 && role !== 'child';
    const all = multi && store.state.settings.dashView === 'all';
    const mod = await import(all ? './modules/family.js' : './modules/overview.js');
    main = mod.render({ child, role, data: store.data(), go: nav, store, rerender: () => render({ keepScroll: true }) });
    if (multi) {
      const setV = v => { store.state.settings.dashView = v; store.save(); render(); };
      main.prepend(h('div', { class: 'dash-toggle', role: 'tablist', 'aria-label': 'Dashboard view' },
        h('button', { class: all ? '' : 'on', role: 'tab', 'aria-selected': String(!all), onclick: () => setV('one') }, icon('user', 15), child.name.split(' ')[0]),
        h('button', { class: all ? 'on' : '', role: 'tab', 'aria-selected': String(all), onclick: () => setV('all') }, icon('users', 15), 'All children insights')));
    }
    const pr = startProgress(store, child);
    if (role !== 'child' && pr.done < Math.ceil(pr.steps.length * .6)) main.prepend(h('a', { class: 'callout gold', href: '#/start', style: { marginBottom: '16px', textDecoration: 'none', color: 'inherit' } }, icon('flag', 18), h('div', null, h('b', null, `Set up ${child.name.split(' ')[0]}: ${pr.done} of ${pr.steps.length} steps done`), h('div', { class: 'small' }, `A short list chosen for age ${pr.stage.ages}. Tap to see what to do first.`))));
  }
  const f = ctxState.focus; // preserve focus
  const sy = keepScroll ? window.scrollY : 0;
  let shell = $('.shell');
  if (!shell) { shell = buildShell(); app.replaceChildren(shell); }
  updateShell(shell, parts, crumbs);
  const content = $('.content', shell);
  main.classList.add('view-enter');
  content.replaceChildren(main);
  if (keepScroll) window.scrollTo(0, sy); else window.scrollTo(0, 0);
  shell.classList.remove('nav-open');
  document.title = (crumbs.at(-1).textContent || 'Portal') + ' · ORCHARDS';
}

function buildShell() {
  return h('div', { class: 'shell' },
    h('aside', { class: 'sidebar', id: 'sidebar' }),
    h('div', { class: 'scrim', onclick: () => $('.shell').classList.remove('nav-open') }),
    h('div', { class: 'main-col' }, h('header', { class: 'topbar', id: 'topbar' }), h('main', { class: 'content', id: 'content' })));
}
const logoMark = (s = 30) => svg('svg', { viewBox: '0 0 40 40', width: s, height: s }, svg('path', { fill: '#f5236c', d: 'M20 15C19 6 25 2 35 3c-1 9-7 13-15 12Z' }), svg('path', { fill: '#f5781e', d: 'M20 15C11 9 3 16 3 25c0 8 6 13 13 13 2 0 3-1 4-1s2 1 4 1c7 0 13-5 13-13 0-9-8-16-17-10Z' }), svg('path', { fill: '#ffffff', d: 'M14 20a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z' }));

function updateShell(shell, parts, crumbs) {
  const child = store.child(), role = store.state.settings.role, [mid, fid] = parts;
  const sb = $('#sidebar', shell);
  const stg = store.state.settings; if (mid && stg.navMod !== mid) { stg.openModule = mid; stg.navMod = mid; } else if (!mid) stg.navMod = null;
  const age = ageOn(child.dob);
  sb.replaceChildren(
    h('a', { class: 'brand', href: '/', title: 'ORCHARDS home page' }, h('div', { class: 'brand-mark' }, logoMark()), h('div', null, h('div', { class: 'brand-name' }, 'ORCHARDS'))),
    h('button', { class: 'child-switch', onclick: childModal }, childAvatar(child), h('div', { class: 'grow' }, h('div', { class: 'cs-name' }, child.name), h('div', { class: 'cs-meta' }, age != null ? `Age ${age}` : 'Child', store.state.children.length > 1 ? ` · ${store.state.children.length} children` : '')), icon('chevD', 16)),
    h('nav', { class: 'nav' },
      h('div', { class: 'nav-label' }, 'Platform'),
      h('a', { href: '#/', class: !mid ? 'active' : '' }, icon('home', 17), 'Dashboard'),
      role === 'child' ? null : h('a', { href: '#/start', class: mid === 'start' ? 'active' : '' }, icon('flag', 17), 'Getting started', (() => { const pr = startProgress(store, child); return pr.done < pr.steps.length ? h('span', { class: 'tag' }, `${pr.done}/${pr.steps.length}`) : null; })()),
      role === 'child' ? null : h('a', { href: '#/documents', class: mid === 'documents' ? 'active' : '' }, icon('folder', 17), 'Documents'),
      h('a', { href: '#/photos', class: mid === 'photos' ? 'active' : '' }, icon('camera', 17), 'Photos'),
      role === 'child' ? null : h('a', { href: '#/reports/annual', class: mid === 'reports' ? 'active' : '' }, icon('printer', 17), 'Reports & printing'),
      h('div', { class: 'nav-label' }, 'Modules'),
      MODULES.map(m => {
        if (!m.live) return h('div', { class: 'nav-item locked' }, h('span', { class: 'num ico' }, icon(MOD_ICON[m.id] || 'grid', 16)), h('span', { style: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, m.name), h('span', { class: 'tag' }, 'Soon'));
        const isOpen = store.state.settings.openModule === m.id;
        const feats = role === 'child' ? m.features.filter(f => f.childOk) : m.features;
        const block = h('div', { class: 'mod-block' + (isOpen ? ' open' : '') });
        const head = h('a', { role: 'button', tabindex: 0, class: 'mod-head' + (isOpen ? ' open' : '') + (mid === m.id && !fid ? ' active' : ''), onclick: () => {
          const was = block.classList.contains('open'), nav = block.closest('.nav');
          nav.querySelectorAll('.mod-block.open').forEach(b => { b.classList.remove('open'); b.firstChild.classList.remove('open'); });
          if (!was) { block.classList.add('open'); head.classList.add('open'); }
          store.state.settings.openModule = was ? null : m.id; store.save();
        }, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); head.click(); } } }, h('span', { class: 'num ico' }, icon(MOD_ICON[m.id] || 'grid', 16)), m.name, icon('chevR', 14, 'chev'));
        block.append(head, h('div', { class: 'sub-wrap' }, h('div', { class: 'sub' },
          h('a', { href: '#/' + m.id, class: mid === m.id && !fid ? 'active' : '' }, icon('grid', 16), 'Module overview'),
          feats.map(f => h('a', { href: `#/${m.id}/${f.id}`, class: mid === m.id && fid === f.id ? 'active' : '' }, icon(f.icon, 16), f.name)))));
        return block;
      })),
    h('div', { class: 'side-foot' }, h('button', { class: 'btn ghost sm', style: { color: '#9FB0CA', padding: '0 8px' }, onclick: settingsModal }, icon('download', 15), 'Data & settings'), h('div', { style: { marginTop: '10px' } }, 'A Clanor Group company. ', h('br'), 'Confidential internal build.', h('br'), `Build ${SAMPLE_V} · ${store.state.children.length} ${store.state.children.length === 1 ? 'child' : 'children'}`)));

  const rem = reminders(child.id);
  const an = store.data().annual[today().getFullYear()];
  const word = an && an.vision && an.vision.word;
  const tb = $('#topbar', shell);
  tb.replaceChildren(...[
    h('button', { class: 'icon-btn menu-btn', onclick: () => shell.classList.add('nav-open'), 'aria-label': 'Menu' }, icon('menu', 18)),
    h('div', { class: 'crumbs' }, crumbs),
    h('div', { class: 'top-spacer' }),
    cloudChip(render),
    h('button', { class: 'kbd-btn', onclick: palette }, icon('search', 16), h('span', null, 'Search pages and records…'), h('span', { class: 'kbd' }, '⌘K')),
    h('div', { class: 'role-seg', title: 'Switch between parent and child view' },
      h('button', { class: role === 'parent' ? 'on' : '', onclick: () => setRole('parent') }, icon('user', 14), 'Parent'),
      h('button', { class: role === 'child' ? 'on' : '', onclick: () => setRole('child') }, icon('sparkles', 14), child.name.split(' ')[0])),
    themeBtn(),
    bell(rem)].filter(Boolean));
}
const MOD_ICON = { lifestages: 'compass', 'goal-planning': 'target', academic: 'book', learning: 'bulb', cognitive: 'brain', routine: 'clock', health: 'stethoscope', nutrition: 'leaf', social: 'users', character: 'heart', finance: 'coins', memory: 'mail', review: 'rotate', talents: 'medal', spiritual: 'moon' };
const SUN = 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4';
function applyTheme(t) { document.documentElement.setAttribute('data-theme', t); }
function themeBtn() {
  const dark = (store.state.settings.theme || 'light') === 'dark';
  const ic = dark ? (() => { const s = icon('moon', 18); s.replaceChildren(); s.innerHTML = `<path d="${SUN}"/>`; return s; })() : icon('moon', 18);
  return h('button', { class: 'icon-btn theme-btn', title: dark ? 'Switch to light mode' : 'Switch to dark mode', 'aria-label': 'Toggle dark mode', onclick: () => { const n = dark ? 'light' : 'dark'; store.state.settings.theme = n; store.save(); applyTheme(n); render({ keepScroll: true }); } }, ic);
}
function setRole(r) { store.commit(s => { s.settings.role = r; }); const target = '#/goal-planning/habits'; if (r === 'child' && location.hash !== target) nav('goal-planning/habits'); else render(); }

function bell(rem) {
  const wrap = h('div', { style: { position: 'relative' } });
  const btn = h('button', { class: 'icon-btn', 'aria-label': 'Reminders', onclick: e => { e.stopPropagation(); pop(); } }, icon('bell', 18), rem.length ? h('span', { class: 'dot' }, rem.length) : null);
  function pop() {
    const ex = $('.popover', wrap); if (ex) { ex.remove(); return; }
    const p = h('div', { class: 'popover' },
      h('div', { style: { padding: '14px 16px', borderBottom: '1px solid var(--line-2)', fontWeight: 650 } }, 'Reminders', h('span', { class: 'muted small', style: { fontWeight: 500, marginLeft: '8px' } }, rem.length ? `${rem.length} to action` : 'All clear')),
      rem.length ? rem.map(r => h('a', { class: 'pop-item', href: r.href, onclick: () => p.remove() }, h('div', { class: 'area-ico sm', style: { background: `var(--${r.tone})` } }, icon(r.icon, 14)), h('div', null, h('div', { class: 'strong small' }, r.title), h('div', { class: 'muted tiny' }, r.text))))
        : h('div', { class: 'empty', style: { padding: '28px' } }, h('p', null, 'Nothing needs you right now.')));
    wrap.append(p);
    const off = e => { if (!p.contains(e.target)) { p.remove(); document.removeEventListener('click', off); } };
    setTimeout(() => document.addEventListener('click', off), 0);
  }
  wrap.append(btn); return wrap;
}

function palette() {
  const items = [{ t: 'Dashboard', s: 'Platform', href: '#/', ic: 'home' }];
  MODULES.filter(m => m.live).forEach(m => { items.push({ t: m.name, s: 'Module ' + m.n, href: '#/' + m.id, ic: 'layers' }); m.features.forEach(f => items.push({ t: f.name, s: m.name, href: `#/${m.id}/${f.id}`, ic: f.icon })); });
  items.push({ t: 'Getting started: suggested first steps', s: 'Platform', href: '#/start', ic: 'flag' }, { t: 'Whole family dashboard', s: 'Platform', href: '#/family', ic: 'users' }, { t: 'Documents & photos', s: 'Platform', href: '#/documents', ic: 'folder' }, { t: 'Photos: every picture, grouped', s: 'Platform', href: '#/photos', ic: 'camera' }, { t: 'Annual report (print or PDF)', s: 'Reports & printing', href: '#/reports/annual', ic: 'printer' }, { t: 'Summary for a teacher or doctor', s: 'Reports & printing', href: '#/reports/share', ic: 'share' }, { t: 'Printable health card', s: 'Reports & printing', href: '#/reports/card', ic: 'idcard' });
  items.push(
    { t: 'Annual vision', s: 'Annual Goal Planner', href: '#/goal-planning/annual/vision', ic: 'target' },
    { t: "Child's wishes", s: 'Annual Goal Planner', href: '#/goal-planning/annual/wishes', ic: 'message' },
    { t: 'Annual heat map', s: 'Monthly Goal Sheet', href: '#/goal-planning/monthly/heatmap', ic: 'grid' },
    { t: 'Habit library', s: 'Habit Tracker', href: '#/goal-planning/habits/setup', ic: 'bookOpen' },
    { t: 'New milestone', s: 'Milestone Countdown', href: '#/goal-planning/milestone/new', ic: 'flag' });
  let sel = 0, shown = items, shownAll = items, recs = [], idx = null;
  const pick = i => { if (i.cid && i.cid !== store.state.activeChildId) store.setActive(i.cid); location.hash = i.href; };
  buildIndex(store).then(x => { idx = x; draw(true); }).catch(() => { idx = []; });
  const list = h('div', { class: 'res' });
  const input = h('input', { placeholder: 'Jump to a page, or search what you have written…', oninput: () => draw(), onkeydown: e => {
    if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, shownAll.length - 1); draw(true); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); draw(true); e.preventDefault(); }
    else if (e.key === 'Enter' && shownAll[sel]) { pick(shownAll[sel]); ov.remove(); }
    else if (e.key === 'Escape') ov.remove();
  } });
  function draw(keep) {
    const q = input.value.trim().toLowerCase();
    if (!keep) { shown = items.filter(i => (i.t + ' ' + i.s).toLowerCase().includes(q)); sel = 0; }
    recs = q.length > 1 && idx ? searchRecords(idx, q, 20).map(r => ({ t: r.title.slice(0, 90), s: `${r.child} · ${r.where}${r.sub ? ' · ' + r.sub : ''}`, snip: r.snip, href: r.href, ic: r.icon || 'edit', cid: r.cid })) : [];
    const all = [...shown, ...recs], row = (i, n) => h('a', { href: i.href, class: n === sel ? 'sel' : '', onclick: () => { if (i.cid) pick(i); ov.remove(); } }, h('div', { class: 'area-ico sm', style: { background: 'var(--navy-800)' } }, icon(i.ic, 14)), h('div', null, h('div', { class: 'strong small' }, i.t), h('div', { class: 'tiny muted' }, i.s), i.snip ? h('div', { class: 'tiny', style: { color: 'var(--ink-2)', marginTop: '2px' } }, i.snip) : null));
    const head = t => h('div', { class: 'tiny muted', style: { padding: '8px 14px 2px', letterSpacing: '.06em', textTransform: 'uppercase', fontWeight: 700 } }, t);
    shownAll = all;
    list.replaceChildren(...[shown.length ? head('Pages') : null, ...shown.map((i, n) => row(i, n)), q.length > 1 ? head(idx ? (recs.length ? 'What you wrote' : 'No matching records') : 'Searching records…') : null, ...recs.map((i, n) => row(i, shown.length + n))].filter(Boolean));
    const cur = list.querySelector('.sel'); cur && cur.scrollIntoView({ block: 'nearest' });
  }
  const ov = h('div', { class: 'overlay top', onmousedown: e => { if (e.target === ov) ov.remove(); } }, h('div', { class: 'palette' }, input, list));
  document.body.append(ov); draw(); input.focus();
}
addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!$('.palette')) palette(); } });

function childModal() {
  const s = store.state;
  const close = modal({ title: 'Children', wide: false, body: h('div', { class: 'stack' },
    s.children.map(c => h('button', { class: 'btn', style: { justifyContent: 'flex-start', height: '56px', width: '100%' }, onclick: () => { store.setActive(c.id); close(); render(); } },
      childAvatar(c), h('div', { style: { textAlign: 'left' } }, h('div', null, c.name), h('div', { class: 'muted tiny' }, ageOn(c.dob) != null ? `Age ${ageOn(c.dob)}` : '')), c.id === s.activeChildId ? h('span', { class: 'badge green', style: { marginLeft: 'auto' } }, 'Active') : null,
      h('span', { class: 'icon-btn sm', role: 'button', title: 'Edit name and photo', style: { marginLeft: c.id === s.activeChildId ? '0' : 'auto' }, onclick: e => { e.stopPropagation(); close(); editChildModal(c); } }, icon('camera', 15)))),
    h('button', { class: 'btn gold', onclick: () => { close(); addChildModal(); } }, icon('plus', 16), 'Add a child')) });
}
const photoPicker = (state, after) => {
  const prev = h('div', { class: 'photo-prev' });
  const paint = () => { prev.replaceChildren(childAvatar({ name: state.name || '?', photo: state.photo }, 'xl')); };
  const inp = h('input', { type: 'file', accept: 'image/*', style: { display: 'none' }, onchange: async e => { const fl = e.target.files[0]; if (!fl) return; try { state.photo = await photoDataUrl(fl); paint(); after && after(); } catch { toast('Could not read that image', 'info'); } } });
  paint();
  return h('div', { class: 'row', style: { gap: '14px' } }, prev, h('div', { class: 'stack-sm' }, h('div', { class: 'row', style: { gap: '8px' } }, h('button', { type: 'button', class: 'btn sm', onclick: () => inp.click() }, icon('camera', 14), state.photo ? 'Change photo' : 'Add a photo'), state.photo ? h('button', { type: 'button', class: 'btn ghost sm', onclick: () => { state.photo = ''; paint(); } }, 'Remove') : null), h('div', { class: 'tiny muted' }, 'Any picture; it is cropped to a square and kept on this device.'), inp));
};
function editChildModal(c) {
  const f = { name: c.name, dob: c.dob || '', parent: c.parent || '', photo: c.photo || '' };
  modal({ title: 'Edit ' + c.name.split(' ')[0], body: h('div', { class: 'stack' }, photoPicker(f),
    field("Child's full name", h('input', { class: 'input', value: f.name, oninput: e => f.name = e.target.value })),
    field('Date of birth', h('input', { class: 'input', type: 'date', value: f.dob, max: iso(today()), oninput: e => f.dob = e.target.value })),
    field('Parent / carer name', h('input', { class: 'input', value: f.parent, oninput: e => f.parent = e.target.value }), null, true)),
    actions: [{ label: 'Cancel' }, { label: 'Save', kind: 'gold', onClick: () => { if (!f.name.trim()) { toast('Enter a name', 'info'); return false; } store.commit(s => { const k = s.children.find(x => x.id === c.id); Object.assign(k, { name: f.name.trim(), dob: f.dob, parent: f.parent }); if (f.photo) k.photo = f.photo; else delete k.photo; }); render(); } }] });
}
function addChildModal(first) {
  const f = { name: '', dob: '', parent: '', photo: '' };
  modal({ title: 'Add a child', body: h('div', { class: 'stack' },
    photoPicker(f),
    field("Child's full name", h('input', { class: 'input', placeholder: 'e.g. Mara Okafor', oninput: e => f.name = e.target.value })),
    field('Date of birth', h('input', { class: 'input', type: 'date', max: iso(today()), oninput: e => f.dob = e.target.value })),
    field('Parent / carer name', h('input', { class: 'input', oninput: e => f.parent = e.target.value }), null, true)),
    actions: [{ label: 'Cancel' }, { label: 'Add child', kind: 'gold', onClick: () => { if (!f.name.trim()) { toast('Enter a name', 'info'); return false; } store.addChild(f); go('start'); render(); } }] });
}
addEventListener('orchard:storage', () => { if (storage.failing) toast('This browser is full, so your latest changes are NOT saved. Export a backup now (Data & settings) and sign in to the cloud account, or free space by deleting old photos.', 'info'); else toast('Saving works again.'); });
function settingsModal() {
  modal({ title: 'Data & settings', body: h('div', { class: 'stack' },
    h('p', { class: 'muted' }, 'Everything is saved in this browser. Sign in to a cloud account to keep a safe copy and use ORCHARDS on any device, or export a backup (photos and documents included) any time.'),
    h('div', null, h('button', { class: 'btn primary', onclick: () => cloudModal(render) }, icon('user', 16), 'Cloud account')),
    (() => { const txt = h('b', null, 'checking…'), bar = h('div', { style: { width: '0%', height: '100%', background: 'var(--grad)' } }), note = h('p', { class: 'small', style: { color: '#E5484D' } });
      storage.estimate().then(e => { const used = (e ? e.usage : storage.used()) , quota = e && e.quota ? e.quota : 5e6, pc = Math.round(100 * used / quota); txt.textContent = `${(used / 1048576).toFixed(1)} MB of ${quota >= 1073741824 ? (quota / 1073741824).toFixed(0) + ' GB' : (quota / 1048576).toFixed(0) + ' MB'} available`; bar.style.width = Math.max(1, Math.min(100, pc)) + '%'; if (pc > 80) { bar.style.background = '#E5484D'; note.textContent = 'Nearly full. Export a backup and use the cloud account so nothing is lost.'; } });
      return h('div', { class: 'stack-sm' }, h('div', { class: 'row between small' }, h('span', null, 'Space used in this browser (data and photos)'), txt), h('div', { style: { background: '#F1F2F5', borderRadius: '8px', height: '8px', overflow: 'hidden' } }, bar), note); })(),
    h('div', { class: 'row wrap' },
      h('button', { class: 'btn', onclick: async () => { let files = {}; try { files = await exportFiles(); } catch { /* no files stored */ } const o = JSON.parse(store.exportJSON()); if (Object.keys(files).length) o._files = files; const b = new Blob([JSON.stringify(o)], { type: 'application/json' }); const a = h('a', { href: URL.createObjectURL(b), download: `orchard-backup-${iso(today())}.json` }); a.click(); toast(Object.keys(files).length ? `Backup saved with ${Object.keys(files).length} attached file${Object.keys(files).length === 1 ? '' : 's'}` : 'Backup saved'); } }, icon('download', 16), 'Export backup'),
      h('button', { class: 'btn', onclick: () => { const i = h('input', { type: 'file', accept: '.json', onchange: async e => { try { const o = JSON.parse(await e.target.files[0].text()), n = o._files ? await importFiles(o._files) : 0; delete o._files; store.importJSON(JSON.stringify(o)); toast(n ? `Backup restored with ${n} attached file${n === 1 ? '' : 's'}` : 'Backup restored'); render(); } catch (x) { toast('Could not read that file', 'info'); } } }); i.click(); } }, icon('upload', 16), 'Import backup'),
      h('button', { class: 'btn', onclick: () => { store.reset(); seedSample(); toast('Sample family loaded'); go(''); render(); } }, icon('sparkles', 16), 'Reload sample family')),
    h('div', { class: 'divider' }),
    h('button', { class: 'btn danger', onclick: () => { if (confirm('Erase all data in this browser?')) { store.reset(); render(); } } }, icon('trash', 16), 'Erase all data')),
    actions: [{ label: 'Done' }] });
}

function onboarding() {
  const f = { name: '', dob: '', parent: '' };
  return h('div', { class: 'onb', style: { minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '24px', background: 'radial-gradient(900px 500px at 80% -10%,rgba(245,120,30,.28),transparent 60%),radial-gradient(700px 500px at 0% 110%,rgba(245,35,144,.2),transparent 60%),var(--navy-900)' } },
    h('div', { class: 'card pad-lg onb-card', style: { maxWidth: '480px', width: '100%', boxShadow: 'var(--shadow-3)' } },
      h('a', { class: 'row', href: '/', style: { marginBottom: '18px', textDecoration: 'none' } }, h('div', { class: 'brand-mark' }, logoMark()), h('div', { class: 'brand-name', style: { color: 'var(--navy-900)' } }, 'ORCHARDS')),
      h('h1', { class: 'page-title', style: { fontSize: '28px' } }, 'Welcome. Let\'s plant the first tree.'),
      h('p', { class: 'muted', style: { margin: '8px 0 20px' } }, 'Raising a whole child, with intention. Start with one child. You can add more later.'),
      h('button', { class: 'btn ghost sm', style: { marginBottom: '14px' }, onclick: () => cloudModal(() => location.reload()) }, icon('user', 14), 'I already have an account'),
      h('div', { class: 'stack' },
        photoPicker(f),
        field("Child's full name", h('input', { class: 'input', placeholder: 'e.g. Mara Okafor', oninput: e => f.name = e.target.value })),
        field('Date of birth', h('input', { class: 'input', type: 'date', max: iso(today()), oninput: e => f.dob = e.target.value })),
        field('Parent / carer name', h('input', { class: 'input', oninput: e => f.parent = e.target.value }), null, true),
        h('button', { class: 'btn gold lg', onclick: () => { if (!f.name.trim()) { toast('Enter a name', 'info'); return; } store.addChild(f); go('start'); render(); } }, 'Start planning', icon('arrowR', 16)),
        h('button', { class: 'btn ghost', onclick: () => { seedSample(); go('goal-planning'); render(); } }, icon('sparkles', 16), 'Explore with a sample family'))));
}

addEventListener('hashchange', () => render());
