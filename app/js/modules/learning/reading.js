import { h, icon, pageHead, bindText, seg, callout, emptyState, field, selectEl, toast, confirmBox } from '../../lib/dom.js';
import { bars } from '../../lib/charts.js';
import { today, iso, parse, fmt, MON } from '../../lib/dates.js';
import { stat, sectionCard, featureLayout } from '../goal-planning/common.js';
import { learn, BOOK_TYPES, GENRES, FORMATS, READ_GOALS, READ_HIGH, newBook, booksOf, readStats, genreStats, authorStats, readingSeasons, readingSummary, yearOf, mean, r1 } from './model.js';

const EY = 'Knowledge & Learning OS · Annual Reading Tracker';
const stars = (n, on) => h('div', { class: 'rate' }, [1, 2, 3, 4, 5].map(k => h('button', { type: 'button', class: 'rate-dot star' + (n >= k ? ' on' : ''), onclick: on ? () => on(n === k ? 0 : k) : null, disabled: !on }, icon('star', 13))));

export function render(ctx) {
  const l = learn(ctx.data), st = ctx.store.state.settings, sec = ctx.parts[0] || 'dashboard', cy = new Date().getFullYear();
  const years = [...new Set([cy, ...l.books.map(b => +yearOf(b.finished || b.started)).filter(Boolean)])].sort((a, b) => b - a), y = st.readYear && years.includes(st.readYear) ? st.readYear : cy;
  const books = booksOf(l, y), s = readStats(books), save = () => { ctx.store.save(); ctx.rerender(); };
  const steps = [{ id: 'dashboard', label: 'Dashboard', group: 'Overview', state: s.n ? 'done' : 0 }, { id: 'log', label: 'Reading log', group: 'The record', badge: s.n || null }, { id: 'shelf', label: 'Five-star shelf', badge: s.five || null }, { id: 'authors', label: 'Favourite authors' }, { id: 'genres', label: 'Genre explorer' },
    { id: 'goals', label: 'Reading goals', group: 'Plan & reflect', state: l.readGoals[y] && l.readGoals[y].challenge ? 'done' : 0 }, { id: 'years', label: 'Multi-year overview' }, { id: 'highlights', label: 'Annual highlights', state: l.readHigh[y] && l.readHigh[y].mattered ? 'done' : 0 }];
  const view = { dashboard, log, shelf, authors, genres, goals, years: multiYear, highlights }[sec] || dashboard;
  const sel = h('select', { class: 'select sm', onchange: e => { st.readYear = +e.target.value; save(); } }, years.map(v => h('option', { value: v, selected: v === y }, v)));
  return h('div', null, pageHead({ eyebrow: EY, title: 'Annual Reading Tracker', sub: 'Every book, tracked from age 4. Volume becomes visible, genre breadth becomes visible, and year-on-year growth becomes compelling.', actions: [h('div', { class: 'row small' }, 'Year', sel)] }),
    featureLayout({ base: 'learning/reading', steps, current: sec, content: view(ctx, l, y, books, s, save) }));
}

