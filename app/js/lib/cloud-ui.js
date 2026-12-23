// Cloud account screens: sign in or create an account, status chip, and the "which copy do you keep" choice.
import { h, icon, modal, toast, field } from './dom.js';
import { cloud, session, signIn, signUp, signOut, resetPassword, connect, syncNow, useCloudCopy, useThisDevice, eraseCloud, listSnapshots, snapshotNow, restoreSnapshot, listFamily, createInvite, revokeInvite, removeMember, inviteLink, acceptInvite, checkTables, rebuildFromTables, useCloudModule, keepMyModule, moduleLabel } from './cloud.js';

const PEND = 'orchard.invite';
const pending = () => sessionStorage.getItem(PEND);
// An invite link (?invite=CODE) is kept until the person signs in, then joins the family.
export function inviteFromLink(rerender) {
  const c = new URLSearchParams(location.search).get('invite'); if (!c) return;
  sessionStorage.setItem(PEND, c.trim().toLowerCase()); history.replaceState(null, '', location.pathname + location.hash);
  setTimeout(() => cloudModal(rerender), 400);
}
const copy = async (t, m) => { try { await navigator.clipboard.writeText(t); toast(m || 'Copied'); } catch { prompt('Copy this', t); } };

function historyBox(rerender) {
  const box = h('div', { class: 'stack-sm' });
  const draw = async () => {
    box.replaceChildren(h('p', { class: 'muted small' }, 'Loading…'));
    let L; try { L = await listSnapshots(); } catch (e) { box.replaceChildren(h('p', { class: 'muted small' }, e.message)); return; }
    box.replaceChildren(h('p', { class: 'tiny muted' }, 'A copy is kept automatically at least every 6 hours while you work (the last 30). Restoring first saves your current data as a version, so you can undo it.'),
      h('div', null, h('button', { class: 'btn sm', onclick: async () => { try { await snapshotNow('manual'); toast('Version saved'); draw(); } catch (e) { toast(e.message, 'info'); } } }, 'Save a version now')),
      ...(L.length ? L.map(v => h('div', { class: 'enrich-row' }, h('div', { class: 'grow' }, h('div', { class: 'small' }, new Date(v.created_at).toLocaleString()), h('div', { class: 'tiny muted' }, (v.children.join(', ') || 'No children') + ' · ' + v.reason)), h('button', { class: 'btn ghost sm', onclick: async () => { if (!confirm('Replace your current data with this version? Your current data is saved as a version first.')) return; try { await restoreSnapshot(v.id); toast('Version restored'); rerender && rerender(); draw(); } catch (e) { toast(e.message, 'info'); } } }, 'Restore'))) : [h('p', { class: 'muted small' }, 'No versions yet. The first is saved after your next change.')]));
  };
  draw(); return box;
}

function familyBox(rerender) {
  const box = h('div', { class: 'stack-sm' });
  const draw = async () => {
    let L; try { L = await listFamily(); } catch (e) { box.replaceChildren(h('p', { class: 'muted small' }, e.message)); return; }
    const em = h('input', { class: 'input', type: 'email', placeholder: 'Their email (optional, locks the invite to them)' });
    box.replaceChildren(h('div', { class: 'strong' }, 'Parents in this family'),
      ...L.members.map(m => h('div', { class: 'enrich-row' }, h('div', { class: 'grow' }, m.email, m.me ? h('span', { class: 'badge', style: { marginLeft: '8px' } }, 'You') : null), m.me ? null : h('button', { class: 'btn ghost sm danger', onclick: async () => { if (!confirm('Remove ' + m.email + ' from this family? They lose access to its data.')) return; try { await removeMember(m.user_id); toast('Removed'); draw(); } catch (e) { toast(e.message, 'info'); } } }, 'Remove'))),
      ...L.invites.map(i => h('div', { class: 'enrich-row' }, h('div', { class: 'grow' }, h('div', { class: 'small' }, 'Invite ' + (i.email ? 'for ' + i.email : '(anyone with the link)')), h('div', { class: 'tiny muted' }, 'Expires ' + new Date(i.expires_at).toLocaleDateString())), h('button', { class: 'btn sm', onclick: () => copy(inviteLink(i.code), 'Invite link copied') }, 'Copy link'), h('button', { class: 'btn ghost sm', onclick: async () => { await revokeInvite(i.code).catch(() => {}); draw(); } }, 'Cancel'))),
      h('div', { class: 'row wrap' }, em, h('button', { class: 'btn primary', onclick: async () => { try { const code = await createInvite(em.value); await copy(inviteLink(code), 'Invite link copied. Send it to the other parent.'); draw(); } catch (e) { toast(e.message, 'info'); } } }, 'Invite a parent')),
      h('p', { class: 'tiny muted' }, 'The other parent signs in or creates an account, then opens the link. They see the same children, records and photos. Links work once and expire after 7 days.'));
  };
  draw(); return box;
}

