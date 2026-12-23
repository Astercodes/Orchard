import { h, icon, childAvatar, modal, toast } from '../lib/dom.js';
import { AREAS } from '../data/areas.js';
import { today, iso, parse, addDays, mondayOf, diffDays } from '../lib/dates.js';
import { line, radar } from '../lib/charts.js';
import { CATS } from './review/bank.js';
import { DOMAINS } from './talents/bank.js';

const LABELS = { learning: 'Knowledge & Learning', cognitive: 'Cognitive Growth', routine: 'Routine & Discipline', health: 'Health Vault', nutrition: 'Nutrition & Growth', social: 'Social Life', character: 'Character & Values', finance: 'Financial Literacy', memory: 'Memory Vault', review: 'Reviews', talents: 'Talents & Interests', spiritual: 'Spiritual Development' };
const COLORS = ['#F5781E', '#F52390', '#F74C5E', '#F56537', '#F53677', '#101013'];
const nf = x => +x || 0;

// Every dated record in every module, gathered generically so new features join the dashboard automatically.
function gather(data) {
  const recs = [];
  Object.entries(LABELS).forEach(([k, label]) => {
    const J = (data[k] || {}).journals || {};
    Object.values(J).forEach(j => Object.values(j.cols || {}).forEach(arr => Array.isArray(arr) && arr.forEach(x => {
      const d = x && (x.date || x.week || x.start || x.set || x.created), ok = typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d);
      recs.push({ mod: k, label, date: ok ? d.slice(0, 10) : null });
    })));
  });
  return recs;
}

const card = (title, what, read, body, cls = '') => h('div', { class: 'card pad stack ' + cls },
  h('div', null, h('h3', { class: 'h3', style: { margin: 0 } }, title), h('p', { class: 'small', style: { margin: '4px 0 0', color: 'var(--ink-2)' } }, h('b', null, 'What it shows: '), what), h('p', { class: 'small muted', style: { margin: '2px 0 0' } }, h('b', null, 'How to read it: '), read)), body);
const hbar = (rows, color, unit = '', fixed) => { const m = fixed || Math.max(1, ...rows.map(r => r[1])); return h('div', { class: 'stack-sm' }, rows.map((r, i) => h('div', { class: 'row', style: { gap: '10px' } }, h('span', { class: 'small', style: { width: '150px', flex: 'none' } }, r[0]), h('div', { style: { flex: 1, background: '#F1F2F5', borderRadius: '8px', height: '12px', overflow: 'hidden' } }, h('div', { style: { width: (100 * r[1] / m) + '%', height: '100%', background: color || 'linear-gradient(90deg,#F5781E,#F52390)', borderRadius: '8px', transition: 'width .8s' } })), h('span', { class: 'small strong', style: { width: '44px', textAlign: 'right' } }, r[1] + unit)))); };
const tile = (k, v, d, ic) => h('div', { class: 'card pad stat' }, h('div', { class: 'row between' }, h('span', { class: 'small muted' }, k), icon(ic, 16)), h('div', { class: 'big-num' }, v), h('div', { class: 'small muted' }, d));
const empty = t => h('p', { class: 'muted small' }, t);

