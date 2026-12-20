// One-time tidy-up when a feature that lived in two places is merged into one. Keeps what the family already wrote.
export function mergeDuplicates(store) {
  let changed = false;
  for (const c of store.state.children) {
    const d = store.state.data[c.id]; if (!d || d._merged1) continue;
    const old = (((d.nutrition || {}).journals || {}).intolerance || {}).cols || {};
    const list = old.allergens || [];
    if (list.length) {
      const h = (d.health = d.health || {}), j = (h.journals = h.journals || {}), a = (j.allergy = j.allergy || { cols: {} }); a.cols = a.cols || {};
      const dest = a.cols.allergens = a.cols.allergens || [], have = new Set(dest.map(x => (x.allergen || '').toLowerCase()));
      for (const x of list) if (x.allergen && x.kind !== 'Outgrown' && !have.has(x.allergen.toLowerCase())) dest.push({ id: x.id, allergen: x.allergen, type: 'Food', confirm: /Suspected/.test(x.kind || '') ? 'Suspected' : 'Yes: clinical history', test: x.method || '', sev: ({ Mild: '1: Mild', Moderate: '2: Moderate', Severe: '3: Severe', Anaphylaxis: '4: Anaphylaxis' })[x.sev] || x.sev || '', epi: x.epi === 'Yes' ? 'Yes' : 'No', notes: [x.kind, x.notes].filter(Boolean).join('. ') });
    }
    d._merged1 = 1; changed = true;
  }
  if (changed) store.save();
}

// Bucket List moved to the 377-item workbook list. Keep anything the family already did or wrote as custom items.
export async function migrateBucket(store) {
  const { seedItems, phaseOfAge, PHASES } = await import('../modules/memory/bucket-data.js');
  let changed = false;
  for (const c of store.state.children) {
    const col = (((store.state.data[c.id] || {}).memory || {}).journals || {}).bucket;
    const old = col && col.cols && col.cols.items;
    if (!old || !old.length || old.some(x => x.phase)) continue;
    const age = c.dob ? Math.floor((Date.now() - new Date(c.dob)) / 3.156e10) : null;
    const lab = PHASES[Math.min(5, phaseOfAge(age))].label;
    const keep = old.filter(x => x.status === 'Done' || x.status === 'Planned' || x.story || x.custom).map(x => ({ id: x.id, phase: lab, area: 'Experiences', item: x.item, status: x.status === 'Done' ? 'Done' : x.status === 'Planned' ? 'In progress' : 'Not started', date: x.date || '', photo: 'No', notes: x.story || '', custom: true }));
    col.cols.items = [...seedItems(), ...keep]; changed = true;
  }
  if (changed) store.save();
}
