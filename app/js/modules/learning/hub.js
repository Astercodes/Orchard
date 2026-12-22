import { h, icon, callout } from '../../lib/dom.js';
import { today, diffDays, parse } from '../../lib/dates.js';
import { MODULES } from '../registry.js';
import { signedIn, learningOverview } from '../../lib/cloud.js';
import { reminders } from '../goal-planning/reminders.js';
import { learn, DOMAINS, domain, suggestTop3, booksOf, readStats, enrichStats, perfStats, showDays, mentorFlags } from './model.js';

export function render({ child, data, role }) {
  const l = learn(data), y = new Date().getFullYear(), first = child.name.split(' ')[0], rs = readStats(booksOf(l, y)), es = enrichStats(l.enrich.filter(i => i.date.startsWith(y))), ps = perfStats(l);
  const iv = [...l.interest].sort((a, b) => b.year - a.year)[0], top = iv ? (iv.top.filter(t => t.d).map(t => t.d).length ? iv.top.filter(t => t.d).map(t => t.d) : suggestTop3(iv)).map(domain).filter(Boolean) : [];
  const nextShow = l.shows.map(s => ({ s, d: showDays(s) })).filter(x => x.d >= 0).sort((a, b) => a.d - b.d)[0];
  const mod = MODULES.find(m => m.id === 'learning'), rem = reminders(child.id).filter(r => /^#\/learning/.test(r.href)).slice(0, 3), feats = mod.features.filter(f => role !== 'child' || f.childOk);
  // Totals worked out by the server from the Learning tables in the cloud account.
  const srv = h('div');
  if (signedIn() && role !== 'child') learningOverview(child.id).then(o => {
    const yb = o.reading.find(r => r.year === y), hrs = o.enrichment.reduce((a, e) => a + Number(e.hours || 0), 0), jn = o.journals.reduce((a, e) => a + e.entries, 0);
    if (!o.reading.length && !hrs && !jn) return;
    const dn = id => (domain(id) || { name: id }).name;
    srv.append(h('div', { class: 'card pad', style: { marginBottom: '18px' } }, h('div', { class: 'row between' }, h('div', { class: 'h3' }, 'Totals from your cloud account'), h('span', { class: 'badge green' }, 'Calculated on the server')),
      h('div', { class: 'grid g4', style: { marginTop: '10px' } }, [[yb ? yb.books : 0, `books finished in ${y}`], [Math.round(hrs * 10) / 10, 'enrichment hours, all time'], [jn, 'journal entries'], [o.topInterests[0] ? dn(o.topInterests[0].domain) : '·', 'strongest interest']].map(([b, lab]) => h('div', null, h('div', { class: 'strong', style: { fontSize: '22px' } }, b), h('div', { class: 'muted small' }, lab))))));
  }).catch(() => {});
  const jc = (k, c) => ((l.journals || {})[k] || { cols: {} }).cols[c] || [], info = { readlevel: `${jc('readlevel', 'levels').filter(x => x.status === 'Mastered').length} levels mastered`, style: jc('style', 'assess').length ? 'Profile ready' : 'Not assessed', awards: `${jc('awards', 'awards').length} awards`, interest: iv ? `${iv.year}: ${top[0] ? top[0].name : 'in progress'}` : 'Not started', reading: `${rs.n} books in ${y}`, enrichment: `${es.n} activities, ${es.h}h`, mentors: `${l.mentors.filter(m => m.status === 'active').length} active mentors`, performance: `${ps.n} events, ${ps.pbs} PBs`, book: `${((l.journals||{}).book||{cols:{entries:[]}}).cols.entries.length} entries`, week: `${(((l.journals||{}).week||{cols:{entries:[]}}).cols.entries).length} weeks`, vocab: `${(((l.journals||{}).vocab||{cols:{words:[]}}).cols.words).length} words`, debate: `${(((l.journals||{}).debate||{cols:{entries:[]}}).cols.entries).length} topics`, docs: `${(((l.journals||{}).docs||{cols:{viewing:[]}}).cols.viewing).length} watched`, podcast: `${(((l.journals||{}).podcast||{cols:{episodes:[]}}).cols.episodes).length} episodes`, dive: `${(((l.journals||{}).dive||{cols:{dives:[]}}).cols.dives).length} deep dives`, gk: `${(((l.journals||{}).gk||{cols:{scores:[]}}).cols.scores).length} quizzes`, showcase: nextShow ? `${nextShow.d} days to ${nextShow.s.name}` : 'Nothing planned' };
  return h('div', null,
    h('div', { class: 'hero' }, h('div', { class: 'eyebrow' }, h('i'), 'Module 3 · Knowledge & Learning OS'),
      h('h1', null, role === 'child' ? 'Everything you read, learn and discover.' : `What is ${first} learning?`),
      h('p', null, role === 'child' ? 'Log every book you finish and every museum, course and project that taught you something outside school.' : 'Reading, enrichment, vocabulary and curiosity projects, the intellectual life beyond the curriculum, kept as a record that grows with your child.'),
      h('div', { class: 'hero-meta' }, role === 'child' ? [h('div', null, h('b', null, rs.n), h('span', null, `BOOKS IN ${y}`)), h('div', null, h('b', null, es.n), h('span', null, 'ACTIVITIES'))] : [h('div', null, h('b', null, rs.n), h('span', null, `BOOKS IN ${y}`)), h('div', null, h('b', null, es.h), h('span', null, 'ENRICHMENT HOURS')), h('div', null, h('b', null, jc('vocab', 'words').length), h('span', null, 'WORDS LEARNED')), h('div', null, h('b', null, jc('week', 'entries').length), h('span', null, 'WEEKLY REFLECTIONS'))])),
    rem.length ? h('div', { class: 'stack-sm', style: { marginBottom: '22px' } }, rem.map(r => h('a', { href: r.href }, callout(r.tone, r.icon, r.title, r.text, h('div', { style: { alignSelf: 'center', color: 'var(--ink-2)' } }, icon('arrowR', 16)))))) : null,
    role === 'child' ? null : h('a', { href: '#/talents', style: { display: 'block', marginBottom: '18px', textDecoration: 'none', color: 'inherit' } }, callout('blue', 'compass', 'Interests, coaches and performances now live in Talents & Interests', 'One home for each feature, so nothing is recorded twice.', h('div', { style: { alignSelf: 'center' } }, 'Open Talents & Interests'))),
    srv,
    h('div', { class: 'row between', style: { marginBottom: '14px' } }, h('h2', { class: 'h2' }, 'Features')),
    h('div', { class: 'grid g3' }, feats.map(f => h('a', { class: 'card feat-card', href: `#/learning/${f.id}` }, h('div', { class: 'row between' }, h('div', { class: 'fc-ico', style: { background: f.color } }, icon(f.icon, 20)), h('span', { class: 'badge gold' }, info[f.id])), h('div', null, h('h3', null, f.name), h('p', { class: 'muted small', style: { marginTop: '4px' } }, f.blurb)), h('div', { class: 'tags' }, f.tags.map(x => h('span', { class: 'badge' }, x))), h('div', { class: 'go' }, 'Open', icon('arrowR', 15))))),
    role === 'child' ? null : h('div', { class: 'card pad', style: { marginTop: '22px' } }, h('div', { class: 'h3', style: { marginBottom: '4px' } }, 'How the features connect'), h('p', { class: 'muted small', style: { marginBottom: '14px' } }, 'Discovery points enrichment; enrichment builds skills; performance tests them; mentors develop them.'),
      h('div', { class: 'flow' }, ...[['Interest Inventory', 'What the child is drawn to'], ['Reading and Enrichment', 'Feeding that curiosity'], ['Mentors and Coaches', 'The people who develop it'], ['Showcase Planner', 'Preparing to perform'], ['Performance Record', 'Learning from every event']].flatMap((n, i, arr) => [h('div', { class: 'node' }, h('b', null, n[0]), h('span', null, n[1])), i < arr.length - 1 ? h('div', { class: 'arrow' }, icon('arrowR', 18)) : null]))));
}
