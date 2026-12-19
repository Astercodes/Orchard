// Character & Values OS: data container and helpers. All data stays per child, in the browser.
export function chr(data) {
  const x = data.character || (data.character = {});
  if (!x.journals) x.journals = {};
  return x;
}
export const colOf = (data, key, col) => (((chr(data).journals[key] || { cols: {} }).cols || {})[col]) || [];
export const uid2 = p => p + Math.random().toString(36).slice(2, 9);
