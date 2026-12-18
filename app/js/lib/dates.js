export const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export const MON = MONTHS.map(m => m.slice(0, 3));
export const DAY = 86400000;
export const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = s => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const monthKey = (y, m) => `${y}-${String(m + 1).padStart(2, '0')}`;
export const curMonthKey = () => { const t = today(); return monthKey(t.getFullYear(), t.getMonth()); };
export const parseMonthKey = k => { const [y, m] = k.split('-').map(Number); return { y, m: m - 1 }; };
export const shiftMonth = (k, n) => { const { y, m } = parseMonthKey(k); const d = new Date(y, m + n, 1); return monthKey(d.getFullYear(), d.getMonth()); };
export const monthLabel = k => { const { y, m } = parseMonthKey(k); return `${MONTHS[m]} ${y}`; };
export const daysInMonth = k => { const { y, m } = parseMonthKey(k); return new Date(y, m + 1, 0).getDate(); };
export const mondayOf = d => { const x = new Date(d); const w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); x.setHours(0, 0, 0, 0); return x; };
export const diffDays = (a, b) => Math.round((a - b) / DAY);
export const fmt = (d, o = { day: 'numeric', month: 'short' }) => d ? d.toLocaleDateString('en-GB', o) : '';
export const fmtLong = d => fmt(d, { day: 'numeric', month: 'long', year: 'numeric' });
export const quarterOf = d => Math.floor(d.getMonth() / 3) + 1;
export const quarterKey = (y, q) => `${y}-Q${q}`;
export const quarterStart = (y, q) => new Date(y, (q - 1) * 3, 1);
export const quarterEnd = (y, q) => new Date(y, q * 3, 0);
export function ageOn(dob, on = today()) {
  const b = parse(dob); if (!b) return null;
  let a = on.getFullYear() - b.getFullYear();
  if (on.getMonth() < b.getMonth() || (on.getMonth() === b.getMonth() && on.getDate() < b.getDate())) a--;
  return a;
}