const LABEL = { off: 'Sign in', idle: 'Cloud', syncing: 'Saving…', saved: 'Saved to cloud', offline: 'Offline', error: 'Sync problem' };
export function cloudChip(rerender) {
  cloud.onRemote = () => rerender && rerender({ keepScroll: true });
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
    const joinIn = h('input', { class: 'input', placeholder: 'Paste the invite link or code' }), joinGo = h('button', { class: 'btn', onclick: async () => { const c = (joinIn.value.match(/invite=([a-f0-9]+)/i) || [, joinIn.value.trim()])[1].toLowerCase(); try { await acceptInvite(c); const r = await connect(); toast('You joined the family'); r.result === 'choose' ? chooseModal(r, rerender) : rerender && rerender(); } catch (e) { toast(e.message, 'info'); } } }, 'Join');
    joinIn.after && 0;
    const body = h('div', { class: 'stack' }, h('p', null, 'Signed in as ', h('b', null, s.user.email)), h('p', { class: 'muted' }, 'Your family data and photos are saved to your private cloud account after every change, so you can open ORCHARDS on any device.'),
      cloud.conflict ? h('div', { class: 'callout red' }, 'Another device saved changes. Choose which copy to keep below.') : null,
      ...(cloud.moduleConflicts || []).map(x => h('div', { class: 'callout red' }, h('div', { class: 'stack-sm' }, h('p', null, `The other parent changed the ${moduleLabel(x.module)} data for ${x.child.split(' ')[0]} while this device also changed it. Which version do you want to keep?`),
        h('div', { class: 'row wrap' }, h('button', { class: 'btn sm', onclick: async () => { try { await useCloudModule(x); toast('Using the cloud version', 'info'); rerender && rerender(); } catch (e) { toast(e.message, 'info'); } } }, 'Use the cloud version'),
          h('button', { class: 'btn ghost sm', onclick: async () => { try { await keepMyModule(x); toast('Kept this device\'s version', 'info'); rerender && rerender(); } catch (e) { toast(e.message, 'info'); } } }, 'Keep this device\'s version'))))),
      familyBox(rerender), h('div', { class: 'divider' }),
      h('div', { class: 'row wrap' }, h('button', { class: 'btn', onclick: async () => { await syncNow(); toast(cloud.status === 'saved' ? 'Saved to the cloud' : cloud.message || 'Done', 'info'); } }, 'Save now'),
        h('button', { class: 'btn', onclick: async () => { try { const r = await connect(); r.result === 'choose' ? chooseModal(r, rerender) : toast('Up to date'); rerender && rerender(); } catch (e) { toast(e.message, 'info'); } } }, 'Check for cloud copy')),
      h('details', null, h('summary', { class: 'small' }, 'Check or rebuild from the record tables'), h('div', { class: 'stack-sm', style: { marginTop: '8px' } },
        h('p', { class: 'muted small' }, 'Every record is also stored on its own in the cloud. Check that those records match this device, or rebuild this device from them. A version is saved first so you can go back.'),
        h('div', { class: 'row wrap' }, h('button', { class: 'btn sm', onclick: async () => { try { toast('Checking…', 'info'); const r = await checkTables(), bad = r.filter(x => !x.same); toast(bad.length ? `${bad.length} of ${r.length} sections differ` : `All ${r.length} sections match`, 'info'); } catch (e) { toast(e.message, 'info'); } } }, 'Check they match'),
          h('button', { class: 'btn ghost sm', onclick: async () => { if (!confirm('Replace the data on this device with the cloud record tables? A version is saved first.')) return; try { const n = await rebuildFromTables(); toast(`Rebuilt ${n} sections`, 'info'); location.reload(); } catch (e) { toast(e.message, 'info'); } } }, 'Rebuild this device')))),
      h('details', null, h('summary', { class: 'small' }, 'Version history and restore'), h('div', { style: { marginTop: '8px' } }, historyBox(rerender))),
      h('details', null, h('summary', { class: 'small' }, 'Delete my cloud data'), h('div', { class: 'stack-sm', style: { marginTop: '8px' } }, h('p', { class: 'muted small' }, 'Permanently removes your family\'s cloud copy: data, saved versions, share links and photos. What is on this device stays. If another parent shares the family, you can only delete your own account, and the family keeps its data.'),
        h('div', { class: 'row wrap' }, h('button', { class: 'btn ghost danger sm', onclick: async () => { if (!confirm('Delete your family\'s cloud data? This cannot be undone. Data on this device stays.')) return; try { await eraseCloud(false); toast('Cloud data deleted. Your data stays on this device.'); rerender && rerender(); } catch (e) { toast(e.message, 'info'); } } }, 'Delete cloud data'),
          h('button', { class: 'btn ghost danger sm', onclick: async () => { if (!confirm('Delete your account and your cloud data? This cannot be undone. Data on this device stays.')) return; try { await eraseCloud(true); toast('Account deleted. Your data stays on this device.'); rerender && rerender(); } catch (e) { toast(e.message, 'info'); } } }, 'Delete my account')))),
      h('details', null, h('summary', { class: 'small' }, 'Have an invite code?'), h('div', { class: 'row wrap', style: { marginTop: '8px' } }, joinIn, joinGo)));
    modal({ title: 'Cloud account', body, actions: [{ label: 'Sign out', onClick: () => { signOut(); toast('Signed out. Data stays on this device.', 'info'); rerender && rerender(); } }, { label: 'Done', kind: 'primary' }] }); return;
  }
  const body = h('div', { class: 'stack' }, pending() ? h('div', { class: 'callout gold' }, 'You have been invited to join a family on ORCHARDS. Sign in or create an account to join it.') : null, h('p', { class: 'muted' }, 'Keep your family data and photos safe in a private cloud account and use ORCHARDS on any device. It is optional: without it everything stays in this browser.'),
    field('Email', h('input', { class: 'input', type: 'email', autocomplete: 'email', oninput: e => f.email = e.target.value.trim() })),
    field('Password', h('input', { class: 'input', type: 'password', autocomplete: 'current-password', placeholder: 'At least 8 characters', oninput: e => f.password = e.target.value })),
    h('button', { class: 'btn ghost sm', onclick: async () => { if (!f.email) return toast('Enter your email first', 'info'); try { await resetPassword(f.email); toast('Reset link sent. Check your inbox.', 'info'); } catch (e) { toast(e.message, 'info'); } } }, 'Forgot password?'));
  const done = async close => { try { const inv = pending(); if (inv) { try { await acceptInvite(inv); toast('You joined the family'); } catch (e) { toast(e.message, 'info'); } sessionStorage.removeItem(PEND); } const r = await connect(); close(); if (r.result === 'choose') chooseModal(r, rerender); else { toast(r.result === 'downloaded' ? 'Your cloud data is loaded' : 'Signed in'); rerender && rerender(); } } catch (e) { toast(e.message, 'info'); } };
  modal({ title: 'Cloud account', body, actions: [{ label: 'Cancel' },
    { label: 'Create account', onClick: async close => { if (!/.+@.+\..+/.test(f.email) || f.password.length < 8) { toast('Enter a valid email and a password of 8+ characters', 'info'); return false; } try { const r = await signUp(f.email, f.password); if (r.confirm) { toast('Check your email and confirm, then sign in', 'info'); return; } await done(close); return false; } catch (e) { toast(e.message, 'info'); return false; } } },
    { label: 'Sign in', kind: 'primary', onClick: async close => { if (!f.email || !f.password) { toast('Enter your email and password', 'info'); return false; } try { await signIn(f.email, f.password); await done(close); return false; } catch (e) { toast(e.message, 'info'); return false; } } }] });
}
