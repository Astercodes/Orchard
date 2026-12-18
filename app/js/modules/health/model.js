// Health Vault: data container and shared helpers. All data stays per child, in the browser.
export function hea(data) {
  const x = data.health || (data.health = {});
  if (!x.journals) x.journals = {};
  if (!x.profile) x.profile = { sex: '', nhs: '', blood: '', rh: '', organ: '', version: '1.0', by: '', rel: '', place: '', clin: '', gest: '', bw: '', bl: '', apgar: '', delivery: '', anaes: '', comp: '', neo: '', words: '', walk: '', toilet: '', devc: '', otc: '', epi: 'No', ehcp: '', mh: '', plan: '' };
  return x;
}
export const colOf = (data, key, col) => (((hea(data).journals[key] || { cols: {} }).cols || {})[col]) || [];
// Active medications, allergens and diagnoses feed the emergency card and the one-page summary.
export const activeMeds = data => colOf(data, 'meds', 'history').filter(m => m.status === 'Active' || m.status === 'PRN (as needed)');
export const allergens = data => colOf(data, 'allergy', 'allergens');
export const sevNum = s => +(String(s || '').match(/\d/) || [0])[0];
