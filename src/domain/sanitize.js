// Coercion helpers used by every normalizer. Pure: no browser globals, no clock, no randomness.

// ---------- Shape checks for data from the cloud or a backup file ----------
// Every value that ends up in the page is coerced here, so a bad value can't carry HTML or script.
export function clampInt(v, min, max, fallback) {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

export function cleanStr(v, max) {
  return String(v ?? "").slice(0, max);
}

export function asObj(v) {
  return v && typeof v === "object" && !Array.isArray(v) ? v : null;
}

// Ids become Firestore document ids and map keys: letters, digits, _ and - only
export function safeId(v, fallback) {
  let id = String(v ?? "").replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 60);
  if (/^__.*__$/.test(id)) id = `x${id}`; // reserved by Firestore
  return id || fallback;
}

// Gives each element of a list a unique id (a repeated id would overwrite another document)
export function uniqueIds(list, makeFallback) {
  const seen = new Set();
  list.forEach((el, i) => {
    let id = safeId(el.id, makeFallback(i));
    if (seen.has(id)) {
      let n = 2;
      while (seen.has(`${id}_${n}`)) n += 1;
      id = `${id}_${n}`;
    }
    seen.add(id);
    el.id = id;
  });
  return list;
}

// Map entries in the cloud keep a stable display order in `order` (set once, when created)
export function keepOrder(o) {
  return typeof o.order === "number" && Number.isFinite(o.order) ? { order: o.order } : {};
}