function overall({ child, data, role }) {
  const first = child.name.split(' ')[0], t = today(), recs = gather(data), dated = recs.filter(r => r.date);
  const wk0 = mondayOf(t), weeks = Array.from({ length: 12 }, (_, i) => iso(addDays(wk0, -7 * (11 - i))));
  const wkOf = d => iso(mondayOf(parse(d)));
  const perWeek = weeks.map(w => dated.filter(r => wkOf(r.date) === w).length);
  const byMod = Object.entries(LABELS).map(([k, l]) => [l, recs.filter(r => r.mod === k).length, k]).filter(r => r[1]).sort((a, b) => b[1] - a[1]);
  const last = {}; dated.forEach(r => { if (!last[r.mod] || r.date > last[r.mod]) last[r.mod] = r.date; });
  const quiet = Object.keys(LABELS).filter(k => recs.some(r => r.mod === k) && last[k] && diffDays(t, parse(last[k])) > 30).map(k => LABELS[k]);
  const active = Object.keys(LABELS).filter(k => last[k] && diffDays(t, parse(last[k])) <= 30).length;
  let streak = 0; for (let i = 11; i >= 0 && perWeek[i] > 0; i--) streak++;
  const week7 = dated.filter(r => diffDays(t, parse(r.date)) <= 7 && diffDays(t, parse(r.date)) >= 0).length;

  const J = k => ((data[k] || {}).journals) || {}, cols = (k, j, c) => (((J(k)[j] || {}).cols || {})[c]) || [];
  const Q = [...cols('review', 'quarterly', 'quarters')].sort((a, b) => (a.year + a.q).localeCompare(b.year + b.q)), lq = Q[Q.length - 1];
  const lifeVals = lq ? CATS.map(c => nf(lq['r' + c[0]])) : [];
  const W = [...cols('review', 'weekly', 'weeks')].sort((a, b) => a.week.localeCompare(b.week)).slice(-12).filter(w => nf(w.rating));
  const inv = [...cols('talents', 'inventory', 'years')].sort((a, b) => b.date.localeCompare(a.date))[0];
  const doms = (J('talents').ladders || {}).dom || [];
  const mk = Object.keys(data.monthly || {}).sort().pop(), goals = mk ? (data.monthly[mk].goals || []) : [];
  const goalRows = AREAS.map(a => [a.name, goals.filter(g => g.area === a.id).length]).filter(r => r[1]);

  // Intelligent reading of the numbers.
  const ins = [];
  if (byMod.length) ins.push(['gold', 'star', `${byMod[0][0]} is where most of the record lives`, `${byMod[0][1]} entries so far. That is where the family is most engaged.`]);
  if (quiet.length) ins.push(['amber', 'clock', 'Gone quiet for over a month', `${quiet.join(', ')}. A short entry this week keeps the record continuous.`]);
  if (lq) { const r = CATS.map((c, i) => [c[1], lifeVals[i]]).sort((a, b) => b[1] - a[1]); ins.push(['blue', 'activity', `Strongest area: ${r[0][0]} (${r[0][1]}/5). Needs most care: ${r[r.length - 1][0]} (${r[r.length - 1][1]}/5)`, `From the ${lq.q} ${lq.year} quarterly review. A low area is a conversation to have, not a grade.`]); }
  if (W.length > 2) { const a = W.slice(0, Math.ceil(W.length / 2)).map(w => nf(w.rating)), b = W.slice(Math.ceil(W.length / 2)).map(w => nf(w.rating)), m = x => x.reduce((s, y) => s + y, 0) / x.length, dlt = m(b) - m(a); ins.push([dlt < -0.5 ? 'amber' : 'gold', 'heart', dlt > 0.5 ? 'Weeks are getting better' : dlt < -0.5 ? 'Weeks are getting harder' : 'Weeks are steady', `Average weekly rating moved from ${m(a).toFixed(1)} to ${m(b).toFixed(1)} out of 10.`]); }
  const stuck = doms.filter(d => { const dn = d.levels.filter(l => l.date).sort((x, y) => y.date.localeCompare(x.date))[0], s = dn ? dn.date : d.start; return d.levels.some(l => !l.date) && s && diffDays(t, parse(s)) >= 91; });
  if (stuck.length) ins.push(['amber', 'alert', 'A skill may have plateaued', `${stuck.map(d => d.name).join(', ')}: three months or more at the same level. Open the Skill Progression Tracker to diagnose.`]);
  if (!ins.length) ins.push(['blue', 'sparkles', 'Insights appear as you record', 'Add entries in any module and this panel starts reading them for you.']);

  // A plain-text summary with no name, date of birth or free text, to paste into an AI tool or share with a professional. Nothing is sent anywhere from here.
  const askAdviser = () => {
    const age = child.dob ? Math.floor((t - parse(child.dob)) / 3.156e10) : null;
    const text = ['I am a parent using a family planning app. Here is an anonymous summary of my child. Please act as a thoughtful child-development adviser: point out patterns, say what is likely worth a conversation, suggest two or three small next steps, and be clear about what you cannot know from numbers alone. This is not medical advice.', '',
      `Child: ${age == null ? 'age not recorded' : 'age ' + age}`, `Records in the last 30 days: ${dated.filter(r => diffDays(t, parse(r.date)) <= 30 && diffDays(t, parse(r.date)) >= 0).length}; weekly recording streak: ${streak}`,
      lq ? 'Latest life-area ratings (1 to 5): ' + CATS.map((c, i) => `${c[1]} ${lifeVals[i]}`).join(', ') : 'No quarterly review yet.', '',
      'What ORCHARDS noticed:', ...ins.map(i => `- ${i[2]}. ${i[3]}`), '', 'Where records exist: ' + (byMod.map(r => `${r[0]} (${r[1]})`).join(', ') || 'none')].join('\n');
    const ta = h('textarea', { readonly: true, rows: 14, style: { width: '100%', fontFamily: 'inherit', fontSize: '13px' } }); ta.value = text;
    const out = h('div', { class: 'stack-sm' });
    const ask = async () => {
      out.replaceChildren(h('p', { class: 'muted small' }, 'Thinking…'));
      try {
        const r = await fetch('https://sdundibebtmowdqmvqun.supabase.co/functions/v1/adviser', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'sb_publishable_tPicTZ5Tl8Upi0sC6Udkyw_RRV24lNr' }, body: JSON.stringify({ summary: ta.value }) }), j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error === 'not_configured' ? 'The AI adviser is not switched on yet. You can still copy the summary into an AI tool you trust.' : j.message || 'The adviser could not answer right now.');
        out.replaceChildren(h('div', { class: 'callout blue' }, icon('sparkles', 18), h('div', { style: { whiteSpace: 'pre-wrap' } }, j.reply)), h('p', { class: 'tiny muted' }, 'AI-generated reading of the summary above. It is not medical or professional advice.'));
      } catch (e) { out.replaceChildren(h('p', { class: 'muted small' }, e.message || 'Could not reach the adviser. Check your connection.')); }
      return false;
    };
    modal({ title: 'Anonymous summary', wide: true, body: h('div', { class: 'stack-sm' }, h('p', { class: 'muted small' }, 'It has no name, date of birth or free text, only counts and the observations above. Check it, then paste it into an AI tool or share it with a professional you trust. Nothing is sent unless you press "Ask the AI adviser", which sends only this text.'), ta, out), actions: [{ label: 'Ask the AI adviser', kind: 'primary', onClick: () => { ask(); return false; } }, { label: 'Copy', onClick: () => { ta.select(); (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast('Summary copied'), () => { document.execCommand('copy'); toast('Summary copied'); }); return false; } }, { label: 'Close' }] });
  };

  const heat = Object.entries(LABELS).filter(([k]) => recs.some(r => r.mod === k)).map(([k, l]) => [l, weeks.slice(-8).map(w => dated.filter(r => r.mod === k && wkOf(r.date) === w).length)]);
  const hmax = Math.max(1, ...heat.flatMap(r => r[1]));

  const hero = h('div', { class: 'hero' }, h('div', { class: 'eyebrow' }, h('i'), 'ORCHARDS · Dashboard'), h('div', { class: 'row', style: { gap: '16px', alignItems: 'center' } }, childAvatar(child, 'xl'), h('h1', { style: { margin: 0 } }, `Dashboard: how ${first} is doing.`)),
      h('p', null, 'Every chart below is built from what you have recorded across everything you have recorded. Each one says what it shows and how to read it, so the numbers become decisions.'),
      h('div', { class: 'hero-meta' }, h('div', null, h('b', null, recs.length), h('span', null, 'RECORDS')), h('div', null, h('b', null, dated.filter(r => diffDays(t, parse(r.date)) <= 30 && diffDays(t, parse(r.date)) >= 0).length), h('span', null, 'THIS MONTH')), h('div', null, h('b', null, streak), h('span', null, 'WEEK STREAK'))));
  const body = h('div', { class: 'stack-lg' },
      h('div', { class: 'grid g4' }, tile('Records this week', week7, 'entries across every module', 'activity'), tile('Weekly streak', streak, streak === 1 ? 'week in a row with a record' : 'weeks in a row with a record', 'flame'), tile('Areas with records', byMod.length, 'parts of life captured so far', 'grid'), tile('Skills tracked', doms.length, `${doms.reduce((s, d) => s + d.levels.filter(l => l.date).length, 0)} levels reached`, 'rocket')),
      card('Insights: what the platform notices', 'Rule-based readings of your own numbers. Fixed rules built into ORCHARDS. For an AI reading, open the anonymous summary.', 'Amber items are worth a conversation or a small action this week. For a fuller view, copy an anonymous summary and ask an adviser you trust.', h('div', { class: 'stack-sm' }, ins.map(i => h('div', { class: 'callout ' + i[0] }, icon(i[1], 18), h('div', null, h('b', null, i[2]), h('div', { class: 'small' }, i[3])))), role !== 'child' ? h('div', null, h('button', { class: 'btn sm', onclick: () => askAdviser() }, icon('copy', 15), 'Copy an anonymous summary to ask an adviser')) : null)),
      h('div', { class: 'grid g2' },
        card('Activity over 12 weeks', 'How many records were added each week, across all modules.', 'A rising line means the habit of recording is growing. Dips usually line up with holidays or busy weeks.', perWeek.some(Boolean) ? line({ values: perWeek, labels: weeks.map(w => w.slice(5)), max: Math.max(5, ...perWeek), markEvery: 2 }) : empty('No dated records yet.')),
        card('Life-area balance', 'The latest quarterly review: each life area rated 1 to 5.', 'A round shape is a balanced child. Dents mark areas needing attention, spikes mark strengths.', lq ? radar({ labels: CATS.map(c => c[1].split(' ')[0]), values: lifeVals.map(v => v / 5), size: 330 }) : empty('Complete a Quarterly Review to see this chart.'))),
      h('div', { class: 'grid g2' },
        card('Records by module', 'How many entries each module holds.', 'Longer bars are where most attention goes. Missing modules are untouched.', byMod.length ? hbar(byMod.map(r => [r[0], r[1]])) : empty('No records yet.')),
        card('Weekly mood and rating', 'The 1 to 10 rating from each Weekly Review.', 'Look at direction, not single weeks. Two low weeks in a row deserve a talk.', W.length > 1 ? line({ values: W.map(w => nf(w.rating)), labels: W.map(w => w.week.slice(5)), max: 10, markEvery: 2 }) : empty('Do two Weekly Reviews to see a trend.'))),
      card('Consistency heatmap', 'Records per module for each of the last 8 weeks.', 'Darker orange is busier. A row that fades to white is a module going quiet.', heat.length ? h('div', { class: 'stack-sm', style: { overflowX: 'auto' } }, heat.map(r => h('div', { class: 'row', style: { gap: '4px' } }, h('span', { class: 'small', style: { width: '150px', flex: 'none' } }, r[0]), r[1].map(v => h('div', { title: v + ' records', style: { width: '34px', height: '22px', borderRadius: '6px', background: v ? `rgba(245,120,30,${0.18 + 0.82 * v / hmax})` : '#F1F2F5' } }))))) : empty('Nothing to chart yet.')),
      h('div', { class: 'grid g2' },
        card('Interest profile', 'The twelve interest domains from the latest Interest Inventory, as rated by the parent.', 'Outer points are strong, repeated, self-directed interests. Compare with the child ratings inside the feature.', inv ? radar({ labels: DOMAINS.map(d => d.name.split(/[ &,]/)[0]), values: DOMAINS.map(d => nf(inv['p_' + d.id]) / 5), size: 330, fill: '#F52390' }) : empty('Complete the Interest Inventory to see this.')),
        card('Goals by life area', `Goals set for ${mk || 'this month'}, grouped by area.`, 'Even coverage is not the aim, but an area with none is a choice worth making on purpose.', goalRows.length ? hbar(goalRows) : empty('Set monthly goals in the Goal Planner.'))),
      doms.length ? card('Skill ladders', 'How far up each ladder the child has climbed.', 'Full bar means every level reached. Check any that have not moved for three months.', hbar(doms.map(d => [d.name.split(':')[0], Math.round(100 * d.levels.filter(l => l.date).length / d.levels.length)]), 'linear-gradient(90deg,#F52390,#F5781E)', '%', 100)) : null);
  return { hero, body };
}

