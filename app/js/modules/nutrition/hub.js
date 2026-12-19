import { h, icon, callout } from '../../lib/dom.js';
import { today, iso, parse, diffDays } from '../../lib/dates.js';
import { MODULES } from '../registry.js';
import { reminders } from '../goal-planning/reminders.js';
import { nut, colOf } from './model.js';

export function render({ child, data, role }) {
  nut(data);
  const first = child.name.split(' ')[0], c = (k, n) => colOf(data, k, n), ms = c('growth', 'measurements').filter(x => x.date).sort((a, b) => b.date.localeCompare(a.date)), tried = c('food', 'log').filter(f => f.date).length, al = c('intolerance', 'allergens').length;
  const info = { growth: `${ms.length} measurements`, food: `${tried} foods tried`, intolerance: `${al} allergens`, lunchbox: `${c('lunchbox', 'favourites').length} favourites`, meals: `${c('meals', 'shopping').filter(s => s.status === 'Needed').length} to buy`, recipes: `${c('recipes', 'recipes').length} recipes`, supps: `${c('supps', 'active').length} active` };
  const mod = MODULES.find(m => m.id === 'nutrition'), rem = reminders(child.id).filter(r => /^#\/nutrition/.test(r.href)).slice(0, 3);
  return h('div', null,
    h('div', { class: 'hero' }, h('div', { class: 'eyebrow' }, h('i'), 'Module 7 · Nutrition & Growth Center'),
      h('h1', null, `Feeding and growing ${first}`),
      h('p', null, 'Growth charts, first foods, allergies, lunchboxes, meal plans, family recipes and supplements: the everyday decisions behind a healthy child, in one place.'),
      h('div', { class: 'hero-meta' }, [h('div', null, h('b', null, ms.length ? (ms[0].height || '·') : '·'), h('span', null, 'LATEST HEIGHT (CM)')), h('div', null, h('b', null, tried), h('span', null, 'FOODS TRIED')), h('div', null, h('b', null, c('recipes', 'recipes').length), h('span', null, 'FAMILY RECIPES'))])),
    al ? callout('red', 'alert', 'Avoid list', c('intolerance', 'allergens').filter(a => a.kind !== 'Outgrown').map(a => a.allergen).join(' · ')) : null,
    rem.length ? h('div', { class: 'stack-sm', style: { margin: '14px 0 22px' } }, rem.map(r => h('a', { href: r.href }, callout(r.tone, r.icon, r.title, r.text, h('div', { style: { alignSelf: 'center', color: 'var(--ink-2)' } }, icon('arrowR', 16)))))) : null,
    h('div', { class: 'row between', style: { margin: '18px 0 14px' } }, h('h2', { class: 'h2' }, 'Features')),
    h('div', { class: 'grid g3' }, mod.features.map(f => h('a', { class: 'card feat-card', href: `#/nutrition/${f.id}` }, h('div', { class: 'row between' }, h('div', { class: 'fc-ico', style: { background: f.color } }, icon(f.icon, 20)), h('span', { class: 'badge gold' }, info[f.id])), h('div', null, h('h3', null, f.name), h('p', { class: 'muted small', style: { marginTop: '4px' } }, f.blurb)), h('div', { class: 'tags' }, f.tags.map(x => h('span', { class: 'badge' }, x))), h('div', { class: 'go' }, 'Open', icon('arrowR', 15))))),
    h('div', { class: 'card pad', style: { marginTop: '22px' } }, h('div', { class: 'h3', style: { marginBottom: '4px' } }, 'How the features connect'), h('p', { class: 'muted small', style: { marginBottom: '14px' } }, 'Allergies flow from the Health Vault into the avoid list; recipes feed the meal planner; the planner feeds the shopping list.'),
      h('div', { class: 'flow' }, ...[['Growth & Food Intro', 'How they are developing'], ['Allergies', 'What to avoid'], ['Recipes', 'What the family eats'], ['Meal & Lunchbox Plans', 'The week ahead'], ['Supplements', 'The gaps to fill']].flatMap((n, i, arr) => [h('div', { class: 'node' }, h('b', null, n[0]), h('span', null, n[1])), i < arr.length - 1 ? h('div', { class: 'arrow' }, icon('arrowR', 18)) : null]))));
}
