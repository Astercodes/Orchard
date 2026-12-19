import { h, icon, callout } from '../../lib/dom.js';
import { MODULES } from '../registry.js';
import { reminders } from '../goal-planning/reminders.js';
import { fin, colOf, gbp } from './model.js';

export function render({ child, data, role }) {
  fin(data);
  const first = child.name.split(' ')[0], c = (k, n) => colOf(data, k, n), J = data.finance.journals, W = c('allowance', 'weeks'), n = x => +x || 0;
  const saved = W.reduce((s, w) => s + n(w.save), 0), goals = c('savings', 'goals'), done = goals.filter(g => g.status === 'Completed').length, profit = c('hustle', 'log').reduce((s, x) => s + n(x.revenue) - n(x.costs), 0), inv = Object.values((J.invest || {}).c || {}).filter(x => x.done).length;
  const info = { allowance: `${W.length} weeks`, savings: `${goals.length} goals`, hustle: `${gbp(profit)} profit`, fund: 'Parent only', invest: `${inv} of 12`, wants: `${c('wants', 'audit').length} audited`, career: `${Object.keys((J.career || {}).w || {}).length} worksheets` };
  const mod = MODULES.find(m => m.id === 'finance'), rem = reminders(child.id).filter(r => /^#\/finance/.test(r.href)).slice(0, 3), feats = mod.features.filter(f => role !== 'child' || f.childOk);
  return h('div', null,
    h('div', { class: 'hero' }, h('div', { class: 'eyebrow' }, h('i'), 'Module 10 · Financial Literacy & Future Planning OS'),
      h('h1', null, role === 'child' ? 'Your money, your future.' : `${first}'s money and future`),
      h('p', null, role === 'child' ? 'Split every pound on purpose, save for what you want, earn your own, learn how investing works and explore what you might become.' : 'Allowance, saving, earning, investing, needs and wants, the long-term fund and the careers a child might choose. Money habits formed early are the hardest to change later.'),
      h('div', { class: 'hero-meta' }, [h('div', null, h('b', null, gbp(saved)), h('span', null, 'SAVED')), h('div', null, h('b', null, done), h('span', null, 'GOALS REACHED')), h('div', null, h('b', null, inv), h('span', null, 'INVESTING CONCEPTS'))])),
    rem.length ? h('div', { class: 'stack-sm', style: { marginBottom: '22px' } }, rem.map(r => h('a', { href: r.href }, callout(r.tone, r.icon, r.title, r.text, h('div', { style: { alignSelf: 'center', color: 'var(--ink-2)' } }, icon('arrowR', 16)))))) : null,
    h('div', { class: 'row between', style: { marginBottom: '14px' } }, h('h2', { class: 'h2' }, 'Features')),
    h('div', { class: 'grid g3' }, feats.map(f => h('a', { class: 'card feat-card', href: `#/finance/${f.id}` }, h('div', { class: 'row between' }, h('div', { class: 'fc-ico', style: { background: f.color } }, icon(f.icon, 20)), h('span', { class: 'badge gold' }, info[f.id])), h('div', null, h('h3', null, f.name), h('p', { class: 'muted small', style: { marginTop: '4px' } }, f.blurb)), h('div', { class: 'tags' }, f.tags.map(x => h('span', { class: 'badge' }, x))), h('div', { class: 'go' }, 'Open', icon('arrowR', 15))))),
    role === 'child' ? null : h('div', { class: 'card pad', style: { marginTop: '22px' } }, h('div', { class: 'h3', style: { marginBottom: '4px' } }, 'How the features connect'), h('p', { class: 'muted small', style: { marginBottom: '14px' } }, 'Allowance teaches the four jars; goals give saving a purpose; the side hustle adds earning; wants and needs build judgement; investing explains growth; the fund and career worksheet look decades ahead.'),
      h('div', { class: 'flow' }, ...[['Allowance', 'Earn, save, give, spend'], ['Savings goals', 'Saving with a purpose'], ['Side hustle', 'Earning'], ['Wants & needs', 'Judgement'], ['Investing', 'How money grows'], ['Fund & career', 'The long view']].flatMap((x, i, arr) => [h('div', { class: 'node' }, h('b', null, x[0]), h('span', null, x[1])), i < arr.length - 1 ? h('div', { class: 'arrow' }, icon('arrowR', 18)) : null]))));
}
