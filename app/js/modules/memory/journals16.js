// Memory & Legacy Vault: Favourite Things at Every Age, Milestone Letters from Parent, Legacy Letter.
import { h, icon, callout, field, bindText } from '../../lib/dom.js';
import { today, iso, parse, fmt, diffDays } from '../../lib/dates.js';
import { stat, sectionCard } from '../goal-planning/common.js';
import { CFG, H } from '../learning/journals.js';
import { FAV_CATS, FAV_AGES, FAV_RULES, FAV_PATTERNS, MS_PARTS, MS_STATUS, MILESTONES, LEGACY, LEGACY_RULES, LEGACY_SOURCES } from './bank.js';
const { T, A, D, N, S } = H;
const MC = { mod: 'memory' };
const dt = x => x ? fmt(parse(x), { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const ageNow = c => c && c.dob ? Math.floor((today() - parse(c.dob)) / 3.156e10) : null;
const AGES = Object.keys(FAV_AGES);
const bar = (pct, color) => h('div', { style: { background: '#F1F2F5', borderRadius: '8px', height: '10px', overflow: 'hidden' } }, h('div', { style: { width: Math.min(100, Math.max(0, pct)) + '%', height: '100%', background: color || 'var(--grad)', borderRadius: '8px' } }));
const rules = rows => h('div', { class: 'stack-sm' }, rows.map(p => h('div', { class: 'enrich-row' }, h('div', { class: 'grow' }, h('div', { class: 'strong' }, p[0]), h('div', { class: 'muted small' }, p[1])))));

// ---------- Favourite Things at Every Age ----------
CFG.favourites = { ...MC, title: 'Favourite Things at Every Age', eyebrow: 'Favourite Things', sub: 'One page a year, from age 2 to 18, on or near the birthday. Twenty small answers and one surprise: the most honest portrait of a childhood you will ever own.', childOk: true,
  cols: { years: { label: 'The years', add: 'Capture this year', title: x => `Age ${x.age}: ${FAV_AGES[x.age] || ''}`, meta: x => (x.surprise || '').slice(0, 120) || `Completed ${dt(x.date)} by ${x.by}`,
    fields: [S('age', 'Age', AGES), D('date', 'Date completed'), S('by', 'Completed by', ['Parent', 'Child with parent', 'Child alone']), A('surprise', 'One thing they loved this year that surprised me', { hint: 'The most important box on the page. Be specific.' }), ...FAV_CATS.map(c => T(c[0], c[1])), A('extra', 'Anything else worth capturing about being this age')] } },
  overview: (ctx, X) => { const Y = X.cols.years, got = new Set(Y.map(y => String(y.age))), a = ageNow(ctx.child), next = a != null && a >= 2 && a <= 18 && !got.has(String(a)) ? a : null, last = [...Y].sort((p, q) => q.age - p.age)[0];
    return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g4' }, stat('Years captured', Y.length, 'of 17 (ages 2 to 18)', 'star'), stat('Latest age', last ? last.age : '·', last ? FAV_AGES[last.age] : 'Nothing yet', 'heart'), stat('Answers filled', Y.reduce((s, y) => s + FAV_CATS.filter(c => (y[c[0]] || '').trim()).length, 0), 'of 20 per year', 'check'), stat('Surprises noted', Y.filter(y => (y.surprise || '').trim()).length, 'the most important box', 'sparkles')),
      next != null ? callout('gold', 'gift', `Age ${next}: ${FAV_AGES[next]}`, 'Not captured yet. Do it within a week of the birthday.', h('a', { class: 'btn sm', href: '#/memory/favourites/years', style: { alignSelf: 'center' } }, 'Capture it')) : null,
      sectionCard('The 17 years', 'Filled tiles are captured', h('div', { class: 'grid g4' }, AGES.map(g => { const y = Y.find(z => String(z.age) === g); return h('a', { class: 'card pad', href: '#/memory/favourites/years', style: { opacity: y ? 1 : 0.55, textAlign: 'center' } }, h('div', { class: 'strong', style: { fontSize: '22px' } }, g), h('div', { class: 'tiny muted' }, FAV_AGES[g]), y ? h('div', { class: 'badge green', style: { marginTop: '6px' } }, 'Captured') : h('div', { class: 'badge', style: { marginTop: '6px' } }, 'Open')); }))),
      sectionCard('How to use it', null, rules(FAV_RULES)));
  },
  views: {
    compare: { label: 'Compare a favourite', fn: (ctx, X) => { const st = ctx.store.state.settings, k = st.favCat || 'food', Y = [...X.cols.years].sort((a, b) => a.age - b.age), c = FAV_CATS.find(z => z[0] === k) || FAV_CATS[0];
      return h('div', { class: 'stack-lg' }, callout('blue', 'eye', 'Watch one favourite change across the years', 'Pick a category and read the answers in order. The pattern is the point.'),
        sectionCard(c[1], 'Across every captured age', h('div', { class: 'stack' }, h('div', { class: 'row wrap' }, FAV_CATS.map(z => h('button', { class: 'pill-btn' + (z[0] === k ? ' on' : ''), onclick: () => { st.favCat = z[0]; ctx.store.save(); ctx.rerender(); } }, z[1].replace('Favourite ', '')))), Y.length ? h('div', { class: 'stack-sm' }, Y.map(y => h('div', { class: 'enrich-row' }, h('span', { class: 'badge gold' }, 'Age ' + y.age), h('div', { class: 'grow' }, y[k] || h('span', { class: 'muted' }, 'Blank'))))) : h('p', { class: 'muted' }, 'Capture a year first.')))); } },
    patterns: { label: 'Patterns across the years', only: 'parent', fn: (ctx, X) => { const P = X.pat || (X.pat = {}); return h('div', { class: 'stack-lg' }, callout('gold', 'sparkles', 'Write this page last', 'Read every year in order first, then answer these. It becomes the cover page of the childhood record.'), sectionCard('Patterns', null, h('div', { class: 'stack' }, FAV_PATTERNS.map(p => field(p[1], bindText(P, p[0], { rows: 3 })))))); } },
  } };

// ---------- Milestone Letters from Parent ----------
const msKey = m => `${m[0]}. ${m[1]}`;
const msNo = x => parseInt(x.ms, 10);
CFG.milestones = { ...MC, title: 'Milestone Letters from Parent', eyebrow: 'Milestone Letters', sub: 'Twenty-five letters, written within 48 hours of the moment, sealed and given on the right day. Parent-only until delivery.', childOk: false,
  cols: { letters: { label: 'Letters', add: 'Write a milestone letter', title: x => x.ms, meta: x => `${x.status} · written ${dt(x.date)}${x.give ? ' · give: ' + x.give : ''}`, status: 'status', done: 'Delivered',
    fields: [S('ms', 'Milestone', MILESTONES.map(msKey)), S('status', 'Status', MS_STATUS, { def: 'Draft' }), D('date', 'Date written'), N('age', "Child's age when written"), ...MS_PARTS.map(p => A(p[0], p[1], { hint: p[2] })), T('give', 'Deliver this letter (when)')] } },
  overview: (ctx, X) => { const L = X.cols.letters, by = n => L.find(l => msNo(l) === n), written = MILESTONES.filter(m => by(m[0])).length, sealed = L.filter(l => l.status === 'Sealed').length, delivered = L.filter(l => l.status === 'Delivered').length;
    return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g4' }, stat('Letters written', written, 'of 25 milestones', 'mail'), stat('Sealed', sealed, 'waiting for the day', 'lock'), stat('Delivered', delivered, 'already read', 'gift'), stat('Still to come', 25 - written, 'as the moments arrive', 'calendar')), bar(100 * written / 25),
      callout('gold', 'clock', 'Write within 48 hours', 'The detail fades quickly. A short letter written on the day is worth more than a polished one written next month.'),
      sectionCard('The five parts of every letter', null, rules(MS_PARTS.map(p => [p[1], p[2]]))));
  },
  views: { map: { label: 'All 25 milestones', fn: (ctx, X) => { const L = X.cols.letters; return h('div', { class: 'stack-lg' }, callout('blue', 'compass', 'Not every milestone has happened yet', 'Write each one when it arrives. Come back here to see the whole set and when each is given.'),
    h('div', { class: 'stack-sm' }, MILESTONES.map(m => { const l = L.find(x => msNo(x) === m[0]); return h('details', { class: 'j-row' }, h('summary', null, h('span', { class: 'badge gold' }, m[0]), h('div', { class: 'grow' }, h('div', { class: 'strong' }, m[1]), h('div', { class: 'muted small' }, `${m[2]} · give: ${m[3]}`)), h('span', { class: 'badge' + (l ? l.status === 'Delivered' ? ' green' : ' gold' : '') }, l ? l.status : 'Not written'), icon('chevR', 14, 'j-chev')), h('div', { class: 'stack j-body' }, h('p', { class: 'muted small' }, m[4]), h('a', { class: 'btn sm', href: '#/memory/milestones/letters' }, l ? 'Open the letter' : 'Write it')));
    }))); } } } };

