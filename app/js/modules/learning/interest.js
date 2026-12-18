import { h, icon, pageHead, bindText, seg, callout, emptyState, field, selectEl, pct, confirmBox } from '../../lib/dom.js';
import { radar, sparkline } from '../../lib/charts.js';
import { parse, fmtLong } from '../../lib/dates.js';
import { stat, sectionCard, featureLayout } from '../goal-planning/common.js';
import { learn, DOMAINS, domain, BANDS, BAND_HINT, SCORE_WORDS, newInterest, bandOf, blend, interestScores, domainDone, suggestTop3, domainTrend } from './model.js';

const EY = 'Knowledge & Learning OS · Interest Inventory';
const dots = (val, on, cls = '') => h('div', { class: 'rate ' + cls }, [1, 2, 3, 4, 5].map(n => h('button', { type: 'button', class: 'rate-dot' + (val === n ? ' on' : ''), title: SCORE_WORDS[n], onclick: () => on(val === n ? 0 : n) }, n)));
const chipTone = { up: 'green', persist: 'gold', down: 'red', flat: '', new: '' };

export function render(ctx) {
  const l = learn(ctx.data), [id, sec = 'profile'] = ctx.parts;
  if (id === 'new') { const iv = newInterest(ctx.child, new Date().getFullYear()); l.interest.push(iv); ctx.store.save(); ctx.go(`learning/interest/${iv.id}/profile`); return h('div'); }
  const iv = l.interest.find(x => x.id === id); if (!iv) return list(ctx, l);
  const save = () => { ctx.store.save(); ctx.rerender(); }, ivs = [...l.interest].sort((a, b) => a.year - b.year);
  const done = DOMAINS.filter(d => domainDone(iv.dom[d.id])).length;
  const steps = [{ id: 'profile', label: 'Child profile & age band', group: 'Set up', state: iv.by ? 'done' : 0 }, ...DOMAINS.map((d, i) => ({ id: 'd-' + d.id, label: `${i + 1} · ${d.name}`, group: i === 0 ? 'The 12 domains' : null, state: domainDone(iv.dom[d.id]) ? 'done' : 0 })), { id: 'summary', label: 'Summary & top 3', group: 'Results', state: iv.top.filter(t => t.d).length === 3 ? 'done' : pct(done, 12) }, { id: 'compare', label: 'Year-on-year', state: ivs.length > 1 ? 'done' : 0 }];
  const dm = sec.startsWith('d-') ? domain(sec.slice(2)) : null;
  const view = dm ? domainView(ctx, iv, dm, save) : { profile, summary, compare }[sec] ? { profile, summary, compare }[sec](ctx, l, iv, ivs, save) : profile(ctx, l, iv, ivs, save);
  return h('div', null, pageHead({ eyebrow: EY, title: `${iv.year} interest inventory`, sub: `${fmtLong(parse(iv.date))} · ${BANDS[iv.band]} · ${done} of 12 domains rated`, actions: [h('a', { class: 'btn', href: '#/learning/interest' }, icon('chevR', 14, 'rot-back'), 'All years')] }),
    featureLayout({ base: `learning/interest/${iv.id}`, steps, current: sec, content: view }));
}

