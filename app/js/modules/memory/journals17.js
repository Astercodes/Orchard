// Memory & Legacy Vault, part two: Bucket List by Age, Family Stories & Traditions, Time Capsule, In Their Own Words.
import { h, callout } from '../../lib/dom.js';
import { today, parse, fmt, diffDays, iso, addDays } from '../../lib/dates.js';
import { stat, sectionCard } from '../goal-planning/common.js';
import { CFG, H } from '../learning/journals.js';
const { T, A, D, N, S } = H;
const MC = { mod: 'memory' };
const dt = x => x ? fmt(parse(x), { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const OD = (k, label, o = {}) => D(k, label, { def: () => '', ...o });
const bar = pct => h('div', { style: { background: '#F1F2F5', borderRadius: '8px', height: '10px', overflow: 'hidden' } }, h('div', { style: { width: Math.min(100, Math.max(0, pct)) + '%', height: '100%', background: 'var(--grad)', borderRadius: '8px' } }));
const ageNow = c => c && c.dob ? Math.floor((today() - parse(c.dob)) / 3.156e10) : null;

// ---------- Bucket List by Age ----------
export const BAND = ['Under 5', '5 to 7', '8 to 11', '12 to 14', '15 to 18'];
const bandOf = a => a == null ? '8 to 11' : a < 5 ? 'Under 5' : a < 8 ? '5 to 7' : a < 12 ? '8 to 11' : a < 15 ? '12 to 14' : '15 to 18';
export const BUCKET = [
  ['Under 5', 'Splash in a puddle on purpose', 'Play'], ['Under 5', 'Plant a seed and watch it grow', 'Nature'], ['Under 5', 'Have a picnic in the garden', 'Family'], ['Under 5', 'See the sea for the first time', 'Adventure'],
  ['5 to 7', 'Ride a bike without stabilisers', 'Skills'], ['5 to 7', 'Bake a cake from scratch', 'Skills'], ['5 to 7', 'Sleep in a tent', 'Adventure'], ['5 to 7', 'Read a whole chapter book alone', 'Learning'],
  ['8 to 11', 'Swim a length of the pool', 'Skills'], ['8 to 11', 'Cook a family meal with one adult', 'Skills'], ['8 to 11', 'Visit a museum and ask the guide a question', 'Learning'], ['8 to 11', 'Earn and save for something of their own', 'Money'], ['8 to 11', 'Learn a poem or song by heart', 'Creative'],
  ['12 to 14', 'Plan and cook a three-course meal', 'Skills'], ['12 to 14', 'Do a challenge for charity', 'Giving'], ['12 to 14', 'Travel on a train with friends', 'Independence'], ['12 to 14', 'Write or film something and share it with family', 'Creative'],
  ['15 to 18', 'Get a first job or work placement', 'Independence'], ['15 to 18', 'Learn to drive or take a first lesson', 'Independence'], ['15 to 18', 'Volunteer for something that matters', 'Giving'], ['15 to 18', 'Visit a university or workplace they admire', 'Learning'], ['15 to 18', 'Plan a trip with a budget', 'Money'],
];
const CATS = ['Play', 'Nature', 'Family', 'Adventure', 'Skills', 'Learning', 'Money', 'Creative', 'Giving', 'Independence', 'Other'];
CFG.bucket = { ...MC, title: 'Bucket List by Age', eyebrow: 'Bucket List', sub: 'Things worth doing before each stage passes. Tick them off together and keep the story of each one.', childOk: true,
  cols: { items: { label: 'The list', add: 'Add something to do', seed: () => BUCKET.map((r, i) => ({ id: 'bk' + i, band: r[0], item: r[1], cat: r[2], status: 'To do', date: '', story: '' })), title: x => x.item, meta: x => `${x.band} · ${x.cat} · ${x.status}${x.date ? ' · ' + dt(x.date) : ''}`, status: 'status', done: 'Done',
    fields: [S('band', 'Age stage', BAND), T('item', 'What to do'), S('cat', 'Kind of thing', CATS), S('status', 'Status', ['To do', 'Planned', 'Done', 'Skipped']), OD('date', 'Date done or planned'), A('story', 'How it went', { hint: 'One honest line is plenty. This is the memory.' })] } },
  overview: (ctx, X) => { const I = X.cols.items, done = I.filter(x => x.status === 'Done'), band = bandOf(ageNow(ctx.child)), cur = I.filter(x => x.band === band), curDone = cur.filter(x => x.status === 'Done').length, next = cur.filter(x => x.status !== 'Done' && x.status !== 'Skipped');
    return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g4' }, stat('Done', done.length, `of ${I.length} on the list`, 'check'), stat(`Now (${band})`, `${curDone}/${cur.length}`, 'in this stage', 'flag'), stat('Planned', I.filter(x => x.status === 'Planned').length, 'coming up', 'calendar'), stat('Stories written', done.filter(x => (x.story || '').trim()).length, 'of those done', 'pen')),
      sectionCard('Progress by stage', 'Tick the current stage first; there is no rush on the rest.', h('div', { class: 'stack' }, BAND.map(b => { const l = I.filter(x => x.band === b), d = l.filter(x => x.status === 'Done').length; return h('div', { class: 'stack-sm' }, h('div', { class: 'row between' }, h('b', null, `Ages ${b}${b === band ? ' · now' : ''}`), h('span', { class: 'muted small' }, `${d} of ${l.length}`)), bar(l.length ? 100 * d / l.length : 0)); }))),
      next.length ? sectionCard('Ideas for now', `For ages ${band}`, h('div', { class: 'stack-sm' }, next.slice(0, 5).map(x => h('div', { class: 'enrich-row' }, h('div', { class: 'grow' }, h('div', { class: 'strong' }, x.item), h('div', { class: 'muted small' }, x.cat)), h('a', { class: 'btn sm', href: '#/memory/bucket/items' }, 'Open'))))) : null); } };

// ---------- Family Stories & Traditions ----------
CFG.stories = { ...MC, title: 'Family Stories & Traditions', eyebrow: 'Family Stories', sub: 'The stories grandparents tell and the rituals your family repeats. Write them down while someone can still tell them properly.',
  cols: { stories: { label: 'Stories', add: 'Add a story', title: x => x.title || 'Untitled story', meta: x => `Told by ${x.by || 'someone'}${x.date ? ' · ' + dt(x.date) : ''}${x.place ? ' · ' + x.place : ''}`,
      fields: [T('title', 'Story title'), T('by', 'Told by', { hint: 'e.g. Grandma Sheila' }), OD('date', 'Date it was told or written'), T('place', 'Where it happened'), A('story', 'The story, in their words'), A('lesson', 'What it means to the family')] },
    traditions: { label: 'Traditions', add: 'Add a tradition', title: x => x.name, meta: x => `${x.when || ''}${x.where ? ' · ' + x.where : ''}`,
      fields: [T('name', 'Tradition'), T('when', 'When we do it', { hint: 'e.g. New Year\'s Eve, first day of school' }), T('where', 'Where it comes from'), A('how', 'What we do'), A('meaning', 'Why it matters to us'), T('who', 'Who keeps it going')] },
    recordings: { label: 'Voices and recordings', add: 'Log a recording', title: x => x.who || 'Recording', meta: x => `${x.kind || ''}${x.date ? ' · ' + dt(x.date) : ''}`, attach: true,
      fields: [T('who', 'Who is speaking'), S('kind', 'Kind', ['Voice note', 'Video', 'Interview', 'Photo with caption', 'Letter']), OD('date', 'Date'), A('about', 'What it is about', { hint: 'Attach the file below so it stays with the story.' })] } },
  overview: (ctx, X) => { const S2 = X.cols.stories, T2 = X.cols.traditions, R = X.cols.recordings, who = [...new Set(S2.map(s => (s.by || '').trim()).filter(Boolean))];
    return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g4' }, stat('Stories', S2.length, who.length ? `from ${who.length} storyteller${who.length > 1 ? 's' : ''}` : 'none yet', 'book'), stat('Traditions', T2.length, 'kept alive', 'heart'), stat('Recordings', R.length, 'voices and videos', 'camera'), stat('Storytellers', who.length, who.slice(0, 2).join(', ') || '·', 'users')),
      callout('gold', 'bulb', 'Start with one question', 'Ask a grandparent: "What was your favourite game as a child?" Write down the answer in their words and attach a short voice note.'),
      S2.length ? sectionCard('Latest stories', null, h('div', { class: 'stack-sm' }, [...S2].slice(-3).reverse().map(s => h('div', { class: 'enrich-row' }, h('div', { class: 'grow' }, h('div', { class: 'strong' }, s.title), h('div', { class: 'muted small' }, (s.story || '').slice(0, 140))))))) : null); } };

