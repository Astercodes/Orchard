// Reports & printing: annual report, teacher / doctor summaries and the printable health card. All built from the records already kept.
import { h, icon, pageHead, field, toast, childAvatar, modal, selectEl } from '../lib/dom.js';
import { signedIn, createShare, listShares, revokeShare, shareUrl } from '../lib/cloud.js';
import { cloudModal } from '../lib/cloud-ui.js';
import { today, iso, parse, fmt, fmtLong, ageOn, diffDays, addDays, mondayOf } from '../lib/dates.js';
import { colOf, hea } from './health/model.js';
import { acad, subjectStats, alertOf, LEVELS, band, trendOf, patterns, hwStats, r1 } from './academic/model.js';
import { goals, academic, learning, cognitive, routine, health } from './dash/dash1.js';
import { nutrition, social, character, finance, memory, review, talents, spiritual } from './dash/dash2.js';

const SECS = [['academic', 'Academic', academic], ['learning', 'Knowledge & Learning', learning], ['cognitive', 'Cognitive Growth', cognitive], ['routine', 'Routine & Discipline', routine], ['health', 'Health', health], ['nutrition', 'Nutrition & Growth', nutrition], ['social', 'Social Life', social], ['character', 'Character & Values', character], ['finance', 'Financial Literacy', finance], ['memory', 'Memory Vault', memory], ['review', 'Reviews', review], ['talents', 'Talents & Interests', talents], ['spiritual', 'Spiritual Development', spiritual]];
const VIEWS = [['annual', 'Annual report', 'file'], ['share', 'Share with teacher or doctor', 'share'], ['card', 'Health card', 'idcard']];
const dt = s => s ? fmt(parse(s), { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const li = t => h('li', null, t);

export const paper = (title, sub, child, kids) => h('div', { class: 'paper print-area' },
  h('div', { class: 'paper-head' }, h('img', { src: '/assets/mark.svg', alt: '', class: 'paper-logo' }), h('div', { class: 'grow' }, h('div', { class: 'paper-brand' }, 'ORCHARDS'), h('div', { class: 'paper-title' }, title), h('div', { class: 'paper-sub' }, sub)), childAvatar(child, 'xl')),
  h('div', { class: 'paper-child' }, h('b', null, child.name), ageOn(child.dob) != null ? ` · age ${ageOn(child.dob)}` : '', child.dob ? ` · born ${dt(child.dob)}` : '', child.parent ? ` · parent or carer: ${child.parent}` : ''),
  kids,
  h('div', { class: 'paper-foot' }, `Prepared ${fmtLong(today())} from the family's own records in ORCHARDS. Confidential.`));
export const psec = (title, ...kids) => h('section', { class: 'paper-sec' }, h('h3', null, title), ...kids);
export const ptable = (head, rows) => h('table', { class: 'paper-table' }, h('thead', null, h('tr', null, head.map(x => h('th', null, x)))), h('tbody', null, rows.map(r => h('tr', null, r.map(c => h('td', null, c))))));

export function render(ctx) {
  const [view = 'annual'] = ctx.parts, st = ctx.store.state.settings, V = VIEWS.find(v => v[0] === view) || VIEWS[0];
  const body = view === 'share' ? share(ctx, st) : view === 'card' ? card(ctx) : annual(ctx, st);
  return h('div', null,
    pageHead({ eyebrow: 'Reports & printing', title: 'Reports for ' + ctx.child.name.split(' ')[0], sub: 'Turn the records into something you can print, save as a PDF, or hand to a teacher or doctor. Choose Print, then pick "Save as PDF" in the print window to keep a copy.' }),
    h('div', { class: 'row wrap noprint', style: { marginBottom: '18px' } }, VIEWS.map(v => h('a', { class: 'pill-btn' + (v[0] === V[0] ? ' on' : ''), href: '#/reports/' + v[0] }, icon(v[2], 15), v[1]))),
    body);
}
const printBtn = (label = 'Print or save as PDF', file = 'report') => h('div', { class: 'row', style: { gap: '8px' } }, h('button', { class: 'btn', onclick: () => downloadDoc(file) }, icon('download', 16), 'Download'), h('button', { class: 'btn', onclick: () => shareDialog(file) }, icon('share', 16), 'Share link'), h('button', { class: 'btn gold', onclick: () => window.print() }, icon('printer', 16), label));

// A private link a teacher or doctor can open without an account. It shows a frozen copy of the report and expires.
async function shareDialog(file) {
  if (!signedIn()) { toast('Sign in to a cloud account to create share links', 'info'); cloudModal(); return; }
  const f = { days: 7 }, out = h('div', { class: 'stack-sm' });
  const drawList = async () => { let L = []; try { L = await listShares(); } catch { /* none */ } out.replaceChildren(...(L.length ? [h('div', { class: 'strong small' }, 'Active links')] : []), ...L.map(x => h('div', { class: 'enrich-row' }, h('div', { class: 'grow' }, h('div', { class: 'small' }, x.title), h('div', { class: 'tiny muted' }, `Expires ${new Date(x.expires_at).toLocaleDateString()} · opened ${x.views} time${x.views === 1 ? '' : 's'}`)), h('button', { class: 'btn sm', onclick: async () => { try { await navigator.clipboard.writeText(shareUrl(x.token)); toast('Link copied'); } catch { prompt('Copy this link', shareUrl(x.token)); } } }, 'Copy'), h('button', { class: 'btn ghost sm', onclick: async () => { await revokeShare(x.token).catch(() => {}); drawList(); } }, 'Cancel')))); };
  drawList();
  modal({ title: 'Share this report', body: h('div', { class: 'stack' }, h('p', null, 'Creates a private web link to a frozen copy of the report as it is now. Anyone with the link can read it, so send it only to the person it is for. You can cancel it at any time.'), field('Link works for', selectEl([{ value: 3, label: '3 days' }, { value: 7, label: '7 days' }, { value: 14, label: '14 days' }, { value: 30, label: '30 days' }], 7, v => f.days = +v)), out),
    actions: [{ label: 'Close' }, { label: 'Create link', kind: 'primary', onClick: () => { (async () => { try { const html = await buildHtml(); if (!html) throw new Error('Open a report first'); const t = await createShare(document.title.replace(/ ·.*/, '') || file, html, f.days); try { await navigator.clipboard.writeText(shareUrl(t)); toast('Link created and copied'); } catch { prompt('Copy this link', shareUrl(t)); } drawList(); } catch (e) { toast(e.message, 'info'); } })(); return false; } }] });
}
const dataUrl = async u => { const b = await (await fetch(u)).blob(); return new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); };
// A self-contained web page of the report: it opens anywhere, offline, and prints cleanly.
export async function buildHtml() {
  const src = document.querySelector('.print-area'); if (!src) return null;
  const el = src.cloneNode(true); el.querySelectorAll('.noprint').forEach(n => n.remove());
  for (const img of el.querySelectorAll('img')) { try { img.src = await dataUrl(img.getAttribute('src')); } catch { /* keep */ } }
  for (const n of el.querySelectorAll('[style*="background-image"]')) { const m = n.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/); if (m) { try { n.style.backgroundImage = `url(${await dataUrl(m[1])})`; } catch { /* keep */ } } }
  let css = ''; try { css = await (await fetch('/app/css/portal.css')).text(); } catch { /* no styles */ }
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${document.title}</title><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet"><style>${css}\nbody{background:#fff;padding:24px;max-width:980px;margin:auto}.print-area{position:static!important}.paper{border:0!important}</style></head><body>${el.outerHTML}</body></html>`;
  return html;
}
async function downloadDoc(file) {
  const html = await buildHtml(); if (!html) return;
  const a = h('a', { href: URL.createObjectURL(new Blob([html], { type: 'text/html' })), download: `${file}-${iso(today())}.html` }); document.body.append(a); a.click(); a.remove(); toast('Report downloaded');
}