function list(ctx, l) {
  const ivs = [...l.interest].sort((a, b) => b.year - a.year), latest = ivs[0], top = latest ? suggestTop3(latest).map(domain) : [];
  const dueYear = new Date().getFullYear(), due = !l.interest.some(i => i.year === dueYear);
  return h('div', null, pageHead({ eyebrow: EY, title: 'Interest Inventory Assessment', sub: 'Not what your child is good at yet, but what they are drawn to. Completed every birthday, the archive reveals which interests persist, fade and emerge.', actions: [h('a', { class: 'btn gold', href: '#/learning/interest/new' }, icon('plus', 16), due ? `Start ${dueYear} assessment` : 'New assessment')] }),
    h('div', { class: 'stack-lg' },
      due && ivs.length ? callout('amber', 'calendar', `The ${dueYear} assessment has not been started`, 'Run it on or near the birthday, after a week of watching free-choice behaviour.') : null,
      h('div', { class: 'grid g4' }, stat('Assessments', ivs.length, ivs.length ? `${ivs[ivs.length - 1].year} to ${ivs[0].year}` : 'none yet', 'target'), stat('Domains rated', latest ? DOMAINS.filter(d => domainDone(latest.dom[d.id])).length + '/12' : '·', latest ? String(latest.year) : '', 'grid'), stat('Top interest', top[0] ? top[0].name.split(' ')[0] : '·', top[0] ? 'in the latest year' : 'rate the domains', 'star'), stat('Persistent', DOMAINS.filter(d => domainTrend([...ivs].reverse(), d.id).dir === 'persist').length, 'domains rated 4+ every year', 'flame')),
      ivs.length ? h('div', { class: 'grid g2' }, ivs.map(iv => { const sc = interestScores(iv), t3 = (iv.top.filter(x => x.d).length ? iv.top.filter(x => x.d).map(x => x.d) : suggestTop3(iv)).map(domain).filter(Boolean);
        return h('a', { class: 'card feat-card', href: `#/learning/interest/${iv.id}/${iv.top.filter(x => x.d).length === 3 ? 'summary' : 'profile'}` }, h('div', { class: 'row between' }, h('h3', { class: 'h2' }, iv.year), h('span', { class: 'badge gold' }, BANDS[iv.band])),
          h('div', { class: 'mini-radar' }, radar({ labels: DOMAINS.map(d => ''), values: sc.map(x => x.s / 5), size: 210, colors: DOMAINS.map(d => d.color) })),
          h('div', { class: 'tags' }, t3.length ? t3.map(d => h('span', { class: 'badge', style: { borderColor: d.color, color: d.color } }, d.name)) : h('span', { class: 'muted small' }, 'Not rated yet')), h('div', { class: 'go' }, 'Open', icon('arrowR', 15))); }))
        : h('div', { class: 'card' }, emptyState('compass', 'No assessment yet', 'Watch free-choice behaviour for a week, then rate the 12 domains. It takes about 40 minutes together.', h('a', { class: 'btn gold', href: '#/learning/interest/new' }, icon('plus', 16), 'Start the first assessment')))));
}

function profile(ctx, l, iv, ivs, save) {
  return h('div', { class: 'stack-lg' }, callout('gold', 'bulb', 'Interest before aptitude', 'Rate expressed interest, not ability. A 5 in Music means strongly drawn to it, not gifted. A 1 in Business means not yet expressed.'),
    sectionCard('Child profile', null, h('div', { class: 'stack' }, h('div', { class: 'grid g3' }, field('Assessment date', h('input', { class: 'input', type: 'date', value: iv.date, onchange: e => { iv.date = e.target.value; iv.year = +e.target.value.slice(0, 4) || iv.year; save(); } })), field('Assessed by', bindText(iv, 'by', { multiline: false })), field('School year / grade', bindText(iv, 'school', { multiline: false }))),
      field('Age band', h('div', { class: 'stack-sm' }, seg({ options: Object.entries(BANDS).map(([v, label]) => ({ value: v, label })), value: iv.band, onChange: v => { iv.band = v; save(); } }), h('p', { class: 'muted small' }, BAND_HINT[iv.band]))))),
    sectionCard('How to complete it', null, h('ol', { class: 'howto' }, ['Observe first: for a week, notice free-choice behaviour, what the child reaches for when bored and what they search online.', 'Rate each of the 12 domains from 1 (no interest) to 5 (strong, repeated, self-directed), using the observable behaviours as a guide.', 'From age 6, let the child answer the prompts in their own words and give their own rating. Do not guide.', 'On the summary page, confirm the top 3 and plan next year\'s exposure.'].map(t => h('li', null, t)))),
    h('div', null, h('a', { class: 'btn primary', href: `#/learning/interest/${iv.id}/d-${DOMAINS[0].id}` }, 'Begin with Performing Arts', icon('arrowR', 15)), ' ', h('button', { class: 'btn ghost danger', onclick: () => confirmBox('Delete this assessment?', `The ${iv.year} record will be removed.`, 'Delete', () => { l.interest = l.interest.filter(x => x.id !== iv.id); ctx.store.save(); ctx.go('learning/interest'); }, true) }, icon('trash', 14), 'Delete')));
}

