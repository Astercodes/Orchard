import { h, icon } from '../../lib/dom.js';
import { AREA } from '../../data/areas.js';

export const areaIcon = (id, size = 16, cls = '') => h('div', { class: 'area-ico ' + cls, style: { background: AREA[id].color } }, icon(AREA[id].icon, size));
export const areaDot = id => h('span', { class: 'dot-area', style: { background: AREA[id].color } });

// Left stepper + content layout used by every multi-section feature.
export function featureLayout({ base, steps, current, content }) {
  const out = []; let lastGroup = null;
  steps.forEach(s => {
    if (s.group && s.group !== lastGroup) { out.push(h('div', { class: 'step-label' }, s.group)); lastGroup = s.group; }
    const st = s.state;
    const mark = st === 'done' ? h('span', { class: 'st done' }, icon('check', 11)) : typeof st === 'number' && st > 0 ? h('span', { class: 'st part', style: { '--p': st + '%' } }) : h('span', { class: 'st' });
    out.push(h('a', { href: `#/${base}/${s.id}`, class: s.id === current ? 'on' : '' }, mark, s.label, s.badge ? h('span', { class: 'badge', style: { marginLeft: 'auto' } }, s.badge) : null));
  });
  return h('div', { class: 'feature' }, h('nav', { class: 'stepper' }, out), h('div', { class: 'stack-lg', style: { minWidth: 0 } }, content));
}
export const statusTone = { complete: 'green', progress: 'amber', missed: 'red', notstarted: 'grey' };
export const stat = (k, v, d, ic) => h('div', { class: 'card stat' }, h('div', { class: 'k' }, ic ? icon(ic, 15) : null, k), h('div', { class: 'v' }, v), d ? h('div', { class: 'd' }, d) : null);
export const sectionCard = (title, sub, body, right) => h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('div', { class: 'grow' }, h('h3', null, title), sub ? h('div', { class: 'sub' }, sub) : null), right || null), h('div', { style: { padding: '18px 20px' } }, body));
export const readonlyNote = (name, text) => h('div', { class: 'readonly-banner' }, icon('eye', 16), text || `Read-only view. This belongs to ${name}, so only they edit it.`);
