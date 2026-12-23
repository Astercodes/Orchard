import { learningReminders } from '../learning/reminders.js';
import { cognitiveReminders } from '../cognitive/reminders.js';
import { routineReminders } from '../routine/reminders.js';
import { healthReminders } from '../health/reminders.js';
import { nutritionReminders } from '../nutrition/reminders.js';
import { socialReminders } from '../social/reminders.js';
import { characterReminders } from '../character/reminders.js';
import { financeReminders } from '../finance/reminders.js';
import { talentReminders } from '../talents/reminders.js';
import { spiritReminders } from '../spiritual/reminders.js';
import { lifeReminders } from '../lifestages/reminders.js';
import { memoryReminders } from '../memory/reminders.js';
import { reviewReminders } from '../review/reminders.js';
// Computes in-app reminders from live data (stand-in for push notifications).
import { today, parse, diffDays, curMonthKey, daysInMonth, quarterOf, quarterKey, mondayOf, addDays } from '../../lib/dates.js';
import { store } from '../../lib/store.js';
import { academicReminders } from '../academic/reminders.js';

export function reminders(childId) {
  const d = store.data(childId); if (!d) return [];
  const out = []; const t = today(), mk = curMonthKey(), day = t.getDate(), y = t.getFullYear();
  const sheet = d.monthly[mk]; const goals = sheet ? sheet.goals : [];
  if (!goals.length) out.push({ k: 'm0', tone: 'blue', icon: 'calendar', title: 'Set this month\'s goals', text: 'Open the sheet and write 1 to 3 goals per life area.', href: '#/goal-planning/monthly' });
  else {
    const unrev = goals.filter(g => !g.mid || g.mid === 'none').length;
    if (day >= 14 && unrev && day <= daysInMonth(mk) - 3) out.push({ k: 'm14', tone: day <= 16 ? 'amber' : 'red', icon: 'clock', title: day <= 16 ? 'Mid-month check-in window is open' : 'Mid-month check-in is overdue', text: `${unrev} goal${unrev > 1 ? 's' : ''} not reviewed. A goal off track on day 15 can still be recovered.`, href: '#/goal-planning/monthly' });
    const open = goals.filter(g => !g.status || g.status === 'notstarted').length;
    if (day >= daysInMonth(mk) - 2 && open) out.push({ k: 'mend', tone: 'amber', icon: 'checkCircle', title: 'Mark month-end status', text: `${open} goal${open > 1 ? 's' : ''} still need an honest verdict.`, href: '#/goal-planning/monthly' });
  }
  const an = d.annual[y];
  if (!an || !an.vision || !an.vision.become) out.push({ k: 'a0', tone: 'blue', icon: 'target', title: `Write the ${y} annual vision`, text: 'Vision precedes planning. Set aside a full quiet hour.', href: '#/goal-planning/annual/vision' });
  const mth = t.getMonth(), inWindow = [3, 6, 9].includes(mth) ? day <= 14 : (mth === 11 && day >= 10);
  if (an && inWindow) { const q = mth === 11 ? 4 : mth / 3; out.push({ k: 'aq' + q, tone: 'amber', icon: 'target', title: `Quarterly checkpoint: Q${q} review`, text: '20 to 30 minutes. Is each goal still the right goal?', href: '#/goal-planning/annual/quarterly' }); }
  const sp = d.sprints[quarterKey(y, quarterOf(t))];
  if (sp && sp.start) {
    const wk = Math.floor(diffDays(t, parse(sp.start)) / 7) + 1;
    [4, 8, 13].forEach(n => { if (wk >= n && !(sp.checkins && sp.checkins[n] && sp.checkins[n].done)) out.push({ k: 'sp' + n, tone: 'amber', icon: 'rocket', title: `Sprint week ${n} check-in due`, text: n < 13 ? 'Complete it to unlock the next phase.' : 'Close the quarter with honest accounting.', href: '#/goal-planning/sprint/checkins' }); });
  }
  const hk = d.habits[mk];
  if (!hk || !hk.selected || !hk.selected.length) out.push({ k: 'h0', tone: 'blue', icon: 'checkCircle', title: 'Set up this month\'s habits', text: 'A 15-minute parent and child ritual: choose 5 to 15 habits.', href: '#/goal-planning/habits/setup' });
  else if (store.state.settings.role === 'child') { const n = (hk.selected || []).filter(h => !(hk.ticks[h.id] || []).includes(day)).length; if (n) out.push({ k: 'ht', tone: 'amber', icon: 'flame', title: `${n} habit${n > 1 ? 's' : ''} left today`, text: 'Keep your streak going!', href: '#/goal-planning/habits' }); }
  (d.milestones || []).forEach(m => {
    const days = diffDays(parse(m.date), t);
    if (days >= 0 && days <= 42 && !(m.celebration && m.celebration.how)) out.push({ k: 'mc' + m.id, tone: 'amber', icon: 'gift', title: `Plan the celebration for ${m.name}`, text: 'Plan it before the day, so it happens whatever the result.', href: `#/goal-planning/milestone/${m.id}/celebration` });
    if (days >= 0 && days <= 14) out.push({ k: 'mday' + m.id, tone: 'red', icon: 'flag', title: `${m.name} in ${days} day${days === 1 ? '' : 's'}`, text: 'Check the readiness tracker and the day checklists.', href: `#/goal-planning/milestone/${m.id}/day` });
    if (days < 0 && days >= -7 && !(m.reflection && m.reflection.day)) out.push({ k: 'mr' + m.id, tone: 'blue', icon: 'edit', title: `Reflect on ${m.name}`, text: 'Complete the reflection within 48 hours while it is fresh.', href: `#/goal-planning/milestone/${m.id}/reflection` });
  });
  try { out.push(...academicReminders(d, store.state.settings.role)); } catch (e) { console.warn('academic reminders', e); }
  try { out.push(...routineReminders(d, store.state.settings.role)); } catch (e) { console.warn('routine reminders', e); }
  try { out.push(...healthReminders(d, store.state.settings.role)); } catch (e) { console.warn('health reminders', e); }
  try { out.push(...nutritionReminders(d, store.state.settings.role, store.state.children.find(c => c.id === childId))); } catch (e) { console.warn('nutrition reminders', e); }
  try { out.push(...socialReminders(d, store.state.settings.role)); } catch (e) { console.warn('social reminders', e); }
  try { out.push(...characterReminders(d, store.state.settings.role)); } catch (e) { console.warn('character reminders', e); }
  try { out.push(...financeReminders(d, store.state.settings.role, store.state.children.find(c => c.id === childId))); } catch (e) { console.warn('finance reminders', e); }
  try { out.push(...memoryReminders(d, store.state.settings.role, store.state.children.find(c => c.id === childId))); } catch (e) { console.warn('memory reminders', e); }
  try { out.push(...lifeReminders(d, store.state.settings.role, store.state.children.find(c => c.id === childId))); } catch (e) { console.warn('life reminders', e); }
  try { out.push(...spiritReminders(d, store.state.settings.role)); } catch (e) { console.warn('spiritual reminders', e); }
  try { out.push(...talentReminders(d, store.state.settings.role, store.state.children.find(c => c.id === childId))); } catch (e) { console.warn('talent reminders', e); }
  try { out.push(...reviewReminders(d, store.state.settings.role, store.state.children.find(c => c.id === childId))); } catch (e) { console.warn('review reminders', e); }
  try { out.push(...cognitiveReminders(d, store.state.settings.role)); } catch (e) { console.warn('cognitive reminders', e); }
  try { out.push(...learningReminders(d, store.state.settings.role)); } catch (e) { console.warn('learning reminders', e); }
  return out;
}