function domainView(ctx, iv, d, save) {
  const x = iv.dom[d.id], i = DOMAINS.indexOf(d), prev = DOMAINS[i - 1], next = DOMAINS[i + 1], qs = d.q[iv.band];
  const tog = (arr, v) => { const k = arr.indexOf(v); k < 0 ? arr.push(v) : arr.splice(k, 1); save(); };
  return h('div', { class: 'stack-lg' },
    h('div', { class: 'dom-hero', style: { '--dc': d.color } }, h('div', { class: 'dh-ico' }, icon(d.icon, 24)), h('div', null, h('div', { class: 'eyebrow' }, `Domain ${i + 1} of 12`), h('h2', { class: 'h2' }, d.name), h('p', { class: 'muted small' }, d.subs.join(' · ')))),
    h('div', { class: 'grid g2' },
      sectionCard('Parent section: observable behaviours', 'Tick all you have seen in the last 12 months', h('div', { class: 'stack' }, d.beh.map((b, k) => h('label', { class: 'chk-item' }, h('input', { type: 'checkbox', checked: x.beh.includes(k), onchange: () => tog(x.beh, k) }), h('span', null, b))),
        field('Sub-areas that stand out', h('div', { class: 'row wrap' }, d.subs.map(s => h('button', { type: 'button', class: 'pill-btn' + (x.sub.includes(s) ? ' on' : ''), onclick: () => tog(x.sub, s) }, s)))),
        field('Notes on observed behaviour', bindText(x, 'notes', { rows: 2 })), field('Current interest intensity (parent)', dots(x.p, v => { x.p = v; save(); }), x.p ? SCORE_WORDS[x.p] : '1 = no interest observed · 5 = strong, repeated, self-directed'))),
      sectionCard('Child section: self-report', `${BANDS[iv.band]}. In their own words, with no coaching.`, h('div', { class: 'stack' }, qs.map((q, k) => field(q, bindText(x.own, k, { rows: 2, placeholder: 'Their words' }))), field('How much do you love this? (child)', dots(x.c, v => { x.c = v; save(); }), '1 = not really my thing · 5 = I absolutely love this')))),
    h('div', { class: 'row between' }, prev ? h('a', { class: 'btn', href: `#/learning/interest/${iv.id}/d-${prev.id}` }, icon('chevR', 14, 'rot-back'), prev.name) : h('span'), next ? h('a', { class: 'btn primary', href: `#/learning/interest/${iv.id}/d-${next.id}` }, next.name, icon('arrowR', 15)) : h('a', { class: 'btn primary', href: `#/learning/interest/${iv.id}/summary` }, 'See the summary', icon('arrowR', 15))));
}