import { goals, academic, learning, cognitive, routine, health } from './dash/dash1.js';
import { nutrition, social, character, finance, memory, review, talents, spiritual } from './dash/dash2.js';
const TABS = [['all', 'Whole child', null], ['goals', 'Goal Planner', goals], ['academic', 'Academic', academic], ['learning', 'Knowledge & Learning', learning], ['cognitive', 'Cognitive Growth', cognitive], ['routine', 'Routine & Discipline', routine], ['health', 'Health', health], ['nutrition', 'Nutrition & Growth', nutrition], ['social', 'Social Life', social], ['character', 'Character & Values', character], ['finance', 'Financial Literacy', finance], ['memory', 'Memory Vault', memory], ['review', 'Reviews', review], ['talents', 'Talents & Interests', talents], ['spiritual', 'Spiritual Development', spiritual]];

export function render(ctx) {
  const { child, data, store } = ctx, st = store.state.settings, tab = TABS.find(t => t[0] === st.dashTab) || TABS[0], { hero, body } = overall(ctx);
  const bar = h('div', { class: 'row', style: { gap: '8px', overflowX: 'auto', padding: '4px 2px 10px', flexWrap: 'nowrap' } }, TABS.map((t, i) => h('button', { class: 'pill-btn' + (t[0] === tab[0] ? ' on' : ''), style: { flex: 'none', whiteSpace: 'nowrap' }, onclick: () => { st.dashTab = t[0]; store.save(); ctx.rerender(); } }, i ? `${i}. ${t[1]}` : t[1])));
  let content = body;
  if (tab[2]) { let sec; try { sec = tab[2](data, child); } catch (e) { console.warn('dashboard', tab[0], e); sec = { tiles: [], insights: [], cards: [h('p', { class: 'muted' }, 'This section could not be drawn yet.')] }; }
    content = h('div', { class: 'stack-lg' }, h('div', { class: 'grid g4' }, sec.tiles), (sec.insights || []).filter(Boolean).length ? h('div', { class: 'stack-sm' }, sec.insights.filter(Boolean)) : null, h('div', { class: 'grid g2' }, sec.cards)); }
  return h('div', null, hero, h('div', { class: 'stack-lg' }, bar, content));
}
