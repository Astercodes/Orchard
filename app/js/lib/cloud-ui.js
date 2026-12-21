// Cloud account screens: sign in or create an account, status chip, and the "which copy do you keep" choice.
import { h, icon, modal, toast, field } from './dom.js';
import { cloud, session, signIn, signUp, signOut, resetPassword, connect, syncNow, useCloudCopy, useThisDevice } from './cloud.js';

const LABEL = { off: 'Sign in', idle: 'Cloud', syncing: 'Saving…', saved: 'Saved to cloud', offline: 'Offline', error: 'Sync problem' };
export function cloudChip(rerender) {
  const b = h('button', { class: 'btn ghost sm', title: cloud.message || 'Your cloud account', onclick: () => cloudModal(rerender) }, icon(cloud.status === 'off' ? 'user' : 'download', 14), LABEL[cloud.status] || 'Cloud');
  const f = () => { if (!b.isConnected) return cloud.listeners.delete(f); b.lastChild.textContent = LABEL[cloud.status] || 'Cloud'; b.title = cloud.message || 'Your cloud account'; };
  cloud.listeners.add(f); return b;
}

function chooseModal(info, rerender) {
  modal({ title: 'Two copies found', body: h('div', { class: 'stack' }, h('p', null, 'This device and your cloud account both have family data. Choose the one to keep. The other is replaced.'),
    h('div', { class: 'card pad' }, h('b', null, 'Cloud copy'), h('div', { class: 'muted small' }, (info.remoteChildren.join(', ')) || 'No children')),
    h('div', { class: 'card pad' }, h('b', null, 'This device'), h('div', { class: 'muted small' }, (info.localChildren.join(', ')) || 'No children')),
    h('p', { class: 'muted small' }, 'Tip: export a backup from Data & settings first if you are unsure.')),
    actions: [{ label: 'Use the cloud copy', kind: 'primary', onClick: async () => { await useCloudCopy(); toast('Cloud copy loaded'); rerender && rerender(); } }, { label: 'Use this device', onClick: async () => { await useThisDevice(); toast('Cloud updated from this device'); } }] });
}

export function cloudModal(rerender) {
  const s = session(), f = { email: '', password: '' };
  if (s) {
    const body = h('div', { class: 'stack' }, h('p', null, 'Signed in as ', h('b', null, s.user.email)), h('p', { class: 'muted' }, 'Your family data and photos are saved to your private cloud account after every change, so you can open ORCHARDS on any device.'),
      cloud.conflict ? h('div', { class: 'callout red' }, 'Another device saved changes. Choose which copy to keep below.') : null,
      h('div', { class: 'row wrap' }, h('button', { class: 'btn', onclick: async () => { await syncNow(); toast(cloud.status === 'saved' ? 'Saved to the cloud' : cloud.message || 'Done', 'info'); } }, 'Save now'),
        h('button', { class: 'btn', onclick: async () => { try { const r = await connect(); r.result === 'choose' ? chooseModal(r, rerender) : toast('Up to date'); rerender && rerender(); } catch (e) { toast(e.message, 'info'); } } }, 'Check for cloud copy')));
    modal({ title: 'Cloud account', body, actions: [{ label: 'Sign out', onClick: () => { signOut(); toast('Signed out. Data stays on this device.', 'info'); rerender && rerender(); } }, { label: 'Done', kind: 'primary' }] }); return;
  }
  const body = h('div', { class: 'stack' }, h('p', { class: 'muted' }, 'Keep your family data and photos safe in a private cloud account and use ORCHARDS on any device. It is optional: without it everything stays in this browser.'),
    field('Email', h('input', { class: 'input', type: 'email', autocomplete: 'email', oninput: e => f.email = e.target.value.trim() })),
    field('Password', h('input', { class: 'input', type: 'password', autocomplete: 'current-password', placeholder: 'At least 8 characters', oninput: e => f.password = e.target.value })),
    h('button', { class: 'btn ghost sm', onclick: async () => { if (!f.email) return toast('Enter your email first', 'info'); try { await resetPassword(f.email); toast('Reset link sent. Check your inbox.', 'info'); } catch (e) { toast(e.message, 'info'); } } }, 'Forgot password?'));
  const done = async close => { try { const r = await connect(); close(); if (r.result === 'choose') chooseModal(r, rerender); else { toast(r.result === 'downloaded' ? 'Your cloud data is loaded' : 'Signed in'); rerender && rerender(); } } catch (e) { toast(e.message, 'info'); } };
  modal({ title: 'Cloud account', body, actions: [{ label: 'Cancel' },
    { label: 'Create account', onClick: async close => { if (!/.+@.+\..+/.test(f.email) || f.password.length < 8) { toast('Enter a valid email and a password of 8+ characters', 'info'); return false; } try { const r = await signUp(f.email, f.password); if (r.confirm) { toast('Check your email and confirm, then sign in', 'info'); return; } await done(close); return false; } catch (e) { toast(e.message, 'info'); return false; } } },
    { label: 'Sign in', kind: 'primary', onClick: async close => { if (!f.email || !f.password) { toast('Enter your email and password', 'info'); return false; } try { await signIn(f.email, f.password); await done(close); return false; } catch (e) { toast(e.message, 'info'); return false; } } }] });
}
