import { h, icon, callout } from '../../lib/dom.js';
import { MODULES } from '../registry.js';
import { reminders } from '../goal-planning/reminders.js';
import { soc, colOf } from './model.js';

export function render({ child, data, role }) {
  soc(data);
  const first = child.name.split(' ')[0], c = (k, n) => colOf(data, k, n), ppl = c('circle', 'people'), y = ppl.length ? Math.max(...ppl.map(p => +p.year || 0)) : 0, inner = ppl.filter(p => +p.year === y && +String(p.ring).charAt(0) <= 2).length;
  const info = { circle: `${ppl.filter(p => +p.year === y).length} on the map`, skills: `${c('skills', 'skills').filter(s => s.status === 'Current focus').length} in focus`, confidence: `${Object.keys((data.social.journals.confidence || {}).q || {}).length} quarters`, peer: `${c('peer', 'entries').length} sessions`, group: `${c('group', 'projects').length} projects`, leadership: `${c('leadership', 'roles').length} roles` };
  const mod = MODULES.find(m => m.id === 'social'), rem = reminders(child.id).filter(r => /^#\/social/.test(r.href)).slice(0, 3), feats = mod.features.filter(f => role !== 'child' || f.childOk);
  return h('div', null,
    h('div', { class: 'hero' }, h('div', { class: 'eyebrow' }, h('i'), 'Module 8 · Social Life & Friendship'),
      h('h1', null, role === 'child' ? 'Your friends, your voice.' : `${first}'s social world`),
      h('p', null, role === 'child' ? 'Map your friendships, think through tricky moments before they happen and keep track of what you lead and build with others.' : 'Friendships, confidence, collaboration, leadership and the skills of getting along. The quality of a child\'s relationships is one of the strongest predictors of a happy life.'),
      h('div', { class: 'hero-meta' }, [h('div', null, h('b', null, inner), h('span', null, 'CLOSE FRIENDS')), h('div', null, h('b', null, c('peer', 'entries').length), h('span', null, 'PEER PRESSURE SESSIONS')), h('div', null, h('b', null, c('leadership', 'roles').length), h('span', null, 'LEADERSHIP ROLES'))])),
    rem.length ? h('div', { class: 'stack-sm', style: { marginBottom: '22px' } }, rem.map(r => h('a', { href: r.href }, callout(r.tone, r.icon, r.title, r.text, h('div', { style: { alignSelf: 'center', color: 'var(--ink-2)' } }, icon('arrowR', 16)))))) : null,
    h('div', { class: 'row between', style: { marginBottom: '14px' } }, h('h2', { class: 'h2' }, 'Features')),
    h('div', { class: 'grid g3' }, feats.map(f => h('a', { class: 'card feat-card', href: `#/social/${f.id}` }, h('div', { class: 'row between' }, h('div', { class: 'fc-ico', style: { background: f.color } }, icon(f.icon, 20)), h('span', { class: 'badge gold' }, info[f.id])), h('div', null, h('h3', null, f.name), h('p', { class: 'muted small', style: { marginTop: '4px' } }, f.blurb)), h('div', { class: 'tags' }, f.tags.map(x => h('span', { class: 'badge' }, x))), h('div', { class: 'go' }, 'Open', icon('arrowR', 15))))),
    role === 'child' ? null : h('div', { class: 'card pad', style: { marginTop: '22px' } }, h('div', { class: 'h3', style: { marginBottom: '4px' } }, 'How the features connect'), h('p', { class: 'muted small', style: { marginBottom: '14px' } }, 'The map shows who; the confidence chart shows how it feels; the skills tracker builds what is missing; the journal prepares for pressure; the logs capture what the child leads and builds.'),
      h('div', { class: 'flow' }, ...[['Friendship Map', 'Who is there'], ['Confidence Chart', 'How it feels'], ['Skills Tracker', 'What to build'], ['Peer Pressure Journal', 'Staying yourself'], ['Group & Leadership Logs', 'What they contribute']].flatMap((n, i, arr) => [h('div', { class: 'node' }, h('b', null, n[0]), h('span', null, n[1])), i < arr.length - 1 ? h('div', { class: 'arrow' }, icon('arrowR', 18)) : null]))));
}
