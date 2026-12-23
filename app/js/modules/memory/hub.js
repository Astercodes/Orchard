import { h, icon, callout } from '../../lib/dom.js';
import { MODULES } from '../registry.js';
import { reminders } from '../goal-planning/reminders.js';
import { mem, colOf } from './model.js';
import { signedIn, memoryOverview } from '../../lib/cloud.js';

export function render({ child, data, role }) {
  mem(data);
  const first = child.name.split(' ')[0], c = (k, n) => colOf(data, k, n), Y = c('favourites', 'years'), L = c('milestones', 'letters'), Lx = (data.memory.journals.legacy || {}).l || {}, secs = Object.keys(Lx).filter(k => /^s\d+$/.test(k) && (Lx[k] || '').trim()).length;
  const info = { favourites: `${Y.length} of 17 years`, milestones: `${L.length} of 25 letters`, legacy: `${secs} of 11 sections`, voice: `${c('voice', 'answers').length} answers`, bucket: `${c('bucket', 'items').filter(x => x.status === 'Done').length} done`, stories: `${c('stories', 'stories').length} stories`, capsule: `${c('capsule', 'items').filter(x => x.status !== 'Opened').length} sealed` };
  // Totals worked out by the server from the Memory tables in the cloud account.
  const srv = h('div');
  if (signedIn() && role !== 'child') memoryOverview(child.id).then(o => {
    if (!o.bucket.total && !o.stories.stories && !o.capsule.items && !o.voice.answers && !o.letters.count) return;
    srv.append(h('div', { class: 'card pad', style: { marginBottom: '18px' } }, h('div', { class: 'row between' }, h('div', { class: 'h3' }, 'Totals from your cloud account'), h('span', { class: 'badge green' }, 'Calculated on the server')),
      h('div', { class: 'grid g4', style: { marginTop: '10px' } }, [[`${o.bucket.done} / ${o.bucket.total}`, `bucket list items done · ${o.bucket.inProgress} in progress`], [o.stories.stories + o.stories.traditions, `family stories (${o.stories.stories}) and traditions (${o.stories.traditions})`], [o.capsule.items, `time capsule items${o.capsule.nextOpen ? ` · next opens ${o.capsule.nextOpen}` : ''}`], [o.voice.answers, `in ${child.name.split(' ')[0]}'s own words, across ${o.voice.years} ${o.voice.years === 1 ? "year" : "years"} · ${o.letters.count} milestone letters`]].map(([n, l]) => h('div', null, h('div', { class: 'h2' }, String(n)), h('div', { class: 'muted small' }, l))))));
  }).catch(() => {});
  const mod = MODULES.find(m => m.id === 'memory'), rem = reminders(child.id).filter(r => /^#\/memory/.test(r.href)).slice(0, 3), feats = mod.features.filter(f => role !== 'child' || f.childOk);
  return h('div', null,
    h('div', { class: 'hero' }, h('div', { class: 'eyebrow' }, h('i'), 'Module 11 · Memory & Legacy Vault'),
      h('h1', null, role === 'child' ? 'Your childhood, kept safe.' : `${first}'s memory and legacy`),
      h('p', null, role === 'child' ? 'Every year you tell the story of who you are right now. One day you will read all of it.' : 'Seventeen yearly portraits, twenty-five letters for the moments that mattered, and one final letter at eighteen. The vault is what every other module is for.'),
      h('div', { class: 'hero-meta' }, [h('div', null, h('b', null, Y.length), h('span', null, 'YEARS CAPTURED')), h('div', null, h('b', null, L.length), h('span', null, 'LETTERS WRITTEN')), h('div', null, h('b', null, secs), h('span', null, 'LEGACY SECTIONS'))])),
    rem.length ? h('div', { class: 'stack-sm', style: { marginBottom: '22px' } }, rem.map(r => h('a', { href: r.href }, callout(r.tone, r.icon, r.title, r.text, h('div', { style: { alignSelf: 'center', color: 'var(--ink-2)' } }, icon('arrowR', 16)))))) : null,
    srv,
    h('div', { class: 'row between', style: { marginBottom: '14px' } }, h('h2', { class: 'h2' }, 'Features')),
    h('div', { class: 'grid g3' }, feats.map(f => h('a', { class: 'card feat-card', href: `#/memory/${f.id}` }, h('div', { class: 'row between' }, h('div', { class: 'fc-ico', style: { background: f.color } }, icon(f.icon, 20)), h('span', { class: 'badge gold' }, info[f.id])), h('div', null, h('h3', null, f.name), h('p', { class: 'muted small', style: { marginTop: '4px' } }, f.blurb)), h('div', { class: 'tags' }, f.tags.map(x => h('span', { class: 'badge' }, x))), h('div', { class: 'go' }, 'Open', icon('arrowR', 15))))),
    role === 'child' ? null : h('div', { class: 'card pad', style: { marginTop: '22px' } }, h('div', { class: 'h3', style: { marginBottom: '4px' } }, 'How the features connect'), h('p', { class: 'muted small', style: { marginBottom: '14px' } }, 'The yearly portrait is the steady record, the milestone letters mark the moments between, and the legacy letter draws on both, plus the annual reviews, at eighteen.'),
      h('div', { class: 'flow' }, ...[['Favourite things', 'A portrait every year'], ['Milestone letters', 'The moments between'], ['Annual reviews', 'From Module 12'], ['Legacy letter', 'Written at 17, read last']].flatMap((x, i, arr) => [h('div', { class: 'node' }, h('b', null, x[0]), h('span', null, x[1])), i < arr.length - 1 ? h('div', { class: 'arrow' }, icon('arrowR', 18)) : null]))));
}