// ---- Annual report
function annual(ctx, st) {
  const { child, data, store } = ctx, again = () => { store.save(); ctx.rerender(); };
  const years = [...new Set([today().getFullYear(), ...Object.keys(data.annual || {}).map(Number)])].filter(Boolean).sort((a, b) => b - a);
  const yr = st.rptYear && years.includes(st.rptYear) ? st.rptYear : years[0];
  const off = st.rptOff = st.rptOff || {}, on = k => !off[k];
  const an = (data.annual || {})[yr], secs = [];
  if (on('goals')) secs.push(psec('Goals and vision', an && an.vision && (an.vision.word || an.vision.become) ? h('div', null, an.vision.word ? h('p', null, h('b', null, `Word of ${yr}: `), an.vision.word) : null, an.vision.become ? h('p', null, h('b', null, 'Who I am becoming: '), an.vision.become) : null, an.vision.important ? h('p', null, h('b', null, 'What matters most: '), an.vision.important) : null) : h('p', { class: 'muted' }, `No annual vision recorded for ${yr}.`), section(goals, data, child)));
  SECS.forEach(([k, name, fn]) => { if (on(k)) secs.push(psec(name, section(fn, data, child))); });
  const controls = h('section', { class: 'card noprint' }, h('div', { class: 'card-head' }, h('div', { class: 'grow' }, h('h3', null, 'Build the report'), h('div', { class: 'sub' }, 'Choose the year and which sections to include.')), printBtn('Print or save as PDF', `${child.name.split(' ')[0].toLowerCase()}-annual-report-${yr}`)),
    h('div', { style: { padding: '16px 20px' }, class: 'stack' },
      h('div', { class: 'row wrap' }, years.map(y => h('button', { class: 'pill-btn' + (y === yr ? ' on' : ''), onclick: () => { st.rptYear = y; again(); } }, y))),
      h('div', { class: 'row wrap' }, [['goals', 'Goals and vision'], ...SECS.map(s => [s[0], s[1]])].map(([k, n]) => h('label', { class: 'chk-pill' }, h('input', { type: 'checkbox', checked: on(k), onchange: e => { off[k] = !e.target.checked; again(); } }), n)))));
  return h('div', { class: 'stack-lg' }, controls, paper(`Annual report ${yr}`, 'A year in the life of one child, drawn from every record kept on the platform.', child, secs));
}
function section(fn, data, child) {
  let s; try { s = fn(data, child); } catch (e) { return h('p', { class: 'muted' }, 'Not enough records yet.'); }
  const ins = (s.insights || []).filter(Boolean);
  return h('div', { class: 'stack' }, h('div', { class: 'grid g4' }, s.tiles), ins.length ? h('div', { class: 'stack-sm' }, ins) : null);
}

