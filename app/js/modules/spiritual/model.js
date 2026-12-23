// Spiritual Development: data container and helpers. Everything stays per child. Faith-neutral by design: it serves any tradition, a mix of traditions, or none.
export function spi(data) {
  const x = data.spiritual || (data.spiritual = {});
  if (!x.journals) x.journals = {};
  return x;
}
export const colOf = (data, key, col) => (((spi(data).journals[key] || { cols: {} }).cols || {})[col]) || [];
