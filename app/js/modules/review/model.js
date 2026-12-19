// Parent-Child Review System: data container and helpers. All data stays per child, in the browser.
export function rev(data) {
  const x = data.review || (data.review = {});
  if (!x.journals) x.journals = {};
  return x;
}
export const colOf = (data, key, col) => (((rev(data).journals[key] || { cols: {} }).cols || {})[col]) || [];
export const uid2 = p => p + Math.random().toString(36).slice(2, 9);