// ---------- Legacy Letter ----------
const Lt = X => X.l || (X.l = {});
CFG.legacy = { ...MC, title: 'Legacy Letter', eyebrow: 'Legacy Letter', sub: 'The final output of the whole system: a letter written in the months before the 18th birthday, from evidence in the Vault, delivered with it and read last.', childOk: false,
  cols: {
    notes: { label: 'Working notes', add: 'Add a working note', title: x => `Section ${x.sec}: ${x.note}`, meta: x => x.sec ? (LEGACY.find(l => l[1] === x.sec) || [0, 0, ''])[2] : '', fields: [T('note', 'Note, quote or moment to use'), S('sec', 'Section', LEGACY.map(l => l[1])), A('evidence', 'Where it comes from (date, record, review)')] },
    sources: { label: 'Sources log', add: 'Log a source', title: x => x.src, meta: x => `Used in section ${x.sec}`, fields: [S('src', 'Record drawn on', LEGACY_SOURCES), S('sec', 'Used in section', LEGACY.map(l => l[1])), A('what', 'What I took from it')] },
  },
  overview: (ctx, X) => { const Lx = Lt(X), done = LEGACY.filter(s => (Lx[s[0]] || '').trim().length > 40).length, a = ageNow(ctx.child), b18 = ctx.child.dob ? (() => { const d = parse(ctx.child.dob); d.setFullYear(d.getFullYear() + 18); return d; })() : null, left = b18 ? diffDays(b18, today()) : null;
    return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g4' }, stat('Sections written', done, 'of 11', 'pen'), stat('Working notes', X.cols.notes.length, 'moments gathered', 'edit'), stat('Sources logged', X.cols.sources.length, 'evidence trail', 'layers'), stat('Until the 18th birthday', left != null ? (left > 0 ? Math.round(left / 30.4) + ' months' : 'Reached') : '·', a != null ? `Age ${a} now` : 'Add a date of birth', 'calendar')), bar(100 * done / 11),
      left != null && left > 0 && left <= 270 && done < 11 ? callout('gold', 'clock', 'Time to start', 'Allow two to four weeks. Gather notes first, then write a section at a time.') : null,
      sectionCard('How to write it', null, rules(LEGACY_RULES)));
  },
  views: {
    letter: { label: 'Write the letter', fn: (ctx, X) => { const Lx = Lt(X), H0 = Lx.head || (Lx.head = {});
      return h('div', { class: 'stack-lg' }, callout('gold', 'lock', 'Private to you until delivery', 'Section 9 comes last. Do not rush it.'),
        sectionCard('Header', null, h('div', { class: 'grid g3' }, [['to', 'To'], ['from', 'From'], ['date', 'Date'], ['age', "Child's age"], ['occasion', 'Occasion or threshold'], ['version', 'Vault version']].map(p => field(p[1], h('input', { class: 'input', value: H0[p[0]] || '', oninput: e => { H0[p[0]] = e.target.value; ctx.store.save(); } }))))),
        ...LEGACY.map(s => sectionCard(`${s[1]}. ${s[2]}`, null, h('div', { class: 'stack-sm' }, h('p', { class: 'muted small' }, s[3]), bindText(Lx, s[0], { rows: 6, placeholder: 'Write here' })))),
        sectionCard('Signature', null, field('With all my love, always', h('input', { class: 'input', value: Lx.sign || '', placeholder: 'Written date and place', oninput: e => { Lx.sign = e.target.value; ctx.store.save(); } })))); } },
    read: { label: 'Read it through', fn: (ctx, X) => { const Lx = Lt(X), H0 = Lx.head || {}, done = LEGACY.filter(s => (Lx[s[0]] || '').trim());
      return h('div', { class: 'stack-lg' }, h('div', { class: 'card pad stack' }, h('div', { class: 'muted small' }, [H0.to && 'To ' + H0.to, H0.from && 'From ' + H0.from, H0.date, H0.occasion].filter(Boolean).join(' · ') || 'Fill in the header'), h('h2', { class: 'h2' }, `Dear ${H0.to || '...'},`),
        done.length ? done.map(s => h('div', null, h('div', { class: 'tiny muted' }, `${s[1]} · ${s[2]}`), h('p', { style: { whiteSpace: 'pre-wrap', marginTop: '4px' } }, Lx[s[0]]))) : h('p', { class: 'muted' }, 'Nothing written yet.'), Lx.sign ? h('p', { class: 'strong' }, 'With all my love, always. ' + Lx.sign) : null),
        h('div', null, h('button', { class: 'btn ghost', onclick: () => window.print() }, icon('download', 15), 'Print'))); } },
  } };
