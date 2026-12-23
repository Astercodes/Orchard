// Spiritual Mentors & Elders: a circle of trusted adults, a conversation timeline and a wall of the sentences that stayed.
import { h, icon, page, cols, saver, form, uid, todayISO, dm, dmy, del, empty, stars, nf, tally } from './ui.js';
import { stat, sectionCard } from '../goal-planning/common.js';
import { callout, selectEl } from '../../lib/dom.js';
import { MENTOR_ROLES } from './bank.js';
import { CHECKS, checked } from './f-community.js';

const TIERS = [['Inner circle', 'Family who guide the child'], ['Community', 'Leaders and teachers at your place of worship'], ['Wider circle', 'Friends, chaplains, counsellors']];
export function render(ctx) {
  const C = cols(ctx, 'mentors', ['profiles', 'talks', 'sentences']), P = C.profiles, T = C.talks, S = C.sentences, save = saver(ctx);
  // Older entries that kept a single sentence on the profile join the wall.
  P.forEach(p => { if (p.sentence && !S.some(s => s.text === p.sentence)) S.push({ id: uid('ss'), text: p.sentence, who: p.name, date: p.since || todayISO() }); delete p.sentence; });
  P.forEach(p => { p.tier = p.tier || (/grand|elder|family/i.test(p.role + ' ' + (p.tradition || '')) ? TIERS[0][0] : TIERS[1][0]); });
  const sections = [{ id: 'circle', label: 'My circle', group: 'Mentors', badge: P.length || null }, { id: 'talks', label: 'Conversations', badge: T.length || null }, { id: 'wall', label: 'Sentences that stayed', badge: S.length || null }];
  const who = P.map(p => p.name);
  const view = cur => {
    if (cur === 'circle') return h('div', { class: 'stack-lg' },
      callout('blue', 'users', 'One steady adult is enough', 'A child with one caring adult beyond the home does better. Name them here, and note how well you know each one.'),
      form('m-add', [{ k: 'name', label: 'Name', req: true }, { k: 'role', label: 'Role', t: 'sel', opts: MENTOR_ROLES }, { k: 'tier', label: 'Which circle', t: 'sel', opts: TIERS.map(t => t[0]) }, { k: 'teaches', label: 'What they teach or model', t: 'area' }, { k: 'noticed', label: 'What they have noticed in the child', t: 'area' }], { add: 'Add to the circle', compact: true, onAdd: d => { P.push({ id: uid('sm'), ...d, tradition: '', status: 'Active', since: todayISO(), checks: CHECKS.map(() => false) }); save(); } }),
      TIERS.map(([n, sub], ti) => { const xs = P.filter(p => p.tier === n); return sectionCard(n, sub, xs.length ? h('div', { class: 'sp-circle' }, xs.map(p => h('div', { class: 'sp-person' }, h('div', { class: 'av' }, p.name.split(' ').map(w => w[0]).slice(0, 2).join('')), h('div', { class: 'strong' }, p.name), h('div', { class: 'tiny muted' }, p.role), p.teaches ? h('div', { class: 'small', style: { margin: '8px 0' } }, p.teaches) : null, p.noticed ? h('div', { class: 'tiny muted' }, 'Noticed: ' + p.noticed) : null, h('div', { style: { marginTop: '8px' } }, h('span', { class: 'badge ' + (checked(p) >= 3 || p.tier === TIERS[0][0] ? 'green' : 'gold') }, p.tier === TIERS[0][0] ? 'Family' : `${checked(p)}/5 checked`)), h('div', null, h('button', { class: 'pill-btn', onclick: () => { p.tier = TIERS[(ti + 1) % 3][0]; save(); } }, 'Move circle'), del(p.name, () => { P.splice(P.indexOf(p), 1); save(); }))))) : h('div', { class: 'muted small' }, 'No one here yet.')); }));
    if (cur === 'talks') { const d = { mentor: who[0] || '', date: todayISO(), topic: '', took: '' };
      return h('div', { class: 'stack-lg' }, form('t-add', [{ k: 'mentor', label: 'With whom', t: 'sel', opts: who.length ? who : ['(add a mentor first)'] }, { k: 'date', label: 'Date', t: 'date', def: todayISO }, { k: 'topic', label: 'Topic', req: true }, { k: 'took', label: 'What the child took away', t: 'area' }], { add: 'Record the conversation', compact: true, onAdd: x => { T.push({ id: uid('st'), ...x, where: 'At a gathering', follow: '', helpful: 4 }); save(); } }),
        T.length ? h('div', { class: 'stack', style: { borderLeft: '3px solid #F5781E', paddingLeft: '18px', marginLeft: '6px' } }, [...T].sort((a, b) => b.date.localeCompare(a.date)).map(x => h('div', { class: 'card pad stack-sm' }, h('div', { class: 'row between' }, h('div', null, h('div', { class: 'strong' }, `${x.mentor}: ${x.topic}`), h('div', { class: 'tiny muted' }, dmy(x.date))), stars(nf(x.helpful), v => { x.helpful = v; save(); })), x.took ? h('div', { class: 'small' }, x.took) : null, x.follow ? h('div', { class: 'small muted' }, 'To follow up: ' + x.follow) : null, del(x.topic, () => { T.splice(T.indexOf(x), 1); save(); })))) : empty('message', 'No conversations yet', 'After a talk with a mentor, write what stayed with the child.'));
    }
    return h('div', { class: 'stack-lg' }, form('s-add', [{ k: 'text', label: 'The sentence, as the child remembers it', t: 'area', req: true }, { k: 'who', label: 'Who said it', t: 'sel', opts: who.length ? who : ['Someone I trust'] }], { add: 'Pin to the wall', onAdd: d => { S.push({ id: uid('ss'), ...d, date: todayISO() }); save(); } }),
      S.length ? h('div', { class: 'grid g2' }, [...S].reverse().map(s => h('div', { class: 'stack-sm' }, h('blockquote', { class: 'sp-quote' }, h('div', { style: { fontSize: '18px' } }, '“' + s.text + '”'), h('cite', null, `${s.who} · ${dm(s.date)}`)), del(s.text.slice(0, 30), () => { S.splice(S.indexOf(s), 1); save(); })))) : empty('star', 'The wall is empty', 'Sentences that changed something are worth keeping word for word.'));
  };
  return page(ctx, 'mentors', { eyebrow: 'Mentors and Elders', title: 'Spiritual Mentors & Elders', sub: 'The grandparents, leaders and teachers who guide your child. See the circle at a glance, remember the conversations and keep the sentences word for word.', sections, view });
}