// ---- Share summaries
function share(ctx, st) {
  const { child, data, store } = ctx, again = () => { store.save(); ctx.rerender(); };
  const aud = st.rptAud || 'teacher', note = st.rptNote = st.rptNote || {};
  const doc = aud === 'doctor' ? doctorDoc(child, data, note.doctor) : teacherDoc(child, data, note.teacher);
  const text = () => doc.text.join('\n');
  return h('div', { class: 'stack-lg' },
    h('section', { class: 'card noprint' }, h('div', { class: 'card-head' }, h('div', { class: 'grow' }, h('h3', null, 'Who is this for?'), h('div', { class: 'sub' }, 'A short, factual summary with only what that person needs. Nothing private is added.')), printBtn('Print or save as PDF', `${child.name.split(' ')[0].toLowerCase()}-${aud}-summary`)),
      h('div', { style: { padding: '16px 20px' }, class: 'stack' },
        h('div', { class: 'row wrap' }, [['teacher', 'Teacher or school', 'bookOpen'], ['doctor', 'Doctor or clinic', 'stethoscope']].map(([k, n, ic]) => h('button', { class: 'pill-btn' + (k === aud ? ' on' : ''), onclick: () => { st.rptAud = k; again(); } }, icon(ic, 15), n))),
        field('A note from you (optional, appears on the summary)', h('textarea', { class: 'textarea', rows: 3, placeholder: aud === 'doctor' ? 'e.g. Reason for the visit, symptoms, questions' : 'e.g. What we would like to talk about, changes at home', value: note[aud] || '', oninput: e => { note[aud] = e.target.value; store.save(); } })),
        h('div', { class: 'row wrap' }, h('button', { class: 'btn', onclick: () => { st.rptNote = note; again(); } }, icon('rotate', 15), 'Update summary'), h('button', { class: 'btn', onclick: async () => { try { await navigator.clipboard.writeText(text()); toast('Copied as plain text'); } catch { toast('Could not copy', 'info'); } } }, icon('copy', 15), 'Copy as text for email')))),
    doc.node);
}
function teacherDoc(child, data, note) {
  const a = acad(data), t = [`Progress summary for ${child.name}`, `Prepared ${fmtLong(today())}`, ''], rows = [];
  a.subjects.forEach(sub => { const s = subjectStats(a, sub.id); if (s.overall == null) return; const tr = trendOf(a, sub.id), al = alertOf(sub, s), b = band(s.overall); rows.push({ sub, s, tr, al, b }); });
  const wkKeys = Array.from({ length: 5 }, (_, i) => iso(addDays(mondayOf(today()), -7 * i))), hw = hwStats(a, wkKeys), pats = patterns(a);
  const arrow = d => d == null ? 'n/a' : d > 1.5 ? `up ${r1(d)}` : d < -1.5 ? `down ${r1(-d)}` : 'steady';
  rows.forEach(r => t.push(`${r.sub.name}: ${r1(r.s.overall)}% (${r.b.name}), ${arrow(r.tr.delta)}, ${LEVELS[r.al.level].label}${r.sub.teacher ? ' · ' + r.sub.teacher : ''}`));
  if (hw.set) t.push('', `Homework, last 5 weeks: ${hw.done} of ${hw.set} set pieces completed (${Math.round(100 * hw.done / hw.set)}%)`);
  pats.slice(0, 6).forEach(p => t.push(`${p.kind}: ${p.title}`));
  if (note) t.push('', 'Note from parent: ' + note);
  const strong = pats.filter(p => p.tone === 'green'), watch = pats.filter(p => p.tone !== 'green');
  const node = paper('Progress summary for school', 'Current grades, direction of travel and where support would help most.', child, [
    psec('Where things stand', rows.length ? ptable(['Subject', 'Teacher', 'Average', 'Level', 'Direction', 'Status'], rows.map(r => [r.sub.name, r.sub.teacher || '·', `${r1(r.s.overall)}%`, r.b.name, arrow(r.tr.delta), LEVELS[r.al.level].label])) : h('p', { class: 'muted' }, 'No grades recorded yet.')),
    hw.set ? psec('Homework', h('p', null, `${hw.done} of ${hw.set} pieces completed over the last five weeks (${Math.round(100 * hw.done / hw.set)}%).`)) : null,
    strong.length ? psec('Strengths', h('ul', null, strong.map(p => li(`${p.title}`)))) : null,
    watch.length ? psec('Worth a conversation', h('ul', null, watch.map(p => li(`${p.title}`)))) : null,
    note ? psec('A note from the parent', h('p', null, note)) : null]);
  return { node, text: t };
}
function doctorDoc(child, data, note) {
  const p = hea(data).profile, al = colOf(data, 'allergy', 'allergens'), meds = colOf(data, 'meds', 'history').filter(m => m.status === 'Active' || m.status === 'PRN (as needed)'), dx = colOf(data, 'master', 'diagnoses').filter(x => x.status !== 'Resolved'),
    vs = colOf(data, 'vacc', 'schedule'), given = vs.filter(v => v.status === 'Given').length, due = vs.filter(v => v.status === 'Overdue' || v.status === 'Due now'),
    rx = colOf(data, 'allergy', 'reactions').slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 4), pr = colOf(data, 'contacts', 'providers'), gp = pr.find(x => x.role === 'GP'), em = colOf(data, 'contacts', 'emergency');
  const t = [`Health summary for ${child.name}`, `Prepared ${fmtLong(today())}`, `Born ${dt(child.dob)}, age ${ageOn(child.dob)}${p.sex ? ', ' + p.sex : ''}${p.blood ? ', blood group ' + p.blood + (p.rh ? ' ' + p.rh : '') : ''}${p.nhs ? ', NHS ' + p.nhs : ''}`, ''];
  t.push('Allergies: ' + (al.length ? al.map(a => `${a.allergen} (${a.sev || 'severity not recorded'})`).join('; ') : 'none recorded'));
  t.push('Current medication: ' + (meds.length ? meds.map(m => `${m.name} ${m.dose || ''} ${m.freq || ''}`.trim()).join('; ') : 'none'));
  t.push('Conditions: ' + (dx.length ? dx.map(x => `${x.dx} (${x.status})`).join('; ') : 'none recorded'));
  t.push(`Vaccinations: ${given} of ${vs.length} on schedule given${due.length ? '; due or overdue: ' + due.map(v => v.vac).join(', ') : ''}`);
  if (gp) t.push(`GP: ${gp.name}${gp.org ? ', ' + gp.org : ''}${gp.phone ? ', ' + gp.phone : ''}`);
  if (note) t.push('', 'Note from parent: ' + note);
  const node = paper('Health summary for the clinician', 'Allergies, medication, conditions and vaccinations on one page.', child, [
    h('div', { class: 'paper-kv' }, [['Sex', p.sex || '·'], ['Blood group', p.blood ? p.blood + (p.rh ? ' ' + p.rh : '') : '·'], ['NHS number', p.nhs || '·'], ['GP', gp ? `${gp.name}${gp.phone ? ' · ' + gp.phone : ''}` : '·']].map(([k, v]) => h('div', null, h('small', null, k), h('b', null, v)))),
    psec('Allergies', al.length ? ptable(['Allergen', 'Type', 'Worst reaction', 'Adrenaline'], al.map(a => [a.allergen, a.type || '', a.sev || '', a.epi || ''])) : h('p', null, 'None recorded.')),
    psec('Current medication', meds.length ? ptable(['Medicine', 'Dose', 'How often', 'For'], meds.map(m => [m.name, m.dose || '', m.freq || '', m.cond || ''])) : h('p', null, 'None.')),
    psec('Conditions and diagnoses', dx.length ? h('ul', null, dx.map(x => li(`${x.dx} · ${x.status}${x.date ? ' · since ' + dt(x.date) : ''}`))) : h('p', null, 'None recorded.')),
    rx.length ? psec('Recent allergic reactions', ptable(['Date', 'Trigger', 'Severity'], rx.map(r => [dt(r.date), r.trigger || '', r.sev || '']))) : null,
    psec('Vaccinations', h('p', null, `${given} of ${vs.length} scheduled vaccines recorded as given.${due.length ? ' Due or overdue: ' + due.map(v => v.vac).join(', ') + '.' : ' Nothing overdue.'}`)),
    em.length ? psec('Emergency contacts', ptable(['Name', 'Relationship', 'Phone'], em.map(c => [c.name, c.rel || '', c.phone || '']))) : null,
    note ? psec('A note from the parent', h('p', null, note)) : null]);
  return { node, text: t };
}