function dashboard(ctx, l, y, books, s, save) {
  const seas = readingSeasons(books), gen = Object.entries(s.gen).sort((a, b) => b[1] - a[1]), missing = GENRES.filter(g => !s.gen[g]).slice(0, 4), first = ctx.child.name.split(' ')[0];
  return h('div', { class: 'stack-lg' },
    h('div', { class: 'grid g4' }, stat('Books read', s.n, `${y}`, 'book'), stat('Total pages', s.pages.toLocaleString(), s.avgLen ? `${s.avgLen} pages on average` : '', 'layers'), stat('Average rating', s.avg ? s.avg + '/5' : '·', `${s.five} five-star`, 'star'), stat('Completion', s.completion + '%', s.dropped ? `${s.dropped} set aside` : 'of books started', 'checkCircle')),
    books.length ? h('div', { class: 'grid g2' }, sectionCard('Books finished by month', null, bars({ labels: MON, series: [s.monthly], colors: ['#F5781E'], w: 520, h: 230 })),
      sectionCard('Genre spread', 'Breadth of reading this year', h('div', { class: 'stack-sm' }, gen.map(([g, n]) => h('div', { class: 'bar-row' }, h('span', { class: 'bl' }, g), h('div', { class: 'bar' }, h('i', { style: { width: (100 * n / gen[0][1]) + '%' } })), h('span', { class: 'bv' }, n)))))) : h('div', { class: 'card' }, emptyState('book', 'No books logged this year', 'Add a book when it is finished. The dashboard updates immediately.', h('a', { class: 'btn gold', href: '#/learning/reading/log' }, icon('plus', 16), 'Add a book'))),
    books.length ? h('div', { class: 'stack-sm' }, missing.length && s.n >= 3 ? callout('gold', 'compass', 'Widen the shelf', `${first} has not read ${missing.join(', ')} this year. A try-one suggestion keeps reading broad.`) : null,
      seas.any ? callout('blue', 'calendar', 'Seasonal pattern', `Reading peaks in ${MON[seas.hi]} (${seas.m[seas.hi]}) and dips in ${MON[seas.low]} (${seas.m[seas.low]}). Plan a library trip for the quiet months.`) : null,
      s.longest ? callout('green', 'trophy', `Longest book: ${s.longest} pages`, books.filter(b => +b.pages === s.longest).map(b => b.title).join(', ')) : null) : null,
    books.length ? sectionCard('Year in reading', 'A summary to share', h('div', { class: 'stack' }, h('p', { class: 'yir' }, readingSummary(ctx.child, y, books, s)), h('div', null, h('button', { class: 'btn', onclick: () => { navigator.clipboard && navigator.clipboard.writeText(readingSummary(ctx.child, y, books, s)); toast('Summary copied'); } }, icon('copy', 15), 'Copy summary')))) : null);
}

