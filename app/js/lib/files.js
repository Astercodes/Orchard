// File attachments. Photos and documents live in IndexedDB (not localStorage) so large files never fill the 5 MB data store.
// Records only keep small metadata: { id, name, type, size }.
import { h, icon, uid, toast } from './dom.js';

const DB = 'orchards-files', ST = 'f';
let dbp;
const open = () => dbp || (dbp = new Promise((res, rej) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(ST);
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
}));
const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(ST, mode), q = fn(t.objectStore(ST)); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
export const fileHooks = { up: null, down: null, del: null };   // set by the cloud layer
export const putLocal = (id, blob) => tx('readwrite', s => s.put(blob, id));
export const putBlob = (id, blob) => putLocal(id, blob).then(r => { fileHooks.up && fileHooks.up(id, blob); return r; });
export const getBlob = async id => { const b = await tx('readonly', s => s.get(id)); if (b || !fileHooks.down) return b; try { const r = await fileHooks.down(id); if (r) await putLocal(id, r); return r || undefined; } catch { return undefined; } };
export const delBlob = id => tx('readwrite', s => s.delete(id)).then(r => { fileHooks.del && fileHooks.del(id); return r; });
export const allBlobIds = () => tx('readonly', s => s.getAllKeys());

export const MAX_BYTES = 15 * 1024 * 1024;
export const fmtSize = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
export const isImage = m => /^image\//.test(m.type || '');

// Large photos are shrunk to a sensible size so they stay quick to load and small to store.
async function shrink(file, max = 1800) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 400 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
    return b && b.size < file.size ? new File([b], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
  } catch { return file; }
}
// Store a picked File and return its metadata record, or null when it is refused.
export async function saveFile(file) {
  if (file.size > MAX_BYTES) { toast(`${file.name} is over 15 MB`, 'info'); return null; }
  const f = await shrink(file), id = uid('f');
  try { await putBlob(id, f); } catch { toast('This browser could not store the file', 'info'); return null; }
  return { id, name: file.name, type: f.type || file.type || 'application/octet-stream', size: f.size };
}
export async function openFile(meta) {
  const b = await getBlob(meta.id); if (!b) { toast('That file is not on this device', 'info'); return; }
  const u = URL.createObjectURL(b);
  if (isImage(meta)) { // in-page viewer: no pop-up blocker, Esc or click to close
    const close = () => { box.remove(); document.removeEventListener('keydown', key); URL.revokeObjectURL(u); }, key = e => e.key === 'Escape' && close();
    const box = h('div', { class: 'lightbox', role: 'dialog', 'aria-label': meta.name, onclick: close, style: { position: 'fixed', inset: '0', background: 'rgba(10,10,14,.88)', zIndex: '9999', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '20px', cursor: 'zoom-out' } },
      h('img', { src: u, alt: meta.name, style: { maxWidth: '94vw', maxHeight: '80vh', borderRadius: '10px', background: '#fff', objectFit: 'contain' } }),
      h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', color: '#fff' } }, h('span', null, meta.name), h('button', { class: 'btn sm', onclick: e => { e.stopPropagation(); downloadFile(meta); } }, 'Download'), h('button', { class: 'btn sm', onclick: close }, 'Close')));
    document.body.append(box); document.addEventListener('keydown', key); return;
  }
  window.open(u, '_blank'); setTimeout(() => URL.revokeObjectURL(u), 60000);
}
export async function downloadFile(meta) {
  const b = await getBlob(meta.id); if (!b) { toast('That file is not on this device', 'info'); return; }
  const u = URL.createObjectURL(b), a = h('a', { href: u, download: meta.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
// Photo for a child profile: square crop, 240px, kept as a small data URL so it travels with the backup.
export async function photoDataUrl(file) {
  const bmp = await createImageBitmap(file), s = Math.min(bmp.width, bmp.height), c = document.createElement('canvas'); c.width = c.height = 240;
  c.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, 240, 240);
  return c.toDataURL('image/jpeg', .86);
}
// A thumbnail element that loads its image lazily.
export function thumb(meta, cls = 'file-thumb') {
  const el = h('div', { class: cls, title: 'Click to view', style: { cursor: 'pointer' }, onclick: e => { e.preventDefault(); e.stopPropagation(); openFile(meta); } }, isImage(meta) ? null : icon(/pdf/.test(meta.type) ? 'file' : 'paperclip', 22));
  if (isImage(meta)) getBlob(meta.id).then(b => { if (b) el.style.backgroundImage = `url(${URL.createObjectURL(b)})`; }).catch(() => {});
  return el;
}
// Attachment strip for any record: obj.files = [meta]. Used inside every journal entry.
export function attachWidget(obj, { onChange } = {}) {
  const wrap = h('div', { class: 'attach' });
  const draw = () => {
    const files = obj.files || [];
    const input = h('input', { type: 'file', multiple: true, accept: 'image/*,.pdf,.doc,.docx,.txt', style: { display: 'none' }, onchange: async e => {
      for (const f of [...e.target.files]) { const m = await saveFile(f); if (m) (obj.files = obj.files || []).push(m); }
      onChange && onChange(); draw();
    } });
    wrap.replaceChildren(h('div', { class: 'attach-head' }, icon('paperclip', 14), h('span', null, 'Photos and documents'), h('button', { type: 'button', class: 'btn sm', onclick: () => input.click() }, icon('plus', 14), 'Attach'), input),
      files.length ? h('div', { class: 'attach-list' }, files.map(m => h('div', { class: 'attach-item' }, thumb(m, 'file-thumb sm'), h('button', { type: 'button', class: 'attach-name', title: 'Open', onclick: () => openFile(m) }, h('b', null, m.name), h('small', null, fmtSize(m.size))),
        h('button', { type: 'button', class: 'icon-btn sm', title: 'Download', onclick: () => downloadFile(m) }, icon('download', 14)),
        h('button', { type: 'button', class: 'icon-btn sm', title: 'Remove', onclick: () => { obj.files = obj.files.filter(x => x.id !== m.id); delBlob(m.id).catch(() => {}); onChange && onChange(); draw(); } }, icon('x', 14))))) : h('p', { class: 'tiny muted' }, 'Prescriptions, reports, certificates, drawings. Images and PDFs up to 15 MB.'));
  };
  draw(); return wrap;
}

// Backup support: every stored file, as base64, so an export restores attachments as well as records.
const toB64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(blob); });
const fromB64 = (b64, type) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type }); };
export async function exportFiles() {
  const db = await open(), out = {};
  const keys = await new Promise((res, rej) => { const q = db.transaction(ST).objectStore(ST).getAllKeys(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  for (const id of keys) { const b = await getBlob(id); if (b) out[id] = { type: b.type, data: await toB64(b) }; }
  return out;
}
export async function importFiles(map) { for (const [id, f] of Object.entries(map || {})) await putBlob(id, fromB64(f.data, f.type)); return Object.keys(map || {}).length; }
