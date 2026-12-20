// Documents vault: photos and files per child (prescriptions, school reports, certificates, drawings).
import { h, icon, pageHead, field, selectEl, emptyState, toast, confirmBox, uid } from '../lib/dom.js';
import { saveFile, openFile, downloadFile, delBlob, thumb, fmtSize } from '../lib/files.js';
import { sectionCard } from './goal-planning/common.js';
import { today, iso, parse, fmt } from '../lib/dates.js';

export const CATS = ['Prescription', 'Medical report', 'Vaccination record', 'Insurance or ID', 'School report', 'Certificate or award', 'Drawing or artwork', 'Photo', 'Letter or note', 'Other'];
const PRESET = {
  academic: { name: 'Academic Command Center', cats: ['School report', 'Certificate or award', 'Drawing or artwork', 'Letter or note', 'Other'], blurb: 'School reports, exam results, teacher letters and project photos.' },
  health: { name: 'Health Vault', cats: ['Prescription', 'Medical report', 'Vaccination record', 'Insurance or ID', 'Other'], blurb: 'Prescriptions, clinic letters, test results and insurance cards.' },
  memory: { name: 'Memory & Legacy Vault', cats: ['Drawing or artwork', 'Photo', 'Letter or note', 'Certificate or award', 'Other'], blurb: 'Drawings, photos and letters worth keeping for good.' },
  learning: { name: 'Knowledge & Learning OS', cats: ['Certificate or award', 'School report', 'Drawing or artwork', 'Other'], blurb: 'Certificates, awards and evidence of learning.' },
};
const draft = { cat: '', title: '', date: '', note: '' };

export function render(ctx, opts = {}) {
  const pre = PRESET[opts.preset], cats = pre ? pre.cats : CATS, d = ctx.data, st = ctx.store.state.settings;
  const all = d.vault = d.vault || [], fk = 'vaultCat' + (opts.preset || ''), cur = st[fk] || 'All';
  if (!draft.cat || !cats.includes(draft.cat)) draft.cat = cats[0];
  if (!draft.date) draft.date = iso(today());
  const shown = (pre ? all.filter(x => cats.includes(x.cat)) : all).filter(x => cur === 'All' || x.cat === cur).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const save = () => { ctx.store.save(); ctx.rerender(); };
  const picker = h('input', { type: 'file', multiple: true, accept: 'image/*,.pdf,.doc,.docx,.txt', style: { display: 'none' }, onchange: async e => {
    const files = [...e.target.files]; if (!files.length) return;
    for (const f of files) { const m = await saveFile(f); if (m) all.push({ id: uid('v'), cat: draft.cat, title: (files.length === 1 && draft.title.trim()) || f.name.replace(/\.\w+$/, ''), date: draft.date, note: draft.note, file: m }); }
    draft.title = ''; draft.note = ''; toast(files.length > 1 ? 'Files added' : 'File added'); save();
  } });
  const countOf = c => (pre ? all.filter(x => cats.includes(x.cat)) : all).filter(x => c === 'All' || x.cat === c).length;
  return h('div', null,
    pageHead({ eyebrow: pre ? `${pre.name} · Documents` : 'Documents', title: pre ? 'Photos & Documents' : 'Documents & photos', sub: (pre ? pre.blurb + ' ' : '') + `Everything for ${ctx.child.name} in one place. Files stay on this device, in this browser.` }),
    h('div', { class: 'stack-lg' },
      sectionCard('Add a file', 'Photos, scans and PDFs up to 15 MB each. Choose several at once if you like.',
        h('div', { class: 'stack' }, h('div', { class: 'grid g3' },
          field('What is it?', selectEl(cats, draft.cat, v => { draft.cat = v; })),
          field('Title (optional)', h('input', { class: 'input', placeholder: 'e.g. Year 5 report, summer term', value: draft.title, oninput: e => { draft.title = e.target.value; } })),
          field('Date', h('input', { class: 'input', type: 'date', value: draft.date, onchange: e => { draft.date = e.target.value; } }))),
          field('Note (optional)', h('input', { class: 'input', placeholder: 'Anything worth remembering', value: draft.note, oninput: e => { draft.note = e.target.value; } })),
          h('div', null, h('button', { class: 'btn gold', onclick: () => picker.click() }, icon('paperclip', 16), 'Choose files'), picker)),
      ),
      h('div', { class: 'row wrap' }, ['All', ...cats].map(c => h('button', { class: 'pill-btn' + (c === cur ? ' on' : ''), onclick: () => { st[fk] = c; save(); } }, c, h('span', { class: 'tiny', style: { opacity: .7 } }, countOf(c))))),
      shown.length ? h('div', { class: 'grid g3 vault-grid' }, shown.map(x => h('div', { class: 'card vault-card' },
        h('button', { class: 'vault-thumb', onclick: () => openFile(x.file), title: 'Open' }, thumb(x.file, 'file-thumb lg')),
        h('div', { class: 'stack-sm', style: { padding: '12px 14px' } }, h('div', { class: 'strong' }, x.title), h('div', { class: 'row wrap', style: { gap: '6px' } }, h('span', { class: 'badge' }, x.cat), x.date ? h('span', { class: 'tiny muted' }, fmt(parse(x.date))) : null, h('span', { class: 'tiny muted' }, fmtSize(x.file.size))),
          x.note ? h('div', { class: 'small muted' }, x.note) : null,
          h('div', { class: 'row', style: { gap: '6px' } }, h('button', { class: 'btn sm', onclick: () => openFile(x.file) }, icon('eye', 14), 'View'), h('button', { class: 'btn sm', onclick: () => downloadFile(x.file) }, icon('download', 14), 'Download'),
            h('button', { class: 'btn ghost danger sm', title: 'Delete', onclick: () => confirmBox('Delete this file?', x.title, 'Delete', () => { delBlob(x.file.id).catch(() => {}); d.vault = d.vault.filter(v => v.id !== x.id); save(); }, true) }, icon('trash', 14))))))) 
        : h('div', { class: 'card' }, emptyState('folder', 'No files here yet', 'Add a prescription, school report, certificate or drawing above and it appears here, ready to open or download.'))));
}
