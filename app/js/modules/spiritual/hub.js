import { h, icon, callout } from '../../lib/dom.js';
import { today, parse, diffDays, iso } from '../../lib/dates.js';
import { MODULES } from '../registry.js';
import { reminders } from '../goal-planning/reminders.js';
import { spi, colOf } from './model.js';
import { signedIn, spiritualOverview } from '../../lib/cloud.js';

const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export function render({ child, data, role }) {
  spi(data);
  const first = child.name.split(' ')[0], c = (k, n) => colOf(data, k, n);
  const dates = new Set(c('practice', 'log').map(x => x.date)); let streak = 0, d0 = today(); if (!dates.has(iso(d0))) d0 = new Date(d0.getTime() - 864e5); while (dates.has(iso(d0))) { streak++; d0 = new Date(d0.getTime() - 864e5); }
  const info = { questions: pl(c('questions', 'questions').length, 'question'), practice: pl(c('practice', 'log').length, 'session'), bible: pl(c('bible', 'memory').length, 'passage') + ' · ' + new Set(c('bible', 'log').map(x => x.book + x.chapter)).size + ' chapters read', community: pl(c('community', 'gatherings').length, 'gathering'), rites: pl(c('rites', 'rites').length + c('rites', 'festivals').length, 'plan'), mentors: pl(c('mentors', 'profiles').length, 'mentor'), wonder: pl(c('wonder', 'awe').length, 'moment'), family: pl(c('family', 'rituals').length, 'ritual'), hard: pl(c('hard', 'doubts').length + c('hard', 'loss').length, 'note') };
  // Totals worked out by the server from the Spiritual Development tables in the cloud account.
  const srv = h('div');
  if (signedIn() && role !== 'child') spiritualOverview(child.id).then(o => {
    if (!o.questions.total && !o.bible.passages && !o.bible.chaptersRead && !o.practice.sessions && !o.gatherings.total && !o.rites.total && !o.giving.count) return;
    srv.append(h('div', { class: 'card pad', style: { marginBottom: '18px' } }, h('div', { class: 'row between' }, h('div', { class: 'h3' }, 'Totals from your cloud account'), h('span', { class: 'badge green' }, 'Calculated on the server')),
      h('div', { class: 'grid', style: { marginTop: '10px', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' } }, [[`${o.questions.open} / ${o.questions.total}`, 'big questions still open'], [`${o.bible.chaptersRead} / 1189`, `Bible chapters read · ${o.bible.memorised} of ${o.bible.passages} passages memorised`], [o.practice.minutes30, `minutes of practice in 30 days · ${o.practice.sessions} sessions in all`], [o.gatherings.last90, `community gatherings in 90 days · ${o.gatherings.total} in all`], [`£${Math.round(o.giving.thisYear).toLocaleString('en-GB')}`, `given this year · ${o.giving.count} gifts or acts${o.rites.next ? ` · next rite or festival ${o.rites.next}` : ''}`]].map(([n, l]) => h('div', null, h('div', { class: 'h2' }, String(n)), h('div', { class: 'muted small' }, l))))));
  }).catch(() => {});
  const mod = MODULES.find(m => m.id === 'spiritual'), rem = reminders(child.id).filter(r => /^#\/spiritual/.test(r.href)).slice(0, 3), feats = mod.features.filter(f => role !== 'child' || f.childOk);
  return h('div', null,
    h('div', { class: 'hero' }, h('div', { class: 'eyebrow' }, h('i'), 'Module 15 · Spiritual Development'),
      h('h1', null, role === 'child' ? 'Wonder, questions and quiet.' : `${first}'s spiritual development`),
      h('p', null, role === 'child' ? 'Ask the big questions, notice what amazes you, and keep a record of what you are learning to believe.' : 'Tend the inner life of your child whatever your tradition, or none: the questions they ask, the practices they keep, the community they belong to and the values they live by.'),
      h('div', { class: 'hero-meta' }, [h('div', null, h('b', null, c('questions', 'questions').length), h('span', null, 'BIG QUESTIONS')), h('div', null, h('b', null, streak), h('span', null, 'DAY PRACTICE STREAK')), h('div', null, h('b', null, c('wonder', 'awe').length), h('span', null, 'MOMENTS OF WONDER'))])),
    rem.length ? h('div', { class: 'stack-sm', style: { marginBottom: '22px' } }, rem.map(r => h('a', { href: r.href }, callout(r.tone, r.icon, r.title, r.text, h('div', { style: { alignSelf: 'center', color: 'var(--ink-2)' } }, icon('arrowR', 16)))))) : null,
    role === 'child' ? null : h('a', { href: '#/character', style: { display: 'block', marginBottom: '18px', textDecoration: 'none', color: 'inherit' } }, callout('blue', 'heart', 'Virtues, gratitude and service live in Character & Values', 'This module covers the inner and spiritual side. The daily virtue practice stays there, so nothing is recorded twice.', h('div', { style: { alignSelf: 'center' } }, 'Open Character & Values'))),
    srv,
    h('div', { class: 'row between', style: { marginBottom: '14px' } }, h('h2', { class: 'h2' }, 'Features')),
    h('div', { class: 'grid g3' }, feats.map(f => h('a', { class: 'card feat-card', href: `#/spiritual/${f.id}` }, h('div', { class: 'row between' }, h('div', { class: 'fc-ico', style: { background: f.color } }, icon(f.icon, 20)), h('span', { class: 'badge gold' }, info[f.id])), h('div', null, h('h3', null, f.name), h('p', { class: 'muted small', style: { marginTop: '4px' } }, f.blurb))))),
    role === 'child' ? null : h('div', { class: 'card pad', style: { marginTop: '22px' } }, h('div', { class: 'h3', style: { marginBottom: '4px' } }, 'How the features connect'), h('p', { class: 'muted small', style: { marginBottom: '14px' } }, 'Questions and wonder open the door. Practice, texts and community give a way in. Mentors and rituals carry it through hard seasons, and the record shows the child\'s own beliefs taking shape.'),
      h('div', { class: 'flow' }, ...[['Wonder and questions', 'What stirs them'], ['Practice and the Bible', 'What they do and read'], ['Community and mentors', 'Who walks with them'], ['Rites and rituals', 'How it is marked'], ['Their own beliefs', 'What they come to hold']].flatMap((x, i, arr) => [h('div', { class: 'node' }, h('b', null, x[0]), h('span', null, x[1])), i < arr.length - 1 ? h('div', { class: 'arrow' }, icon('arrowR', 18)) : null]))));
}
