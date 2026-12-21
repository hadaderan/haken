// Schema v3 (docs/data-model.md): the in-memory family ⇄ its Firestore documents, and the diff that
// turns a change into targeted field-path updates. PURE: no Firebase, no browser globals.
// Paths are relative to families/{id}: "" is the family document, then children/{c}, children/{c}/missions/{m}.

import { asObj } from "../domain/sanitize.js";

// ---------- Cloud storage: Firestore, schema version 3 (docs/data-model.md) ----------
// In memory the app keeps the whole family, as before. In Firestore it is split into
//   families/{id}  →  children/{childId}  →  missions/{missionId}
// familyToDocs() and familyFromDocs() translate between the two. saveFamily() sends only what
// changed since the last state received from the server (the "shadow"), as targeted updates.
export const MAP_FIELDS = new Set(["items", "redemptions", "words", "storyProgress", "customStories"]);

export const ID_LIST_FIELDS = new Set(["childIds", "missionIds"]);

export function idList(v) {
  return Array.isArray(v) ? Array.from(new Set(v.filter((x) => typeof x === "string" && x))) : [];
}

// JSON with sorted object keys, so equal data always gives equal text
export function canonicalJson(v) {
  return JSON.stringify(v, (key, val) =>
    val && typeof val === "object" && !Array.isArray(val)
      ? Object.keys(val)
          .sort()
          .reduce((o, k) => {
            o[k] = val[k];
            return o;
          }, {})
      : val
  );
}

// New map entries get the next `order`; existing ones keep theirs, so a deletion never renumbers
export function assignOrder(list) {
  const isNum = (o) => typeof o === "number" && Number.isFinite(o);
  let max = list.reduce((m, e) => (isNum(e.order) ? Math.max(m, e.order) : m), -1);
  list.forEach((e) => {
    if (!isNum(e.order)) {
      max += 1;
      e.order = max;
    }
  });
}

export function missionToDoc(m) {
  assignOrder(m.redeemedHistory);
  assignOrder(m.difficultWords);
  assignOrder(m.customStories);
  const byId = (list, fn) => Object.fromEntries(list.map((e) => [String(e.id), fn(e)]));
  const withoutId = ({ id, ...rest }) => rest;
  // JSON round-trip drops `undefined`, which Firestore rejects
  return JSON.parse(
    JSON.stringify({
      type: m.type,
      title: m.title,
      icon: m.icon,
      stickersPerToken: m.stickersPerToken,
      dailyStickerLimit: m.dailyStickerLimit,
      albumArtStyle: m.albumArtStyle,
      prizeTiers: m.prizeTiers,
      items: byId(m.items, withoutId),
      redemptions: byId(m.redeemedHistory, withoutId),
      words: byId(m.difficultWords, withoutId),
      storyProgress: m.storyProgress || {},
      // A page is a list of lines; Firestore can't nest lists, so each page is {lines: [...]}
      customStories: byId(m.customStories, ({ id, pages, ...rest }) => ({
        ...rest,
        pages: pages.map((lines) => ({ lines })),
      })),
    })
  );
}

// The family's documents, by path relative to families/{id} ("" is the family document).
// Membership and the invite are not part of it: only their own targeted updates change them.
export function familyToDocs(fam) {
  const docs = new Map();
  docs.set("", { childIds: fam.children.map((c) => c.id) });
  fam.children.forEach((child) => {
    docs.set(`children/${child.id}`, {
      name: child.name,
      avatar: child.avatar,
      missionIds: child.missions.map((m) => m.id),
    });
    child.missions.forEach((m) => docs.set(`children/${child.id}/missions/${m.id}`, missionToDoc(m)));
  });
  return docs;
}

export function missionFromDoc(id, d) {
  const entries = (obj) => Object.entries(asObj(obj) || {}).map(([key, v]) => ({ ...(asObj(v) || {}), id: key }));
  const byOrder = (a, b) => (Number(a.order) || 0) - (Number(b.order) || 0) || String(a.id).localeCompare(String(b.id));
  return {
    ...d,
    id,
    items: entries(d.items).sort((a, b) => Number(a.id) - Number(b.id)),
    redeemedHistory: entries(d.redemptions).sort(byOrder),
    difficultWords: entries(d.words).sort(byOrder),
    customStories: entries(d.customStories).sort(byOrder),
    storyProgress: asObj(d.storyProgress) || {},
  };
}