// ---------- Time Capsule ----------
CFG.capsule = { ...MC, title: 'Time Capsule', eyebrow: 'Time Capsule', sub: 'Things sealed today, to be opened on a date you choose: a letter, a photo, a prediction, a recording.',
  cols: { items: { label: 'Capsule contents', add: 'Seal something', title: x => x.what || 'Sealed item', meta: x => `${x.status || 'Sealed'} · opens ${dt(x.open) || 'no date set'}`, status: 'status', done: 'Opened', attach: true,
    fields: [T('what', 'What is going in', { hint: 'e.g. Letter to 18-year-old me' }), S('kind', 'Kind', ['Letter', 'Photo', 'Prediction', 'Drawing', 'Recording', 'Object', 'Other']), OD('sealed', 'Sealed on', { def: () => iso(today()) }), OD('open', 'Open on'), S('from', 'From', ['Parent', 'Child', 'Whole family', 'Grandparent', 'Friend']), S('status', 'Status', ['Sealed', 'Opened']), A('note', 'A note on the outside', { hint: 'Describe it without giving the secret away.' }), A('after', 'Reaction when opened')] } },
  overview: (ctx, X) => { const I = X.cols.items, sealed = I.filter(x => x.status !== 'Opened'), due = sealed.filter(x => x.open && diffDays(parse(x.open), today()) <= 0), next = sealed.filter(x => x.open && diffDays(parse(x.open), today()) > 0).sort((a, b) => a.open.localeCompare(b.open))[0];
    return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g4' }, stat('Sealed', sealed.length, 'waiting', 'lock'), stat('Ready to open', due.length, due.length ? 'open together' : 'none yet', 'gift'), stat('Next opening', next ? `${diffDays(parse(next.open), today())} days` : '·', next ? next.what : 'no date set', 'calendar'), stat('Opened', I.filter(x => x.status === 'Opened').length, 'already', 'check')),
      due.length ? callout('gold', 'gift', `${due.length} item${due.length > 1 ? 's are' : ' is'} ready to open`, due.map(x => x.what).join(' · '), h('a', { class: 'btn sm', href: '#/memory/capsule/items', style: { alignSelf: 'center' } }, 'Open them')) : null,
      callout('blue', 'lock', 'Honest note', 'Sealing here is a promise, not encryption. The text is stored in this browser. Do not put secrets in it that you would not want a family member to find.')); } };

