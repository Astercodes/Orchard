// Demo data for Talents & Interests Discovery, relative to today. Fictional.
import { uid } from '../lib/dom.js';
import { today, iso, addDays } from '../lib/dates.js';
import '../modules/talents/journals18.js';
import '../modules/talents/journals19.js';
import '../modules/talents/journals20.js';
import { tal } from '../modules/talents/model.js';
import { LADDERS } from '../modules/talents/bank.js';

export function seedTalents(d) {
  const X = tal(d), J = X.journals, t = today(), D2 = n => iso(addDays(t, n)), u = () => uid('t'), mk = (k, cols, extra) => { J[k] = { ...(J[k] || {}), ...(extra || {}), cols: { ...((J[k] || {}).cols || {}), ...cols } }; };
  mk('inventory', { years: [{ id: u(), date: D2(-200), age: '9', week: 'She kept drawing animals, and asked to see the school garden bees.', p_visual: '4', c_visual: '5', p_nature: '5', c_nature: '5', p_music: '3', c_music: '4', top1: 'Nature and animals', why1: 'Self-directed field notes every weekend.', top2: 'Visual arts', why2: 'Sketches without prompting.', top3: 'Music', why3: 'Asked for guitar lessons.' }] });
  mk('activities', { log: [{ id: u(), name: 'Guitar lessons', cat: 'Music', status: 'Active', start: D2(-180), notes: 'Asked for these herself.' }, { id: u(), name: 'Swimming club', cat: 'Sport', status: 'Active', start: D2(-400), notes: 'Enjoys the Saturday session.' }] });
  mk('auditions', { log: [{ id: u(), name: 'School choir audition', disc: 'Music', date: D2(-60), level: 'School', prepared: 'Two verses of Over the Rainbow', prep: '4', outcome: 'Selected', feedback: 'Lovely tone.', child: 'I was nervous but it went fine.', parent: 'Practised every night.', diff: 'Breathe before the high note', follow: 'Breathing exercises', done: 'Yes', flag: 'None' }, { id: u(), name: 'Drama club tryout', disc: 'Drama', date: D2(-30), level: 'School', prepared: 'A short monologue', prep: '2', outcome: 'Not selected', feedback: 'Speak up more.', child: 'I forgot a line.', parent: 'Left preparation late.', diff: 'Start two weeks earlier', follow: 'Voice projection practice', done: 'No', flag: 'None' }], feedback: [{ id: u(), audition: 'Drama club tryout', disc: 'Drama', date: D2(-30), verbatim: 'Speak up more.', meaning: 'Practise projection from the back of a room.', action: 'Not yet acted on' }] });
  mk('performances', { log: [{ id: u(), event: 'Swim gala 50m freestyle', disc: 'Swimming', date: D2(-45), level: 'Regional', venue: 'Leisure centre', prep: '4', result: '2nd place, 41.2s', vs: 'PB: new personal best', well: 'Strong start.', improve: 'Turn technique', emotional: 'Happy and tired.' }] });
  mk('coaches', { profiles: [{ id: u(), name: 'Ms Ruiz', cat: 'Music teacher', discipline: 'Guitar', status: 'Active', started: D2(-180), teaches: 'Technique and reading music.', noticed: 'Has a very good ear.', sentence: 'You hear things most beginners never notice.', outgrown: 'No' }], ratings: [{ id: u(), mentor: 'Ms Ruiz', date: D2(-20), rating: '5', note: 'Patient and encouraging.' }] });
  mk('wall', { log: [{ id: u(), name: 'Swim gala silver medal', cat: 'Sport', level: 'Regional', date: D2(-45), what: '50m freestyle, 2nd place.', evidence: 'Medal and results sheet' }] });
  const g = LADDERS.guitar, gl = g.levels.map((l, i) => ({ id: u(), name: l[0], req: l[1], date: i < 2 ? D2(-150 + i * 70) : '', note: '', coach: '' }));
  J.ladders = { ...(J.ladders || {}), cols: {}, dom: [{ id: u(), name: g.name, cat: g.cat, start: D2(-180), levels: gl }] };
  mk('showcase', { events: [{ id: 'sev1', name: 'Spring recital', type: 'Music: recital or exam', date: D2(40), venue: 'Town hall', what: 'Two guitar pieces', status: 'In preparation' }], sessions: [{ id: u(), event: 'Spring recital', date: D2(-5), type: 'Full run-through', mins: '30', ready: '3: In hands/body', worked: 'Piece one', next: 'Piece two' }] });
}
