import { h, icon, pageHead } from '../lib/dom.js';
import { MODULES } from './registry.js';

export function render({ child, go }) {
  const first = child.name.split(' ')[0];
  return h('div', null,
    h('div', { class: 'hero' }, h('div', { class: 'eyebrow' }, h('i'), 'ORCHARD parent portal'), h('h1', null, `Raising ${first} with intention.`),
      h('p', null, 'Thirteen operating modules, ten life areas, one whole-child record. We are building the platform one module at a time, starting with the planning backbone.'),
      h('div', { class: 'hero-meta' }, h('div', null, h('b', null, '13'), h('span', null, 'MODULES')), h('div', null, h('b', null, '10'), h('span', null, 'LIFE AREAS')), h('div', null, h('b', null, String(MODULES.reduce((t, m) => t + m.features.length, 0))), h('span', null, 'FEATURES LIVE')))),
    h('div', { class: 'row between', style: { marginBottom: '14px' } }, h('h2', { class: 'h2' }, 'Modules')),
    h('div', { class: 'grid g3' }, MODULES.map(m => {
      const el = h(m.live ? 'a' : 'div', { class: 'card mod-card ' + (m.live ? 'live feat-card' : 'off'), href: m.live ? '#/' + m.id : null },
        h('div', { class: 'mod-num' }, m.n),
        h('div', { class: 'grow' }, h('div', { class: 'row between' }, h('h3', { class: 'h3' }, m.name), m.live ? h('span', { class: 'badge gold' }, 'Live') : h('span', { class: 'badge' }, 'Planned')),
          h('p', { class: 'muted small', style: { marginTop: '6px' } }, m.live ? m.blurb : 'Built next, feature by feature.'),
          m.live ? h('div', { class: 'tags', style: { marginTop: '10px' } }, m.features.map(f => h('span', { class: 'badge' }, f.name))) : null));
      return el;
    })));
}
