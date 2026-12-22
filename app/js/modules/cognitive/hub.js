import { h, icon, callout } from '../../lib/dom.js';
import { today, iso, parse } from '../../lib/dates.js';
import { MODULES } from '../registry.js';
import { signedIn, cognitiveOverview } from '../../lib/cloud.js';
import { reminders } from '../goal-planning/reminders.js';
import { cog } from './model.js';
import { MATHS } from './bank.js';
import { dueChecks } from './journals3.js';

export function render({ child, data, role }) {
  const c = cog(data), J = c.journals, first = child.name.split(' ')[0], col = (k, n) => ((J[k] || { cols: {} }).cols[n]) || [], ym = iso(today()).slice(0, 7), bd = Object.values(c.brain.done[ym] || {}).filter(x => x.done).length;
  const mastered = Object.values(c.maths.c).filter(x => x.s === 'Mastered').length, total = MATHS.reduce((t, m) => t + m[2].length, 0);
  const info = { brain: `${bd} done this month`, curiosity: `${col('curiosity', 'entries').length} questions`, science: `${col('science', 'experiments').length} experiments`, problem: `${col('problem', 'log').length} problems`, creative: `${col('creative', 'projects').length} projects`, maths: `${mastered}/${total} mastered`, memory: `${dueChecks(col('memory', 'sessions')).length} checks due`, ctread: `${col('ctread', 'log').length} books analysed` };
  // Totals worked out by the server from the Cognitive tables in the cloud account.
  const srv = h('div');
  if (signedIn() && role !== 'child') cognitiveOverview(child.id).then(o => {
    const days = o.brain.reduce((a, m) => a + m.done, 0), mastered = o.maths.Mastered || 0, en = o.journals.reduce((a, j) => a + j.entries, 0);
    if (!days && !en && !mastered) return;
    srv.append(h('div', { class: 'card pad', style: { marginBottom: '18px' } }, h('div', { class: 'row between' }, h('div', { class: 'h3' }, 'Totals from your cloud account'), h('span', { class: 'badge green' }, 'Calculated on the server')),
      h('div', { class: 'grid g4', style: { marginTop: '10px' } }, [[days, 'brain challenges done'], [mastered, 'maths concepts mastered'], [o.memory.retention != null ? o.memory.retention + '/5' : '·', `retention across ${o.memory.sessions} memory sessions`], [en, 'journal entries']].map(([b, lab]) => h('div', null, h('div', { class: 'strong', style: { fontSize: '22px' } }, b), h('div', { class: 'muted small' }, lab))))));
  }).catch(() => {});
  const mod = MODULES.find(m => m.id === 'cognitive'), rem = reminders(child.id).filter(r => /^#\/cognitive/.test(r.href)).slice(0, 3), feats = mod.features.filter(f => role !== 'child' || f.childOk);
  return h('div', null,
    h('div', { class: 'hero' }, h('div', { class: 'eyebrow' }, h('i'), 'Module 4 · Cognitive Growth Lab'),
      h('h1', null, role === 'child' ? 'Ask. Test. Make. Remember.' : `How is ${first} learning to think?`),
      h('p', null, role === 'child' ? 'Your daily brain challenge, your questions, your experiments and the things you make.' : 'Curiosity, creativity, memory, problem-solving and scientific reasoning: the thinking skills that sit underneath every subject.'),
      h('div', { class: 'hero-meta' }, [h('div', null, h('b', null, bd), h('span', null, 'CHALLENGES THIS MONTH')), h('div', null, h('b', null, col('curiosity', 'entries').length), h('span', null, 'QUESTIONS ASKED')), h('div', null, h('b', null, col('science', 'experiments').length), h('span', null, 'EXPERIMENTS'))])),
    rem.length ? h('div', { class: 'stack-sm', style: { marginBottom: '22px' } }, rem.map(r => h('a', { href: r.href }, callout(r.tone, r.icon, r.title, r.text, h('div', { style: { alignSelf: 'center', color: 'var(--ink-2)' } }, icon('arrowR', 16)))))) : null,
    srv,
    h('div', { class: 'row between', style: { marginBottom: '14px' } }, h('h2', { class: 'h2' }, 'Features')),
    h('div', { class: 'grid g3' }, feats.map(f => h('a', { class: 'card feat-card', href: `#/cognitive/${f.id}` }, h('div', { class: 'row between' }, h('div', { class: 'fc-ico', style: { background: f.color } }, icon(f.icon, 20)), h('span', { class: 'badge gold' }, info[f.id])), h('div', null, h('h3', null, f.name), h('p', { class: 'muted small', style: { marginTop: '4px' } }, f.blurb)), h('div', { class: 'tags' }, f.tags.map(x => h('span', { class: 'badge' }, x))), h('div', { class: 'go' }, 'Open', icon('arrowR', 15))))),
    role === 'child' ? null : h('div', { class: 'card pad', style: { marginTop: '22px' } }, h('div', { class: 'h3', style: { marginBottom: '4px' } }, 'How the features connect'), h('p', { class: 'muted small', style: { marginBottom: '14px' } }, 'Daily practice builds the skills; questions and experiments use them; problems and projects test them; memory and the maths map keep them.'),
      h('div', { class: 'flow' }, ...[['Brain Challenge', 'A daily workout'], ['Curiosity & Science', 'Asking and testing'], ['Problems & Creativity', 'Applying and making'], ['Memory & Maths Map', 'Keeping and securing'], ['Reading & Critical Thinking', 'Arguing back']].flatMap((n, i, arr) => [h('div', { class: 'node' }, h('b', null, n[0]), h('span', null, n[1])), i < arr.length - 1 ? h('div', { class: 'arrow' }, icon('arrowR', 18)) : null]))));
}
