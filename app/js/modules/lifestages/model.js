// Life Stages & Family Essentials: data container and helpers. All data stays per child, in the browser.
export function life(data) {
  const x = data.lifestages || (data.lifestages = {});
  if (!x.journals) x.journals = {};
  if (!x.basics) x.basics = {};
  return x;
}
export const colOf = (data, key, col) => (((life(data).journals[key] || { cols: {} }).cols || {})[col]) || [];