function log(ctx, l, y, books, s, save) {
  const nb = newBook(), draft = { ...nb }; if (+y !== new Date().getFullYear()) draft.finished = `${y}-06-30`;
  const inp = (k, ph, o = {}) => h('input', { class: 'input', placeholder: ph, ...o, oninput: e => draft[k] = o.type === 'number' ? +e.target.value : e.target.value, value: draft[k] || '' });
  const add = () => { if (!draft.title.trim()) { toast('Add a title first', 'info'); return; } const b = { ...draft, id: nb.id }; if (b.status === 'reading') b.finished = ''; l.books.push(b); ctx.store.save(); toast('Book added'); ctx.rerender(); };
  const sorted = [...books].sort((a, b) => (b.finished || b.started || '').localeCompare(a.finished || a.started || ''));
  return h('div', { class: 'stack-lg' },
    sectionCard('Add a book', 'Log it on the day it is finished, while the takeaway is fresh', h('div', { class: 'stack' }, h('div', { class: 'grid g3' }, field('Title', inp('title', 'Book title')), field('Author', inp('author', 'Author')), field('Pages', inp('pages', '0', { type: 'number', min: 0 }))),
      h('div', { class: 'grid g4' }, field('Genre', selectEl(GENRES, draft.genre, v => draft.genre = v)), field('Type', selectEl(BOOK_TYPES, draft.type, v => draft.type = v)), field('Format', selectEl(FORMATS, draft.format, v => draft.format = v)), field('Status', selectEl([{ value: 'finished', label: 'Finished' }, { value: 'reading', label: 'Reading now' }, { value: 'dropped', label: 'Set aside' }], draft.status, v => draft.status = v))),
      h('div', { class: 'grid g3' }, field('Started', inp('started', '', { type: 'date' })), field('Finished', inp('finished', '', { type: 'date' })), field('Rating', h('div', { class: 'add-rate' }, stars(0, v => { draft.rating = v; document.querySelectorAll('.add-rate .rate-dot').forEach((el, i) => el.classList.toggle('on', draft.rating > i)); })))),
      field('Child\'s one-line takeaway or favourite line', inp('takeaway', 'In their own words')), field('Parent note', inp('note', 'What you observed'), null, true),
      h('div', null, h('button', { class: 'btn primary', onclick: add }, icon('plus', 16), 'Add to log')))),
    sectionCard(`${y} reading log`, `${sorted.length} book${sorted.length === 1 ? '' : 's'}`, sorted.length ? h('div', { class: 'stack' }, sorted.map(b => bookRow(ctx, l, b, save))) : h('p', { class: 'muted' }, 'Nothing logged for this year yet.')));
}
function bookRow(ctx, l, b, save) {
  return h('div', { class: 'book-row' }, h('div', { class: 'book-cover', style: { '--bc': `hsl(${(b.title.length * 37) % 40 + 335},85%,${52 + (b.title.length % 3) * 4}%)` } }, h('span', null, b.title.slice(0, 2))),
    h('div', { class: 'grow stack-sm' }, h('div', { class: 'row between wrap' }, h('div', null, h('div', { class: 'strong' }, b.title, b.reread ? h('span', { class: 'badge gold', style: { marginLeft: '8px' } }, 'Re-read') : null), h('div', { class: 'muted small' }, `${b.author || 'Unknown'} · ${b.genre} · ${b.pages || '?'} pages · ${b.format}${b.finished ? ' · ' + fmt(parse(b.finished)) : ''}`)), h('div', { class: 'row' }, b.status !== 'finished' ? h('span', { class: 'badge' }, b.status === 'reading' ? 'Reading now' : 'Set aside') : null, stars(b.rating, v => { b.rating = v; save(); }))),
      b.takeaway ? h('p', { class: 'quote' }, '“' + b.takeaway + '”') : null, b.note ? h('p', { class: 'muted small' }, b.note) : null),
    h('div', { class: 'col' }, h('button', { class: 'btn ghost sm', title: 'Mark as re-read', onclick: () => { b.reread = !b.reread; save(); } }, icon('rotate', 14)), b.status === 'reading' ? h('button', { class: 'btn ghost sm', title: 'Mark finished', onclick: () => { b.status = 'finished'; b.finished = iso(today()); save(); } }, icon('check', 14)) : null, h('button', { class: 'btn ghost sm', onclick: () => confirmBox('Remove this book?', b.title, 'Remove', () => { l.books = l.books.filter(x => x.id !== b.id); save(); }, true) }, icon('trash', 14))));
}

function shelf(ctx, l, y, books) {
  const five = books.filter(b => b.rating === 5);
  return five.length ? h('div', { class: 'grid g3' }, five.map(b => h('div', { class: 'card pad shelf-card' }, h('div', { class: 'book-cover lg', style: { '--bc': `hsl(${(b.title.length * 37) % 40 + 335},85%,56%)` } }, h('span', null, b.title.slice(0, 2))), h('h3', { class: 'h3' }, b.title), h('div', { class: 'muted small' }, `${b.author} · ${b.genre}`), b.takeaway ? h('p', { class: 'quote' }, '“' + b.takeaway + '”') : null))) : h('div', { class: 'card' }, emptyState('star', 'No five-star books yet', 'Rate a book five stars and it lands on the shelf automatically.'));
}

function authors(ctx, l, y, books) {
  const all = authorStats(l.books).filter(a => a.n >= 1), multi = all.filter(a => a.n >= 2);
  return h('div', { class: 'stack-lg' }, callout('gold', 'heart', 'Authors this child returns to', 'Authors with two or more books are the strongest signal of taste. They also make the best gift ideas.'),
    all.length ? h('div', { class: 'grid g3' }, (multi.length ? multi : all).slice(0, 12).map(a => h('div', { class: 'card pad' }, h('div', { class: 'row between' }, h('h3', { class: 'h3' }, a.author), h('span', { class: 'badge gold' }, a.n + (a.n === 1 ? ' book' : ' books'))), h('div', { class: 'muted small' }, a.genre, a.avg ? ` · avg ${a.avg}/5` : ''), a.best ? h('p', { class: 'small', style: { marginTop: '8px' } }, 'Best: ', h('b', null, a.best.title)) : null))) : h('div', { class: 'card' }, emptyState('users', 'No authors yet', 'Authors appear as books are logged.')));
}