// The in-memory family from the family document and its children and missions
// (still raw: normalizeFamily sanitizes it). childIds / missionIds decide what exists and its order.
export function familyFromDocs(familyData, childDocs, missionDocs) {
  return {
    ...familyData,
    children: idList(familyData.childIds)
      .filter((cid) => childDocs.has(cid))
      .map((cid) => {
        const c = childDocs.get(cid) || {};
        const missions = missionDocs.get(cid) || new Map();
        return {
          id: cid,
          name: c.name,
          avatar: c.avatar,
          missions: idList(c.missionIds)
            .filter((mid) => missions.has(mid))
            .map((mid) => missionFromDoc(mid, missions.get(mid))),
        };
      }),
  };
}

// What changed in one document: whole fields, single map entries (items.7, words.hw_1…), or
// ids added to / removed from childIds / missionIds (merged with other devices' changes).
export function diffFields(prev, next) {
  const changes = [];
  new Set([...Object.keys(prev), ...Object.keys(next)]).forEach((key) => {
    const a = prev[key];
    const b = next[key];
    if (!(key in next)) {
      changes.push({ path: [key], del: true });
      return;
    }
    if (MAP_FIELDS.has(key) && asObj(a) && asObj(b)) {
      new Set([...Object.keys(a), ...Object.keys(b)]).forEach((sub) => {
        if (!(sub in b)) changes.push({ path: [key, sub], del: true });
        else if (canonicalJson(a[sub]) !== canonicalJson(b[sub])) changes.push({ path: [key, sub], value: b[sub] });
      });
      return;
    }
    if (canonicalJson(a) === canonicalJson(b)) return;
    if (ID_LIST_FIELDS.has(key) && Array.isArray(a) && Array.isArray(b)) {
      const removed = a.filter((x) => !b.includes(x));
      const added = b.filter((x) => !a.includes(x));
      const sameOrder = canonicalJson(a.filter((x) => b.includes(x))) === canonicalJson(b.filter((x) => a.includes(x)));
      if (sameOrder && !added.length) {
        changes.push({ path: [key], remove: removed });
        return;
      }
      if (sameOrder && !removed.length && canonicalJson(b.slice(0, a.length)) === canonicalJson(a)) {
        changes.push({ path: [key], union: added });
        return;
      }
    }
    changes.push({ path: [key], value: b });
  });
  return changes;
}

export function diffDocs(before, after) {
  const ops = [];
  after.forEach((data, path) => {
    const prev = before.get(path);
    if (!prev) {
      ops.push({ kind: "set", path, data });
    } else {
      const fields = diffFields(prev, data);
      if (fields.length) ops.push({ kind: "update", path, fields });
    }
  });
  before.forEach((_, path) => {
    if (!after.has(path)) ops.push({ kind: "delete", path });
  });
  return ops;
}

// ---------- Pure pieces of the live sync (src/storage/firestore.js) ----------

// The documents childIds / missionIds name that have not arrived yet (a rebuild waits for them)
export function missingDocs(familyData, childDocs, missionDocs, missionsLoaded) {
  const missing = [];
  idList(familyData.childIds).forEach((cid) => {
    const child = childDocs.get(cid);
    if (!child || !missionsLoaded.has(cid)) {
      missing.push(cid);
      return;
    }
    idList(child.missionIds).forEach((mid) => {
      if (!missionDocs.get(cid)?.has(mid)) missing.push(`${cid}/${mid}`);
    });
  });
  return missing;
}

// The shadow holds only documents that really exist on the server, with childIds / missionIds
// exactly as stored, so the next save also cleans up ids whose documents are missing.
export function shadowFromServer(fam, familyData, childDocs, missionDocs) {
  const shadow = new Map();
  familyToDocs(fam).forEach((data, path) => {
    const parts = path.split("/"); // children/{childId}/missions/{missionId}
    if (!path) {
      shadow.set("", { ...data, childIds: idList(familyData.childIds) });
    } else if (parts.length === 2) {
      const raw = childDocs.get(parts[1]);
      if (raw) shadow.set(path, { ...data, missionIds: idList(raw.missionIds) });
    } else if (missionDocs.get(parts[1])?.has(parts[3])) {
      shadow.set(path, data);
    }
  });
  return shadow;
}

// Splits diff operations into batches. The security rules of one batch may look up at most 20
// documents (the family, plus the child of each mission written), so a batch holds the documents
// of at most 8 children, and at most 450 operations. The family document goes first: a new child
// must be in its childIds.
export function planBatches(ops) {
  const groups = new Map([["", []]]);
  ops.forEach((op) => {
    const key = op.path ? op.path.split("/")[1] : "";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(op);
  });
  const batches = [];
  let current = null;
  groups.forEach((groupOps, key) => {
    if (!groupOps.length) return;
    if (!current || current.ops.length + groupOps.length > 450 || current.children.size >= 8) {
      current = { ops: [], children: new Set() };
      batches.push(current);
    }
    current.ops.push(...groupOps);
    if (key) current.children.add(key);
  });
  return batches.map((b) => b.ops);
}
