// Financial Literacy & Future Planning OS: data container and helpers. All data stays per child, in the browser.
export function fin(data) {
  const x = data.finance || (data.finance = {});
  if (!x.journals) x.journals = {};
  return x;
}
export const colOf = (data, key, col) => (((fin(data).journals[key] || { cols: {} }).cols || {})[col]) || [];
export const uid2 = p => p + Math.random().toString(36).slice(2, 9);
export const gbp = n => '£' + (Math.round((+n || 0) * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: (Math.round((+n || 0) * 100) % 100) ? 2 : 0, maximumFractionDigits: 2 });
// Future value of a regular monthly contribution with monthly compounding.
export const fv = (pv, pmt, rate, years) => { const i = rate / 1200, n = Math.round(years * 12); if (!i) return pv + pmt * n; const g = Math.pow(1 + i, n); return pv * g + pmt * (g - 1) / i; };
export const needMonthly = (target, pv, rate, years) => { const i = rate / 1200, n = Math.round(years * 12); if (n <= 0) return 0; const g = Math.pow(1 + i, n); const rest = target - pv * g; if (rest <= 0) return 0; return i ? rest * i / (g - 1) : rest / n; };
