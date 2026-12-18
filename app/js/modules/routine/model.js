// Routine & Discipline Hub: data container and shared helpers.
import { uid } from '../../lib/dom.js';
import { MORNING_STEPS, EVENING_STEPS } from './bank.js';

export function rou(data) {
  const r = data.routine || (data.routine = {});
  if (!r.journals) r.journals = {};
  if (!r.rt) r.rt = { wake: '07:00', depart: '08:30', eveStart: '17:00', bed: '20:30', morning: MORNING_STEPS.map(s => step(s)), evening: EVENING_STEPS.map(s => step(s)), child: {}, pilot: [], refine: {}, care: {} };
  if (!r.sched) r.sched = { term: '', week: {}, holiday: {} };
  if (!r.charter) r.charter = { established: '', version: 1, review: '', values: ['', '', '', '', ''], treat: ['', '', '', ''], conflict: ['', '', ''], believe: ['', '', ''], motto: '', member: ['You are always welcome home, no matter what.'], signed: [], archive: [] };
  if (!r.screen) r.screen = { date: '', review: '', why: {}, allow: {}, zones: {}, content: {}, earn: {}, viol: [], reviews: [], mission: '' };
  return r;
}
export const step = s => ({ id: uid('st'), task: s[0], owner: s[1], mins: s[2], notes: s[3], screen: s[4] || '', pri: s[5] || '1' });
export const toMin = t => { const [a, b] = (t || '0:0').split(':').map(Number); return a * 60 + (b || 0); };
export const fromMin = m => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'pm' : 'am'; return `${h % 12 || 12}:${String(mm).padStart(2, '0')} ${ap}`; };
