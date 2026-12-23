// Wonder, Gratitude & Mindfulness: a guided breathing orb, a gratitude jar and wonder postcards.
import { h, icon, page, cols, saver, form, uid, todayISO, dm, del, empty, today, ago, nf, toast, chips } from './ui.js';
import { stat, sectionCard } from '../goal-planning/common.js';
import { callout, bindText } from '../../lib/dom.js';
import { WONDER_PLACES } from './bank.js';

const TONE = { Outdoors: 'linear-gradient(135deg,#2f9e6b,#9bd35a)', 'At the water': 'linear-gradient(135deg,#1c7ed6,#5bc0de)', 'Under the stars': 'linear-gradient(135deg,#1b1f4b,#6a4cc7)', 'At a place of worship': 'linear-gradient(135deg,#b8741a,#f5c76a)', 'With music or art': 'linear-gradient(135deg,#c2255c,#f5781e)', 'At home': 'linear-gradient(135deg,#e8590c,#fcc419)', 'With people I love': 'linear-gradient(135deg,#f52390,#ff8787)', 'Somewhere else': 'linear-gradient(135deg,#495057,#868e96)' };
const FEEL = ['Peaceful', 'Thankful', 'Curious', 'Joyful', 'Restless', 'Sad', 'Unsure', 'Close to others'];
let stop = null;
export function render(ctx) {
  const C = cols(ctx, 'wonder', ['awe', 'gratitude', 'mindful']), A = C.awe, G = C.gratitude, M = C.mindful, save = saver(ctx);
  const sections = [{ id: 'breathe', label: 'Breathe', group: 'Wonder', badge: M.length || null }, { id: 'jar', label: 'Gratitude jar', badge: G.length || null }, { id: 'postcards', label: 'Wonder postcards', badge: A.length || null }];
  const run = { mins: 1, before: 5 };
  const view = cur => {
    if (stop) { stop(); stop = null; }
    if (cur === 'breathe') {
      const orb = h('div', { class: 'sp-orb' }, 'Ready'), cap = h('div', { class: 'muted' }, 'In for four, hold for four, out for six.'), after = h('div'), go = h('button', { class: 'btn primary' }, icon('moon', 16), 'Begin');
      const phases = [['in', 'Breathe in', 4000], ['hold', 'Hold', 4000], ['out', 'Breathe out', 6000]];
      go.onclick = () => { go.disabled = true; let alive = true, end = Date.now() + run.mins * 60000, i = 0; stop = () => { alive = false; };
        const tick = () => { if (!alive || !orb.isConnected) return; if (Date.now() >= end) { orb.className = 'sp-orb'; orb.textContent = 'Done'; cap.textContent = 'Notice how you feel now.'; let post = 7; after.replaceChildren(h('label', { class: 'field' }, h('span', { class: 'label' }, 'Calm now: ', h('b', { id: 'sp-post' }, post)), h('input', { type: 'range', min: 1, max: 10, value: post, oninput: e => { post = +e.target.value; document.getElementById('sp-post').textContent = post; } })), h('button', { class: 'btn primary', onclick: () => { M.push({ id: uid('sm'), date: todayISO(), kind: 'Breathing', mins: run.mins, before: run.before, after: post, notes: '' }); toast('Saved'); save(); } }, 'Save this session')); return; }
          const [cls, label, ms] = phases[i % 3]; orb.className = 'sp-orb ' + cls; orb.textContent = label; i++; setTimeout(tick, ms); };
        tick(); };
      const ms = M.filter(x => x.before && x.after), lift = ms.length ? Math.round(10 * ms.reduce((s, x) => s + nf(x.after) - nf(x.before), 0) / ms.length) / 10 : null;
      return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g4' }, stat('Sessions', M.length, `${M.reduce((s, x) => s + nf(x.mins), 0)} minutes`, 'moon'), stat('Calm lift', lift == null ? '·' : (lift > 0 ? '+' : '') + lift, 'average, before to after', 'activity'), stat('This week', M.filter(x => ago(x.date) >= 0 && ago(x.date) < 7).length, 'sessions', 'calendar'), stat('Favourite', Object.entries(M.reduce((o, x) => (o[x.kind] = (o[x.kind] || 0) + 1, o), {})).sort((a, b) => b[1] - a[1])[0]?.[0] || '·', 'practice', 'heart')),
        sectionCard('A guided breath', 'Follow the orb. It grows as you breathe in and shrinks as you breathe out.', h('div', { class: 'sp-breathe stack' }, orb, cap, h('div', { class: 'row', style: { gap: '16px', flexWrap: 'wrap', justifyContent: 'center' } }, h('div', { class: 'stack-sm' }, h('div', { class: 'tiny muted' }, 'How long'), chips(['1 minute', '2 minutes', '3 minutes'], '1 minute', v => run.mins = parseInt(v))), h('label', { class: 'field', style: { width: '200px' } }, h('span', { class: 'label' }, 'Calm before: ', h('b', { id: 'sp-pre' }, run.before)), h('input', { type: 'range', min: 1, max: 10, value: run.before, oninput: e => { run.before = +e.target.value; document.getElementById('sp-pre').textContent = run.before; } }))), go, after)));
    }
    if (cur === 'jar') { const input = { text: '' };
      return h('div', { class: 'stack-lg' }, callout('gold', 'heart', 'Fill the jar', 'One small thing at a time. On a hard day, tip it out and read the slips.'),
        h('div', { class: 'card pad row', style: { gap: '10px' } }, h('div', { class: 'grow' }, bindText(input, 'text', { multiline: false, placeholder: 'I am thankful for…' })), h('button', { class: 'btn primary', onclick: () => { if (!input.text.trim()) return; G.push({ id: uid('sg'), date: todayISO(), thing: input.text.trim(), to: '', shown: 'Wrote it' }); save(); } }, icon('plus', 16), 'Add a slip')),
        h('div', { class: 'sp-jar' }, [...G].slice(-60).map((g, i) => h('div', { class: 'sp-slip', style: { '--r': ((i * 37) % 9 - 4) + 'deg' }, title: dm(g.date), onclick: () => { if (confirm('Remove this slip?')) { G.splice(G.indexOf(g), 1); save(); } } }, g.thing))), G.length ? h('div', { class: 'muted small' }, `${G.length} slips. Tap one to remove it.`) : empty('heart', 'The jar is empty', 'Add the first thing you are thankful for.'));
    }
    return h('div', { class: 'stack-lg' }, callout('blue', 'sparkles', 'Awe is a doorway', 'Under the stars, at the sea, at a song. Ask: "What was that feeling?" and write the child\'s own word down.'),
      form('a-add', [{ k: 'what', label: 'What took my breath away', req: true }, { k: 'where', label: 'Where', t: 'sel', opts: WONDER_PLACES }, { k: 'feel', label: 'How it felt', t: 'sel', opts: FEEL }, { k: 'date', label: 'Date', t: 'date', def: todayISO }, { k: 'thank', label: 'What I am thankful for because of it', t: 'area' }], { add: 'Make a postcard', compact: true, onAdd: d => { A.push({ id: uid('sa'), ...d, said: '' }); save(); } }),
      A.length ? h('div', { class: 'grid g3' }, [...A].sort((a, b) => b.date.localeCompare(a.date)).map(a => h('div', { class: 'sp-card-w', style: { background: TONE[a.where] || TONE['Somewhere else'] } }, h('div', { class: 'tiny', style: { opacity: .85 } }, `${a.where} · ${dm(a.date)}`), h('div', { style: { fontSize: '17px', fontWeight: 600, margin: '4px 0' } }, a.what), a.thank ? h('div', { class: 'small', style: { opacity: .92 } }, 'Thankful: ' + a.thank) : null, h('div', { class: 'row between' }, h('span', { class: 'badge' }, a.feel), h('button', { class: 'btn ghost sm', style: { color: '#fff' }, onclick: () => { A.splice(A.indexOf(a), 1); save(); } }, icon('trash', 14)))))) : empty('sparkles', 'No postcards yet', 'Capture the next moment that stops you in your tracks.'));
  };
  return page(ctx, 'wonder', { eyebrow: 'Wonder and Mindfulness', title: 'Wonder, Gratitude & Mindfulness', sub: 'Slow down, notice, and say thank you. A guided breath, a jar of thankful slips and postcards of the moments that took your breath away.', sections, view });
}