function summary(ctx, l, iv, ivs, save) {
  const sc = interestScores(iv), rated = sc.filter(x => x.s), sug = suggestTop3(iv), gaps = sc.filter(x => x.p && x.c && Math.abs(x.p - x.c) >= 2);
  const chosen = iv.top.filter(t => t.d).map(t => domain(t.d));
  return h('div', { class: 'stack-lg' },
    !rated.length ? callout('blue', 'info', 'Rate at least a few domains first', 'The profile builds as you go.') : null,
    h('div', { class: 'grid g2 asym' },
      sectionCard('Interest profile', 'Parent and child ratings blended', rated.length ? radar({ labels: DOMAINS.map(d => d.name.split(/ [&/] | /)[0]), values: sc.map(x => x.s / 5), size: 380, colors: DOMAINS.map(d => d.color) }) : h('p', { class: 'muted' }, 'No ratings yet.')),
      sectionCard('Scores', 'Parent (P) and child (C) per domain', h('div', { class: 'stack-sm' }, [...sc].sort((a, b) => b.s - a.s).map(x => h('div', { class: 'bar-row' }, h('span', { class: 'bl' }, x.d.name), h('div', { class: 'bar' }, h('i', { style: { width: x.s / 5 * 100 + '%', background: x.d.color } })), h('span', { class: 'bv' }, x.s ? `${x.p || '·'} / ${x.c || '·'}` : '·')))))),
    gaps.length ? callout('amber', 'message', 'Where parent and child disagree', gaps.map(g => `${g.d.name}: you ${g.p}, ${ctx.child.name.split(' ')[0]} ${g.c}`).join('. ') + '. Talk about these without correcting. The gap is the interesting part.') : null,
    sectionCard('Top 3 emerging interests', 'These drive next year\'s exposure plan', h('div', { class: 'stack' }, h('div', { class: 'grid g3' }, iv.top.map((t, k) => h('div', { class: 'stack-sm' }, h('div', { class: 'strong' }, '#' + (k + 1)), selectEl([{ value: '', label: 'Choose a domain' }, ...DOMAINS.map(d => ({ value: d.id, label: d.name }))], t.d, v => { t.d = v; save(); }), bindText(t, 'why', { rows: 3, placeholder: 'Why / evidence' })))),
      h('button', { class: 'btn', onclick: () => { sug.forEach((id, k) => iv.top[k].d = id); save(); } }, icon('sparkles', 15), 'Suggest from the scores'))),
    chosen.length ? sectionCard('Recommended activities', 'Concrete exposure opportunities for the top interests', h('div', { class: 'grid g3' }, chosen.map(d => h('div', { class: 'acts', style: { '--dc': d.color } }, h('div', { class: 'strong' }, d.name), h('ul', null, d.acts.map(a => h('li', null, a))))))) : null,
    sectionCard('Next year', null, h('div', { class: 'grid g2' }, field('Recommended actions for next year', bindText(iv, 'actions', { rows: 4 })), field('Reflection on this year\'s assessment', bindText(iv, 'reflection', { rows: 4 })))));
}

function compare(ctx, l, iv, ivs, save) {
  if (ivs.length < 2) return h('div', { class: 'card' }, emptyState('activity', 'One year so far', 'The year-on-year view appears once a second annual assessment exists. The patterns are the most valuable output.'));
  const last = ivs[ivs.length - 1], prev = ivs[ivs.length - 2];
  return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g2' }, [prev, last].map(v => sectionCard(String(v.year), BANDS[v.band], radar({ labels: DOMAINS.map(d => d.name.split(/ [&/] | /)[0]), values: interestScores(v).map(x => x.s / 5), size: 320, colors: DOMAINS.map(d => d.color), fill: v === last ? '#F52390' : '#F5781E' })))),
    sectionCard('Year-on-year', 'Persistent, emerging and fading interests', h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, h('th', null, 'Domain'), ivs.map(v => h('th', null, v.year)), h('th', null, 'Trend'), h('th', null, 'Signal'))),
      h('tbody', null, DOMAINS.map(d => { const tr = domainTrend(ivs, d.id), vals = ivs.map(v => blend(v.dom[d.id]));
        return h('tr', null, h('td', null, h('span', { class: 'dot-area', style: { background: d.color } }), d.name), vals.map(v => h('td', null, v ? v.toFixed(1) : '·')), h('td', null, sparkline(vals.map(v => v || 0), { w: 70, h: 22, color: d.color, fit: true })), h('td', null, h('span', { class: 'badge ' + chipTone[tr.dir] }, tr.label))); }))))));
}