function genres(ctx, l, y, books) {
  return h('div', { class: 'stack-lg' }, callout('blue', 'compass', 'The shape of this reader', 'Which genres have been explored, which are loved, and which are still untried.'),
    h('div', { class: 'grid g3' }, GENRES.map(g => { const x = genreStats(l.books, g); return h('div', { class: 'card pad genre-card' + (x.n ? '' : ' empty') }, h('div', { class: 'row between' }, h('h3', { class: 'h3' }, g), h('span', { class: 'badge' + (x.n ? ' gold' : '') }, x.n ? x.n + ' read' : 'Untried')), x.n ? h('div', { class: 'stack-sm' }, stars(Math.round(x.avg), null), h('div', { class: 'muted small' }, x.fav ? `Favourite: ${x.fav.title}` : '')) : h('p', { class: 'muted small' }, 'Worth trying one this year.')); })));
}

function goals(ctx, l, y, books, s, save) {
  const g = l.readGoals[y] || (l.readGoals[y] = {}), m = parseInt((g.challenge || '').match(/\d+/)), prog = m ? Math.min(100, Math.round(100 * s.n / m)) : null;
  return h('div', { class: 'stack-lg' }, prog != null ? callout(prog >= 100 ? 'green' : 'gold', 'target', `Challenge progress: ${s.n} of ${m} books`, prog >= 100 ? 'Challenge complete. Set a bigger one at mid-year.' : prog + '% of the way there.') : null,
    sectionCard(`${y} reading goals`, 'Set intentions at the start; review at mid-year and year end', h('div', { class: 'stack' }, READ_GOALS.map(([k, t, sub]) => field(t, bindText(g, k, { rows: 2, placeholder: sub })))))); 
}

function multiYear(ctx, l) {
  const ys = [...new Set(l.books.map(b => +yearOf(b.finished || b.started)).filter(Boolean))].sort(), rows = ys.map(y => { const bs = booksOf(l, y), s = readStats(bs), fav = Object.entries(s.gen).sort((a, b) => b[1] - a[1])[0], best = [...bs].sort((a, b) => (b.rating || 0) - (a.rating || 0))[0]; return { y, s, fav: fav ? fav[0] : '·', best: best ? best.title : '·' }; });
  if (!rows.length) return h('div', { class: 'card' }, emptyState('activity', 'No history yet', 'Once books are logged across years, the reading life across childhood appears here.'));
  const tot = rows.reduce((t, r) => ({ n: t.n + r.s.n, p: t.p + r.s.pages }), { n: 0, p: 0 });
  return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g3' }, stat('Years tracked', rows.length, '', 'calendar'), stat('Books, all years', tot.n, '', 'book'), stat('Pages, all years', tot.p.toLocaleString(), '', 'layers')),
    sectionCard('Books read per year', null, bars({ labels: rows.map(r => String(r.y)), series: [rows.map(r => r.s.n)], colors: ['#F52390'], w: 560, h: 240 })),
    sectionCard('Year by year', null, h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Year', 'Books', 'Pages', 'Avg rating', 'Favourite genre', 'Five-star', 'Best book'].map(t => h('th', null, t)))), h('tbody', null, rows.map(r => h('tr', null, h('td', null, h('b', null, r.y)), h('td', null, r.s.n), h('td', null, r.s.pages.toLocaleString()), h('td', null, r.s.avg || '·'), h('td', null, r.fav), h('td', null, r.s.five), h('td', null, r.best))))))));
}

function highlights(ctx, l, y, books, s, save) {
  const g = l.readHigh[y] || (l.readHigh[y] = {});
  return h('div', { class: 'stack-lg' }, callout('gold', 'sparkles', 'Complete at year end', 'These answers are archived in the Memory & Legacy Vault, in the child\'s own words where possible.'),
    sectionCard(`${y} reading highlights`, null, h('div', { class: 'stack' }, READ_HIGH.map(([k, t, sub]) => field(t, bindText(g, k, { rows: 2, placeholder: sub }))))));
}
