// Whole-family reads and writes in Firestore (the family document with all its children and missions):
// creating a family, reading one completely, deleting one. Used when signing up, joining and upgrading.

import { schemaVersionOf } from "../domain/family.js";
import { DATA_SCHEMA_VERSION } from "../domain/limits.js";
import { familyFromDocs, familyToDocs } from "./firestore-mapping.js";

const db = () => window.firebase.firestore();

// A new family: the family document with only this parent, its first child and mission, in one batch
export async function createFamilyInCloud(ref, fam, user) {
  const now = new Date().toISOString();
  const docs = familyToDocs(fam);
  const batch = db().batch();
  batch.set(ref, {
    schemaVersion: DATA_SCHEMA_VERSION,
    memberEmails: [(user.email || "").toLowerCase()],
    ownerUid: user.uid,
    childIds: docs.get("").childIds,
    createdAt: now,
    lastUpdated: now,
  });
  docs.forEach((data, path) => {
    if (path) batch.set(db().doc(`${ref.path}/${path}`), { ...data, createdAt: now, updatedAt: now });
  });
  await batch.commit();
}

// Reads a whole family once (all children and missions). paths = every document under it.
// normalize: a raw family → the sanitized in-memory family
export async function fetchFamilyTree(ref, data, normalize, getOptions) {
  if (schemaVersionOf(data) < DATA_SCHEMA_VERSION) return { family: normalize(data), paths: [] };
  const kids = await ref.collection("children").get(getOptions);
  const childDocs = new Map();
  const missionDocs = new Map();
  const paths = [];
  await Promise.all(
    kids.docs.map(async (kid) => {
      childDocs.set(kid.id, kid.data());
      paths.push(`children/${kid.id}`);
      const missions = await kid.ref.collection("missions").get(getOptions);
      missionDocs.set(kid.id, new Map(missions.docs.map((m) => [m.id, m.data()])));
      missions.docs.forEach((m) => paths.push(`children/${kid.id}/missions/${m.id}`));
    })
  );
  return { family: normalize(familyFromDocs(data, childDocs, missionDocs)), paths };
}

// Deletes a whole family in one batch: children, missions, the upgrade archive, then the family
// document (the rules allow that only for its last parent)
export async function deleteFamilyTree(ref, paths) {
  const batch = db().batch();
  paths.forEach((p) => batch.delete(db().doc(`${ref.path}/${p}`)));
  batch.delete(ref.collection("legacy").doc("v2"));
  batch.delete(ref);
  await batch.commit();
}
