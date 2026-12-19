// Memory & Legacy Vault: data container and helpers. All data stays per child, in the browser.
export function mem(data) {
  const x = data.memory || (data.memory = {});
  if (!x.journals) x.journals = {};
  return x;
}
export const colOf = (data, key, col) => (((mem(data).journals[key] || { cols: {} }).cols || {})[col]) || [];
export const uid2 = p => p + Math.random().toString(36).slice(2, 9);
