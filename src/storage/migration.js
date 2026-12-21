// One-time upgrade of a family from the old single document (schema v2) to v3 (docs/data-model.md).
// The backup download and the "upgrade now?" question belong to the UI; this module only writes.

import { schemaVersionOf } from "../domain/family.js";
import { DATA_SCHEMA_VERSION } from "../domain/limits.js";
import { fetchFamilyTree } from "./family-tree.js";
import { canonicalJson, familyToDocs } from "./firestore-mapping.js";

// One transaction: if anything changes the family document meanwhile (an old copy of the site on
// another phone), Firestore runs it again with the new data. All or nothing.
// Returns "migrated", or "already" when another device did it first.
export async function copyToV3(ref, email, normalize) {
  const db = window.firebase.firestore();
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new Error("family-missing");
    const data = snap.data();
    if (schemaVersionOf(data) >= DATA_SCHEMA_VERSION) return "already"; // another device did it
    const docs = familyToDocs(normalize(data));
    const now = new Date().toISOString();
    tx.set(ref.collection("legacy").doc("v2"), { ...data, archivedAt: now, archivedBy: email });
    docs.forEach((d, path) => {
      if (path) tx.set(db.doc(`${ref.path}/${path}`), { ...d, createdAt: now, updatedAt: now });
    });
    // The old `children` field stays until the new documents are checked
    tx.update(ref, {
      schemaVersion: DATA_SCHEMA_VERSION,
      childIds: docs.get("").childIds,
      migration: { from: 2, state: "copied", at: now, by: email },
      lastUpdated: now,
    });
    return "migrated";
  });
}

// Reads the new documents and the archived old document back from the server and compares them.
// Equal: removes the old copy (children, activeChildId) from the family document.
export async function verifyMigration(ref, normalize) {
  const fs = window.firebase.firestore;
  const fromServer = { source: "server" };
  const [familySnap, archiveSnap] = await Promise.all([
    ref.get(fromServer),
    ref.collection("legacy").doc("v2").get(fromServer),
  ]);
  if (!familySnap.exists || !archiveSnap.exists) return false;
  const tree = await fetchFamilyTree(ref, familySnap.data(), normalize, fromServer);
  const expected = canonicalJson(Object.fromEntries(familyToDocs(normalize(archiveSnap.data()))));
  const actual = canonicalJson(Object.fromEntries(familyToDocs(tree.family)));
  if (expected !== actual) {
    console.warn("Upgrade check: the new documents differ from the old one", {
      expected: JSON.parse(expected),
      actual: JSON.parse(actual),
    });
    return false;
  }
  const now = new Date().toISOString();
  await ref.update({
    children: fs.FieldValue.delete(),
    activeChildId: fs.FieldValue.delete(),
    "migration.state": "verified",
    "migration.verifiedAt": now,
    lastUpdated: now,
  });
  return true;
}
