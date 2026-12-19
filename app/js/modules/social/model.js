// Social Life & Friendship: data container and helpers. All data stays per child, in the browser.
export function soc(data) {
  const x = data.social || (data.social = {});
  if (!x.journals) x.journals = {};
  return x;
}
export const colOf = (data, key, col) => (((soc(data).journals[key] || { cols: {} }).cols || {})[col]) || [];
export const uid2 = p => p + Math.random().toString(36).slice(2, 9);
