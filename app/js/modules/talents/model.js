// Talents & Interests Discovery: data container and helpers. All data stays per child, in the browser.
export function tal(data) {
  const x = data.talents || (data.talents = {});
  if (!x.journals) x.journals = {};
  return x;
}
export const colOf = (data, key, col) => (((tal(data).journals[key] || { cols: {} }).cols || {})[col]) || [];
export const uid2 = p => p + Math.random().toString(36).slice(2, 9);
export const yrOf = d => d ? String(d).slice(0, 4) : '';
export const weeksBetween = (a, b) => Math.max(0, Math.floor((b - a) / 6.048e8));
