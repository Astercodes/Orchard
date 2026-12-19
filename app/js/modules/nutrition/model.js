// Nutrition & Growth Center: data container and shared helpers. All data stays per child, in the browser.
import { today, parse } from '../../lib/dates.js';
export function nut(data) {
  const x = data.nutrition || (data.nutrition = {});
  if (!x.journals) x.journals = {};
  if (!x.profile) x.profile = { sex: 'Girl', p1: '', p2: '', bw: '', bl: '', bh: '', gest: '', gp: '', hv: '', diet: '', plan: '', wean: '', approach: '' };
  return x;
}
export const colOf = (data, key, col) => (((nut(data).journals[key] || { cols: {} }).cols || {})[col]) || [];
export const ageMonths = (dob, on) => dob ? Math.max(0, Math.round(((on ? parse(on) : today()) - parse(dob)) / 2.6298e9 * 10) / 10) : 0;
export const uid2 = p => p + Math.random().toString(36).slice(2, 9);
