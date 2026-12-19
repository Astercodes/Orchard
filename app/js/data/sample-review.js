// Demo data for the Parent-Child Review System, relative to today. Fictional.
import { uid } from '../lib/dom.js';
import { today, iso, addDays, mondayOf } from '../lib/dates.js';
import '../modules/review/journals17.js';
import { rev } from '../modules/review/model.js';
import { CATS } from '../modules/review/bank.js';

export function seedReview(d) {
  const X = rev(d), J = X.journals, t = today(), D2 = n => iso(addDays(t, n)), u = () => uid('r'), mon = mondayOf(t), mk = (k, cols) => { J[k] = { ...(J[k] || {}), cols: { ...((J[k] || {}).cols || {}), ...cols } }; };
  const rt = n => Object.fromEntries(CATS.map((c, i) => ['r' + c[0], String(Math.max(1, Math.min(5, n + (i % 3 === 0 ? 1 : i % 4 === 1 ? -1 : 0))))]));
  mk('weekly', { weeks: [-5, -4, -3, -2, -1].map((n, i) => ({ id: u(), week: iso(addDays(mon, 7 * n)), who: 'Child with parent', word: ['Busy', 'Proud', 'Tired', 'Curious', 'Calm'][i], mood: ['Good', 'Great', 'Okay', 'Good', 'Great'][i], rating: [7, 9, 6, 8, 9][i], aacad: 'Spelling test went well.', achar: 'I owned up about the broken cup.', asoc: 'Played with Ada at break.', tbest: 'Art club.', thard: 'Fractions homework.', intent: 'Read before bed every night.' })) });
  mk('monthly', { months: [{ id: u(), date: D2(-35), who: 'Child with parent', m1acad: 'Reading levelled up.', m2acad: 'Times tables.', proud: 'Finishing the poster.', sentence: 'A month of small wins.', single: 'Practise times tables for five minutes a day.' }] });
  mk('quarterly', { quarters: [{ id: u(), word: 'Growing', q: 'Q' + (Math.floor(((t.getMonth() + 9) % 12) / 3) + 1), year: t.getFullYear() - (t.getMonth() < 3 ? 1 : 0), date: D2(-90), who: 'Child with parent', overall: 7, ...rt(3), single: 'Ask for help sooner.' }, { id: u(), word: 'Steady', q: 'Q' + (Math.floor(((t.getMonth() + 6) % 12) / 3) + 1), year: t.getFullYear() - (t.getMonth() < 6 ? 1 : 0), date: D2(-180), who: 'Child with parent', overall: 6, ...rt(2), single: 'Join one new club.' }] });
  mk('annual', { years: [{ id: u(), word: 'Discovery', year: t.getFullYear() - 1, age: 8, date: D2(-300), who: 'Child with parent', overall: 8, ...rt(3), yproud: 'The insect field guide.', vision: 'Next year I want to learn to swim well and write a story.' }] });
  mk('family', { children: [{ id: u(), name: 'Mara', year: t.getFullYear() - 1, age: 8, word: 'Discovery', rating: 8, summary: 'The year Mara found her own interests and started owning them.' }], family: [{ id: u(), name: 'Okafor', year: t.getFullYear() - 1, date: D2(-320), who: 'Both parents, Mara', theme: 'Together', defining: 'The summer camping trip.', wgreat: 'Eating dinner together five nights a week.', vvision: 'A calmer, more outdoorsy year.', vtheme: 'Outside', changed: 'Moving Mara\'s bedtime earlier.' }] });
}
