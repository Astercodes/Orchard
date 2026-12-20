// Memory & Legacy: guide-driven extras for Favourites, Milestones, Legacy and Bucket List.
import { h, icon, callout, field, bindText } from '../../lib/dom.js';
import { today, iso, parse, fmt } from '../../lib/dates.js';
import { sectionCard } from '../goal-planning/common.js';
import { CFG, H } from '../learning/journals.js';
import { paper, psec, ptable } from '../reports.js';
import { FAV_CATS, FAV_AGES, MILESTONES, LEGACY } from './bank.js';
import { guideView } from './guides.js';
import './journals16.js';
import './journals17.js';
const { T, A, D, S } = H;
const dt = x => x ? fmt(parse(x), { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const ageNow = c => c && c.dob ? Math.floor((today() - parse(c.dob)) / 3.156e10) : null;

// ---------- Favourites ----------
const favTip = a => a == null ? 'Add a date of birth to see the tip for this age.' : a < 2 ? 'From age 2. Until then, simply watch and keep notes.' : a <= 3 ? 'Observe rather than ask. Write what you see them choose.' : a <= 5 ? 'Do it together. Write down exactly what they say, in their words.' : a === 6 ? 'Let them write their own answers in their own handwriting.' : a <= 8 ? "Read last year's page aloud first, then fill in this year's." : a <= 10 ? 'Encourage specifics: not "pasta" but which pasta, made by whom.' : a <= 12 ? 'Ask "what do you actually love?" rather than what they think they should say.' : a <= 17 ? 'Ask over dinner, not as a formal sit-down. Keep it light.' : 'Complete this one before the 18th birthday, and let them read the whole set.';
const favOv = CFG.favourites.overview;
CFG.favourites.overview = (ctx, X) => h('div', { class: 'stack-lg' }, callout('blue', 'camera', 'Add a photo to each year', 'Open a year and use Attach to add a photo of the child at this age: a drawing, the favourite toy, the birthday table. Photos also appear in the Photos section.'), callout('blue', 'lightbulb', `Tip for age ${ageNow(ctx.child) ?? '?'}`, favTip(ageNow(ctx.child))), favOv(ctx, X),
  callout('gold', 'heart', 'The parent surprise note is required', 'The one thing that surprised you this year is the most valuable box on the page. Do not leave it blank.'));
Object.assign(CFG.favourites.views, {
  book: { label: 'Printable book', fn: (ctx, X) => { const Y = [...X.cols.years].sort((a, b) => a.age - b.age);
    return h('div', { class: 'stack-lg' }, h('button', { class: 'btn ghost no-print', onclick: () => window.print() }, icon('download', 15), 'Print the collection'),
      paper('Favourite Things at Every Age', ctx.child.name, ctx.child, Y.length ? Y.map(y => psec(`Age ${y.age}: ${FAV_AGES[y.age] || ''}`, ptable(['Favourite', 'Answer'], [['Surprised me this year', y.surprise || ''], ...FAV_CATS.filter(c => (y[c[0]] || '').trim()).map(c => [c[1], y[c[0]]])]))) : [h('p', null, 'No years captured yet.')])); } },
  gifts: { label: 'Gift ideas', fn: (ctx, X) => { const y = [...X.cols.years].sort((a, b) => b.age - a.age)[0];
    return h('div', { class: 'stack-lg' }, callout('gold', 'gift', 'Share the latest page with family', 'Grandparents and relatives can use the most recent year to choose gifts that fit who the child is now.'),
      y ? sectionCard(`Age ${y.age}`, 'Latest captured year', h('div', { class: 'stack-sm' }, y.surprise ? h('p', { class: 'strong' }, y.surprise) : null, ...FAV_CATS.filter(c => (y[c[0]] || '').trim()).map(c => h('div', { class: 'enrich-row' }, h('div', { class: 'strong', style: { minWidth: '140px' } }, c[1]), h('div', { class: 'grow' }, y[c[0]]))))) : h('p', { class: 'muted' }, 'Capture a year first.')); } },
  guide: guideView('favourites'),
});

// ---------- Milestones ----------
const L = CFG.milestones.cols.letters;
L.fields = [...L.fields, D('happened', 'Date the milestone happened'), S('kind', 'Delivery', ['Keep until 18th birthday', 'Give at the milestone', 'Deliver at the right moment'], { def: 'Deliver at the right moment' })];
const late = x => x.happened && x.date && (parse(x.date) - parse(x.happened)) / 864e5 > 2;
const meta0 = L.meta;
L.meta = x => meta0(x) + (x.kind ? ' · ' + x.kind : '') + (late(x) ? ' · written after 48 h' : x.happened && x.date ? ' · on time' : '');
const msOv = CFG.milestones.overview;
CFG.milestones.overview = (ctx, X) => { const open = X.cols.letters.filter(l => l.status === 'Draft' && l.happened && (today() - parse(l.happened)) / 864e5 <= 2 && (today() - parse(l.happened)) >= 0);
  return h('div', { class: 'stack-lg' }, callout('blue', 'camera', 'Add photos to each letter', 'Open a letter and use Attach to add photos of the moment, or a picture of the sealed envelope. Click any photo to view it full size.'), open.length ? callout('red', 'clock', 'Finish within 48 hours', `${open.length} draft${open.length > 1 ? 's are' : ' is'} still inside the 48-hour window: ${open.map(l => l.ms).join('; ')}.`) : null, msOv(ctx, X),
    sectionCard('Good and bad examples', 'What makes a letter worth keeping', h('div', { class: 'stack-sm' }, h('div', { class: 'enrich-row' }, h('div', { class: 'grow' }, h('div', { class: 'strong' }, 'Specific'), h('div', { class: 'muted small' }, '"You held the rail with both hands and laughed at the first wave."'))), h('div', { class: 'enrich-row' }, h('div', { class: 'grow' }, h('div', { class: 'strong' }, 'Too general'), h('div', { class: 'muted small' }, '"You were so brave and we were so proud."')))))); };
CFG.milestones.views.envelopes = { label: 'Envelope labels', fn: (ctx, X) => { const rows = X.cols.letters.filter(l => l.status !== 'Delivered');
  return h('div', { class: 'stack-lg' }, callout('blue', 'mail', 'Write this on each sealed envelope', '"For [name]: written the night of [milestone]. To be given [when]."'), h('button', { class: 'btn ghost no-print', onclick: () => window.print() }, icon('download', 15), 'Print labels'),
    paper('Envelope inscriptions', ctx.child.name, ctx.child, [psec('Sealed letters', rows.length ? ptable(['Inscription'], rows.map(l => [`For ${ctx.child.name}: written the night of ${(l.ms || '').replace(/^\d+\.\s*/, '')}${l.happened ? ' (' + dt(l.happened) + ')' : ''}. To be given ${l.give || l.kind || 'at the right moment'}.`])) : h('p', null, 'No letters waiting.'))])); } };
CFG.milestones.views.guide = guideView('milestones');

// ---------- Legacy ----------
const LG = CFG.legacy;
LG.cols.moments = { label: 'Five moments', add: 'Add a significant moment', title: x => x.moment, meta: x => [x.when, x.why].filter(Boolean).join(' · '), fields: [T('moment', 'The moment'), T('when', 'When'), A('why', 'Why it mattered')] };
LG.cols.drafts = { label: 'Section 9 drafts', add: 'Log a draft', title: x => `Version ${x.ver}`, meta: x => `${dt(x.date)} · ${['specific', 'thirty', 'scary'].filter(k => x[k] === 'Yes').length}/3 checks passed`, fields: [T('ver', 'Version'), D('date', 'Date'), A('text', 'What changed or what it says'), S('specific', 'Is it specific?', ['Yes', 'No'], { def: 'No' }), S('thirty', 'Still true in thirty years?', ['Yes', 'No'], { def: 'No' }), S('scary', 'Slightly frightening to write?', ['Yes', 'No'], { def: 'No' })] };
const ck = (ctx, key, rows) => { const st = ctx.store.state.settings, T0 = st[key] || (st[key] = {}); return h('div', { class: 'stack-sm' }, rows.map((r, i) => h('label', { class: 'enrich-row', style: { cursor: 'pointer' } }, h('input', { type: 'checkbox', checked: !!T0[i], onchange: e => { T0[i] = e.target.checked; ctx.store.save(); } }), h('div', { class: 'grow' }, r)))); };
const Lx0 = X => X.l || (X.l = {});
Object.assign(LG.views, {
  prepare: { label: 'Prepare to read', fn: (ctx, X) => { const P = Lx0(X); return h('div', { class: 'stack-lg' }, callout('gold', 'clock', 'Allow two to four weeks', 'Read back the whole Vault first, then write. Do not draft the letter in one sitting.'),
    sectionCard('Reading-back checklist', 'Four steps, before writing a word', ck(ctx, 'legacyPrep' + ctx.child.id, ['Read every milestone letter in order', 'Read the Favourite Things pages across all the years', 'Read the annual reviews and the bucket list highlights', 'Write down what you notice before you write anything to them'])),
    sectionCard('Preparation notes', null, bindText(P, 'prep', { rows: 6, placeholder: 'What stood out, what surprised you, what you want them to know' }))); } },
  ceremony: { label: 'Delivery ceremony', fn: () => h('div', { class: 'stack-lg' }, callout('blue', 'gift', 'Deliver it as an occasion', 'Choose whether the reading is private or witnessed. Read aloud if they want. The parent keeps nothing back.'),
    sectionCard('The order of reading', null, h('ol', { class: 'stack-sm', style: { paddingLeft: '20px' } }, ['The milestone box, letter by letter', 'The favourites log, year by year', 'The annual reviews', 'The legacy letter, always last'].map(s => h('li', null, s)))),
    sectionCard('Other life thresholds', null, h('p', { class: 'muted' }, 'The same letter can be written again for other thresholds: leaving home, a first child, a wedding, a hard season. Keep each version in the Vault with its date.'))) },
  guide: guideView('legacy'),
});

// ---------- Bucket ----------
CFG.bucket.views.guide = guideView('bucket');