// ---------- In Their Own Words ----------
export const OWN_Q = [
  ['Under 5', 'What makes you laugh the most?'], ['Under 5', 'What is your favourite thing to do with me?'], ['Under 5', 'What do you want to be when you grow up?'],
  ['5 to 7', 'What is the best thing about being your age?'], ['5 to 7', 'Who is your best friend and why?'], ['5 to 7', 'What are you really good at?'],
  ['8 to 11', 'What are you proud of this year?'], ['8 to 11', 'What is hard right now?'], ['8 to 11', 'What would you change about school if you could?'], ['8 to 11', 'What do you want us to remember about this year?'],
  ['12 to 14', 'What do you wish adults understood about being your age?'], ['12 to 14', 'What are you most curious about right now?'], ['12 to 14', 'When do you feel most like yourself?'],
  ['15 to 18', 'What do you want your life to look like in five years?'], ['15 to 18', 'What have we done as a family that you want to keep doing?'], ['15 to 18', 'What would you like us to do differently?'],
];
CFG.voice = { ...MC, title: 'In Their Own Words', eyebrow: 'Their Own Words', sub: 'A yearly interview where the child answers, in their own words, and nobody corrects them. Read it back in ten years.', childOk: true,
  cols: { answers: { label: 'Interviews', add: 'Record an answer', seed: () => [], title: x => x.q, meta: x => `${x.year || ''} · age ${x.age || '?'}${x.who ? ' · asked by ' + x.who : ''}`,
    fields: [N('year', 'Year', { def: () => new Date().getFullYear() }), N('age', 'Age', { def: () => '' }), S('q', 'Question', OWN_Q.map(q => q[1])), A('a', 'Their answer, word for word', { hint: 'Do not tidy it up. The way they say it is the point.' }), T('who', 'Asked by'), S('mood', 'How they seemed', ['Chatty', 'Thoughtful', 'Silly', 'Quiet', 'Proud', 'Serious'])] } },
  overview: (ctx, X) => { const A2 = X.cols.answers, yrs = [...new Set(A2.map(a => a.year).filter(Boolean))].sort(), a = ageNow(ctx.child), band = bandOf(a), qs = OWN_Q.filter(q => q[0] === band), asked = new Set(A2.filter(x => String(x.year) === String(new Date().getFullYear())).map(x => x.q));
    return h('div', { class: 'stack-lg' }, h('div', { class: 'grid g4' }, stat('Answers', A2.length, 'recorded', 'message'), stat('Years', yrs.length, yrs.length ? `${yrs[0]} to ${yrs[yrs.length - 1]}` : 'none yet', 'calendar'), stat('This year', [...asked].length, `of ${qs.length} for ages ${band}`, 'pen'), stat('Latest', A2.length ? A2[A2.length - 1].age || '·' : '·', 'age at last answer', 'heart')),
      sectionCard(`Questions for ages ${band}`, 'Pick one a week, or ask them all on the birthday.', h('div', { class: 'stack-sm' }, qs.map(q => h('div', { class: 'enrich-row' }, h('div', { class: 'grow' }, h('div', { class: 'strong' }, q[1]), h('div', { class: 'muted small' }, asked.has(q[1]) ? 'Answered this year' : 'Not asked yet')), h('a', { class: 'btn sm', href: '#/memory/voice/answers' }, 'Record')))))); } };