// ---- Printable health card: wallet size front and back, plus the full page
function card({ child, data }) {
  const p = hea(data).profile, al = colOf(data, 'allergy', 'allergens'), meds = colOf(data, 'meds', 'history').filter(m => m.status === 'Active' || m.status === 'PRN (as needed)'), dx = colOf(data, 'master', 'diagnoses').filter(x => x.status !== 'Resolved'),
    pr = colOf(data, 'contacts', 'providers'), gp = pr.find(x => x.role === 'GP'), em = colOf(data, 'contacts', 'emergency').slice(0, 3);
  const alText = al.length ? al.map(a => a.allergen).join(', ') : 'No known allergies';
  const front = h('div', { class: 'wcard front' }, h('div', { class: 'wc-top' }, h('img', { src: '/assets/mark.svg', alt: '' }), h('span', null, 'EMERGENCY HEALTH CARD')),
    h('div', { class: 'wc-main' }, childAvatar(child, 'lg'), h('div', null, h('div', { class: 'wc-name' }, child.name), h('div', { class: 'wc-line' }, `Born ${dt(child.dob)} · age ${ageOn(child.dob)}`), h('div', { class: 'wc-line' }, `Blood group: ${p.blood ? p.blood + (p.rh ? ' ' + p.rh : '') : 'not recorded'}`), p.nhs ? h('div', { class: 'wc-line' }, `NHS ${p.nhs}`) : null)),
    h('div', { class: 'wc-alert' + (al.length ? '' : ' ok') }, h('b', null, al.length ? 'ALLERGIES: ' : ''), alText));
  const back = h('div', { class: 'wcard back' }, h('div', { class: 'wc-top' }, h('span', null, 'IN AN EMERGENCY CALL')),
    h('div', { class: 'wc-list' }, em.length ? em.map(c => h('div', null, h('b', null, c.name), ` (${c.rel || ''}) `, c.phone || '')) : h('div', null, 'Add emergency contacts in the Health Vault')), gp ? h('div', { class: 'wc-line' }, `GP: ${gp.name}${gp.phone ? ' ' + gp.phone : ''}`) : null,
    h('div', { class: 'wc-line' }, h('b', null, 'Medicines: '), meds.length ? meds.map(m => `${m.name} ${m.dose || ''}`.trim()).join(', ') : 'none'),
    h('div', { class: 'wc-line' }, h('b', null, 'Conditions: '), dx.length ? dx.map(x => x.dx).join(', ') : 'none recorded'), p.epi && p.epi !== 'No' ? h('div', { class: 'wc-line' }, h('b', null, 'Carries adrenaline: '), p.epi) : null);
  const full = doctorDoc(child, data, '').node; full.classList.remove('print-area');
  return h('div', { class: 'stack-lg' },
    h('section', { class: 'card noprint' }, h('div', { class: 'card-head' }, h('div', { class: 'grow' }, h('h3', null, 'Printable health card'), h('div', { class: 'sub' }, 'Cut out the wallet card (it prints at credit-card size), fold it, and keep one in the school bag. The full page below is for the fridge or a new clinician.')), printBtn('Print the card and page', `${child.name.split(' ')[0].toLowerCase()}-health-card`))),
    h('div', { class: 'print-area card-sheet' }, h('div', { class: 'wallet-row' }, front, back), h('div', { class: 'wallet-cut' }, 'Cut along the border and fold'), full));
}
