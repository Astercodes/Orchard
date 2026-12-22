// Splits a module's data into one record per item and puts it back together exactly.
// Arrays of objects become one record per item; large keyed maps are walked into; everything else stays with its parent.
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const isRecs = v => Array.isArray(v) && v.length > 0 && v.every(isObj);
const MAX_DEPTH = 3;

export function shard(root) {
  const out = [];
  (function walk(node, path, depth) {
    const doc = {};
    for (const [k, v] of Object.entries(node)) {
      if (isRecs(v)) { v.forEach((x, i) => out.push({ path: JSON.stringify([...path, k, i]), doc: x })); doc[k] = { $arr: v.length }; }
      else if (isObj(v) && depth < MAX_DEPTH && Object.keys(v).length && !('$arr' in v) && !('$obj' in v)) { walk(v, [...path, k], depth + 1); doc[k] = { $obj: 1 }; }
      else doc[k] = v;
    }
    out.push({ path: JSON.stringify(path), doc });
  })(root, [], 0);
  return out;
}

export function unshard(rows) {
  const by = new Map(rows.map(r => [r.path, r.doc]));
  const build = path => {
    const doc = by.get(JSON.stringify(path)); if (!doc) return undefined;
    const o = {};
    for (const [k, v] of Object.entries(doc)) {
      if (isObj(v) && '$arr' in v && Object.keys(v).length === 1) o[k] = Array.from({ length: v.$arr }, (_, i) => by.get(JSON.stringify([...path, k, i])));
      else if (isObj(v) && '$obj' in v && Object.keys(v).length === 1) o[k] = build([...path, k]);
      else o[k] = v;
    }
    return o;
  };
  return build([]);
}

// A module stored as a list (such as milestones) is wrapped so it can be split like any other.
export const shardAny = v => shard(Array.isArray(v) ? { $list: v } : v);
export const unshardAny = rows => { const o = unshard(rows); return o && Array.isArray(o.$list) && Object.keys(o).length === 1 ? o.$list : o; };
