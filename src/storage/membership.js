// Who belongs to a family: the ONLY writes to memberEmails, invite and joinCode (data-model v3: content
// sync never touches them). Each is a small targeted update of the family document; firestore.rules
// allow members only to remove e-mails, and a joining parent only to add their own, with a valid invite.

import { schemaVersionOf } from "../domain/family.js";
import { DATA_SCHEMA_VERSION } from "../domain/limits.js";
import { idList } from "./firestore-mapping.js";

export const FAMILIES_COLLECTION = "families";

const firestore = () => window.firebase.firestore;

export function familyRef(familyId) {
  return firestore()().collection(FAMILIES_COLLECTION).doc(familyId);
}

// A new family document with an automatic id
export function newFamilyRef() {
  return firestore()().collection(FAMILIES_COLLECTION).doc();
}

// The families this e-mail belongs to (at most 10)
export async function findMyFamilies(email) {
  const snap = await firestore()().collection(FAMILIES_COLLECTION).where("memberEmails", "array-contains", email).limit(10).get();
  return snap.docs;
}

// Adds this parent to the invited family. The rules allow it only with the family's current,
// unexpired code, and the same write removes the invite, so each invite works once.
// A refusal is not reported here: the caller sees it from the membership query.
export async function acceptFamilyInvite(pending, email) {
  try {
    await familyRef(pending.familyId).update({
      memberEmails: firestore().FieldValue.arrayUnion(email),
      joinCode: pending.code,
      invite: firestore().FieldValue.delete(),
    });
  } catch (err) {
    console.warn("Family invite update was refused (used, cancelled or expired)", err && err.code);
  }
}

// Children's names per family, for the family switcher (only needed with 2 families or more)
export async function describeFamilies(docs) {
  return Promise.all(
    docs.map(async (doc) => {
      const d = doc.data() || {};
      let kids = [];
      if (schemaVersionOf(d) < DATA_SCHEMA_VERSION) {
        kids = Array.isArray(d.children) ? d.children.map((c) => c && c.name) : [];
      } else if (docs.length > 1) {
        try {
          const snap = await doc.ref.collection("children").get();
          const names = new Map(snap.docs.map((c) => [c.id, c.data().name]));
          kids = idList(d.childIds).map((id) => names.get(id));
        } catch {
          kids = [];
        }
      }
      return {
        id: doc.id,
        kids: kids.filter((k) => typeof k === "string" && k).map((k) => k.slice(0, 60)),
        members: Array.isArray(d.memberEmails) ? d.memberEmails.length : 0,
        lastUpdated: typeof d.lastUpdated === "string" ? d.lastUpdated : "",
      };
    })
  );
}

function updateFamilyDoc(ref, fields) {
  return ref.update({ ...fields, lastUpdated: new Date().toISOString() });
}

export function saveInvite(ref, invite) {
  return updateFamilyDoc(ref, { invite });
}

export function cancelInvite(ref) {
  return updateFamilyDoc(ref, { invite: firestore().FieldValue.delete() });
}

// Removing another parent, or leaving (one's own e-mail)
export function removeMember(ref, email) {
  return updateFamilyDoc(ref, { memberEmails: firestore().FieldValue.arrayRemove(email) });
}
