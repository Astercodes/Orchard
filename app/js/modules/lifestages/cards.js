// Child Info Card (for a sitter, school or club) and Caregiver Handover Sheet. Built from the Health Vault plus a few details only the parent knows.
import { h, icon, pageHead, field, callout, toast } from '../../lib/dom.js';
import { today, fmt, parse, ageOn, fmtLong } from '../../lib/dates.js';
import { life } from './model.js';
import { colOf as hcol, hea } from '../health/model.js';
import { paper, psec, ptable } from '../reports.js';

const dt = x => x ? fmt(parse(x), { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const health = (data) => { const p = hea(data).profile; return { p, al: hcol(data, 'allergy', 'allergens'), meds: hcol(data, 'meds', 'history').filter(m => m.status === 'Active' || m.status === 'PRN (as needed)'), dx: hcol(data, 'master', 'diagnoses').filter(x => x.status !== 'Resolved'), em: hcol(data, 'contacts', 'emergency'), gp: hcol(data, 'contacts', 'providers').find(x => x.role === 'GP') }; };
const FIELDS = {
  info: [['address', 'Home address'], ['school', 'School or nursery'], ['teacher', 'Class teacher or key person'], ['schoolPhone', 'School phone'], ['pickup', 'Who collects them, and from where'], ['dietary', 'Food: likes, dislikes, rules'], ['comfort', 'What comforts them'], ['fears', 'Fears and worries'], ['avoid', 'Please avoid'], ['photos', 'Photos and social media', ['Parent permission given', 'No photos please']], ['treatment', 'Medical treatment', ['Call me first, then seek treatment', 'Consent to emergency treatment', 'Call me; do not treat without me']]],
  hand: [['address', 'Home address'], ['wifi', 'Wi-Fi name and password'], ['meals', 'Meals and snacks'], ['dietary', 'Food: likes, dislikes, rules'], ['bedtime', 'Bedtime routine and time'], ['screens', 'Screen and device rules'], ['comfort', 'What comforts them'], ['behave', 'Tips for tricky moments'], ['rules', 'House rules'], ['callMe', 'Call me if…']] };
const AREA = new Set(['address', 'pickup', 'dietary', 'comfort', 'fears', 'avoid', 'meals', 'bedtime', 'screens', 'behave', 'rules', 'callMe']);

function formFor(ctx, kind, redraw) {
  const b = life(ctx.data).basics, save = () => { ctx.store.save(); redraw(); };
  return h('div', { class: 'grid g2' }, FIELDS[kind].map(([k, label, opts]) => field(label, opts ? h('select', { class: 'select', onchange: e => { b[k] = e.target.value; save(); } }, [h('option', { value: '' }, 'Choose'), ...opts.map(o => h('option', { value: o, selected: b[k] === o }, o))]) : AREA.has(k) ? h('textarea', { class: 'textarea', rows: 2, value: b[k] || '', oninput: e => { b[k] = e.target.value; ctx.store.save(); redraw(); } }) : h('input', { class: 'input', value: b[k] || '', oninput: e => { b[k] = e.target.value; ctx.store.save(); redraw(); } }))));
}
const kv = rows => h('div', { class: 'paper-kv' }, rows.filter(r => r[1]).map(([k, v]) => h('div', null, h('small', null, k), h('b', null, v))));
const para = (t, v) => v ? h('p', null, h('b', null, t + ': '), v) : null;

export function renderInfo(ctx) {
  const c = ctx.child, b = life(ctx.data).basics, doc = h('div');
  const draw = () => { const H = health(ctx.data), p = H.p;
    doc.replaceChildren(paper('Child information card', 'For a babysitter, school, club or anyone looking after ' + c.name.split(' ')[0], c, [
      kv([['Date of birth', dt(c.dob)], ['Blood group', p.blood ? p.blood + (p.rh ? ' ' + p.rh : '') : ''], ['NHS number', p.nhs], ['School', b.school], ['Teacher', b.teacher], ['School phone', b.schoolPhone]]),
      H.al.length ? psec('Allergies', ptable(['Allergen', 'Reaction', 'Adrenaline'], H.al.map(a => [a.allergen, a.sev || '', a.epi || '']))) : psec('Allergies', h('p', null, 'None known.')),
      psec('Medicines and conditions', H.meds.length ? ptable(['Medicine', 'Dose', 'When'], H.meds.map(m => [m.name, m.dose || '', m.freq || ''])) : h('p', null, 'No regular medicines.'), H.dx.length ? h('p', null, h('b', null, 'Conditions: '), H.dx.map(x => x.dx).join(', ')) : null),
      psec('In an emergency call', H.em.length ? ptable(['Name', 'Relationship', 'Phone'], H.em.map(x => [x.name, x.rel || '', x.phone || ''])) : h('p', null, 'Add emergency contacts in the Health Vault.'), H.gp ? h('p', null, h('b', null, 'GP: '), `${H.gp.name}${H.gp.phone ? ', ' + H.gp.phone : ''}`) : null),
      (b.pickup || b.dietary || b.comfort || b.fears || b.avoid) ? psec('Good to know', para('Collected by', b.pickup), para('Food', b.dietary), para('Comforts them', b.comfort), para('Fears and worries', b.fears), para('Please avoid', b.avoid)) : null,
      (b.photos || b.treatment) ? psec('Permissions', para('Photos', b.photos), para('Medical treatment', b.treatment), h('p', null, h('br'), 'Parent signature: ______________________   Date: ____________')) : null]));
  };
  draw();
  return h('div', null, pageHead({ eyebrow: 'Life Stages & Family Essentials · Child Info Card', title: 'Child Info Card', sub: 'One printed page for a sitter, school or club: allergies, medicines, who to call and what matters. Health details fill in from the Health Vault.' }),
    h('div', { class: 'stack-lg' }, h('section', { class: 'card noprint' }, h('div', { class: 'card-head' }, h('div', { class: 'grow' }, h('h3', null, 'Details only you know'), h('div', { class: 'sub' }, 'Saved as you type. The card below updates live.')), h('button', { class: 'btn gold', onclick: () => window.print() }, icon('printer', 16), 'Print the card')), h('div', { style: { padding: '16px 20px' } }, formFor(ctx, 'info', draw))), doc));
}

export function renderHandover(ctx) {
  const c = ctx.child, b = life(ctx.data).basics, rows = b.day = b.day || [{ t: '7:30', a: 'Wake up, breakfast' }, { t: '8:30', a: 'School run' }, { t: '15:30', a: 'Pick-up and snack' }, { t: '18:00', a: 'Dinner' }, { t: '19:30', a: 'Bath and bedtime routine' }], doc = h('div'), tbl = h('div');
  const draw = () => { const H = health(ctx.data);
    doc.replaceChildren(paper('Caregiver handover sheet', `Everything to look after ${c.name.split(' ')[0]} for a day or a weekend`, c, [
      kv([['Date', fmtLong(today())], ['Home', b.address], ['Wi-Fi', b.wifi]]),
      H.al.length ? h('div', { class: 'callout red', style: { marginTop: '14px' } }, icon('alert', 18), h('div', null, h('b', null, 'ALLERGIES: '), H.al.map(a => `${a.allergen}${a.sev ? ' (' + a.sev + ')' : ''}`).join(', '), H.p.epi && H.p.epi !== 'No' ? ' · adrenaline pen: ' + H.p.epi : '')) : null,
      psec('The day', rows.filter(r => r.t || r.a).length ? ptable(['Time', 'What happens'], rows.filter(r => r.t || r.a).map(r => [r.t, r.a])) : h('p', null, 'Add the day\'s timings above.')),
      psec('Food', para('Meals and snacks', b.meals), para('Rules and preferences', b.dietary), H.meds.length ? para('Medicines', H.meds.map(m => `${m.name} ${m.dose || ''} ${m.freq || ''}`.trim()).join('; ')) : null),
      psec('Bedtime and screens', para('Routine', b.bedtime), para('Screens', b.screens), para('What comforts them', b.comfort)),
      (b.behave || b.rules || b.callMe) ? psec('If things get tricky', para('Tips', b.behave), para('House rules', b.rules), para('Call me if', b.callMe)) : null,
      psec('Who to call', H.em.length ? ptable(['Name', 'Relationship', 'Phone'], H.em.map(x => [x.name, x.rel || '', x.phone || ''])) : h('p', null, 'Add emergency contacts in the Health Vault.'), H.gp ? h('p', null, h('b', null, 'GP: '), `${H.gp.name}${H.gp.phone ? ', ' + H.gp.phone : ''}`) : null, h('p', null, 'Emergency services: 999'))]));
  };
  const drawRows = () => { tbl.replaceChildren(h('div', { class: 'stack-sm' }, rows.map((r, i) => h('div', { class: 'row', style: { gap: '8px' } }, h('input', { class: 'input', style: { width: '90px' }, placeholder: 'Time', value: r.t, oninput: e => { r.t = e.target.value; ctx.store.save(); draw(); } }), h('input', { class: 'input', placeholder: 'What happens', value: r.a, oninput: e => { r.a = e.target.value; ctx.store.save(); draw(); } }), h('button', { class: 'icon-btn sm', title: 'Remove', onclick: () => { rows.splice(i, 1); ctx.store.save(); drawRows(); draw(); } }, icon('x', 14)))), h('div', null, h('button', { class: 'btn sm', onclick: () => { rows.push({ t: '', a: '' }); ctx.store.save(); drawRows(); } }, icon('plus', 14), 'Add a row')))); };
  drawRows(); draw();
  return h('div', null, pageHead({ eyebrow: 'Life Stages & Family Essentials · Caregiver Handover', title: 'Caregiver Handover Sheet', sub: 'Hand a grandparent, babysitter or friend one sheet with the routine, the rules and who to call. Print it or keep it on the fridge.' }),
    h('div', { class: 'stack-lg' }, h('section', { class: 'card noprint' }, h('div', { class: 'card-head' }, h('div', { class: 'grow' }, h('h3', null, 'Fill in the routine'), h('div', { class: 'sub' }, 'Allergies, medicines and contacts come from the Health Vault.')), h('button', { class: 'btn gold', onclick: () => window.print() }, icon('printer', 16), 'Print the sheet')),
      h('div', { style: { padding: '16px 20px' }, class: 'stack' }, field('The day: times and what happens', tbl), formFor(ctx, 'hand', draw))), doc));
}
