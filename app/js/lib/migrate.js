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
