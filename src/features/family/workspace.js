// Opening this parent's family after sign-in: find their families, join from an invite (with their
// yes), create one if there is none, then connect the live sync.

import { createDefaultFamily, isFamilyUntouched } from "../../domain/family.js";
import {
  LEGACY_LOCAL_KEY,
  PENDING_JOIN_KEY,
  PREFERRED_FAMILY_KEY,
  readKey,
  removeKey,
  writeKey,
} from "../../storage/device.js";
import { createFamilyInCloud, deleteFamilyTree, fetchFamilyTree } from "../../storage/family-tree.js";
import {
  acceptFamilyInvite,
  describeFamilies,
  familyRef,
  findMyFamilies,
  newFamilyRef,
} from "../../storage/membership.js";
import { showToast } from "../../ui/toast.js";
import { confirmJoinFamily, getPendingJoin } from "./join-flow.js";

export function createWorkspace(app) {
  const { domainCtx, renderSyncStatus } = app;

  async function connectUserFamilyWorkspace(user) {
    const email = (user.email || "").toLowerCase();
    app.firebaseMode = "syncing";
    renderSyncStatus();
    app.sync.disconnect();

    try {
      let docs = await findMyFamilies(email);

      // Opened an invite link: join only after the parent agrees (already a member: nothing to ask)
      const pending = email ? getPendingJoin() : null;
      removeKey(PENDING_JOIN_KEY);
      let invitedFamilyId = null;
      let joinedNow = false;
      if (pending) {
        if (docs.some((d) => d.id === pending.familyId)) {
          invitedFamilyId = pending.familyId;
        } else if (confirmJoinFamily()) {
          invitedFamilyId = pending.familyId;
          joinedNow = true;
          await acceptFamilyInvite(pending, email);
          docs = await findMyFamilies(email);
        }
      }

      if (invitedFamilyId) {
        const joined = docs.find((d) => d.id === invitedFamilyId);
        if (joined) {
          writeKey(PREFERRED_FAMILY_KEY, invitedFamilyId);
          // A parent who signed up before the invite has an empty family of their own:
          // remove it (with its children and missions), so there is only the shared family to see.
          const ownEmpty = docs.find(
            (d) =>
              joinedNow &&
              d.id !== invitedFamilyId &&
              d.id === user.uid &&
              (d.data().memberEmails || []).length <= 1
          );
          if (ownEmpty) {
            try {
              const tree = await fetchFamilyTree(ownEmpty.ref, ownEmpty.data(), app.normalizeCloud);
              if (isFamilyUntouched(tree.family)) {
                await deleteFamilyTree(ownEmpty.ref, tree.paths);
                docs = docs.filter((d) => d.id !== ownEmpty.id);
              }
            } catch (err) {
              console.warn("Could not remove the unused family", err && err.code);
            }
          }
          if (joinedNow) {
            const others = (joined.data().memberEmails || []).filter((e) => e !== email);
            showToast(
              others.length
                ? `🎉 הצטרפתם למשפחה! ההורים במשפחה: ${others.join(", ")}`
                : "🎉 הצטרפתם למשפחה! מעכשיו רואים את אותם ילדים ומדבקות"
            );
          }
        } else {
          showToast("ההזמנה כבר לא בתוקף — בקשו מההורה ברקוד הזמנה חדש");
        }
      }

      app.myFamilies = await describeFamilies(docs);

      if (docs.length > 0) {
        const preferredId = readKey(PREFERRED_FAMILY_KEY);
        const preferred = docs.find((d) => d.id === preferredId);
        // No choice saved on this device: this parent's own family, else the most recently used one.
        // (Never rank by member count: that would let someone else's family win.)
        const updatedAt = (d) => String((d.data() || {}).lastUpdated || "");
        const newest = (list) => [...list].sort((a, b) => updatedAt(b).localeCompare(updatedAt(a)))[0];
        const best = newest(docs.filter((d) => (d.data() || {}).ownerUid === user.uid)) || newest(docs);
        app.sync.setRef((preferred || best).ref);
      } else {
        let legacyData = null;
        try {
          const localLegacy = readKey(LEGACY_LOCAL_KEY);
          if (localLegacy) legacyData = JSON.parse(localLegacy);
        } catch {
          legacyData = null;
        }

        app.store.replaceFamily(createDefaultFamily(legacyData, user, domainCtx()), { source: "load" });
        app.sync.setRef(familyRef(user.uid));
        try {
          await createFamilyInCloud(app.sync.ref, app.family, user);
        } catch (err) {
          // A family made earlier under this id that this parent has since left: start a new one
          if (!err || err.code !== "permission-denied") throw err;
          app.sync.setRef(newFamilyRef());
          await createFamilyInCloud(app.sync.ref, app.family, user);
        }

        app.myFamilies = [{ id: app.sync.ref.id, kids: app.family.children.map((c) => c.name), members: 1, lastUpdated: "" }];
        if (legacyData) {
          showToast("הנתונים הקיימים הועברו אוטומטית לחשבון שלך!");
        }
      }

      await app.sync.connect(app.sync.ref);
    } catch (err) {
      app.firebaseMode = "error";
      renderSyncStatus();
      showToast("שגיאה בחיבור לחשבון המשפחתי ב־Firebase");
      console.error(err);
    }
  }

  return { connectUserFamilyWorkspace };
}
