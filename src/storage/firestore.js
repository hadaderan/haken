// Live sync of one family with Firestore, schema v3 (docs/data-model.md).
// In memory the app keeps the whole family; in Firestore it is split into
//   families/{id}  →  children/{childId}  →  missions/{missionId}
// 2 + N listeners (the family document, its children, each child's missions) feed one rebuild once
// they agree. save() sends only what changed since the last state received from the server (the
// "shadow"), as targeted updates. There is no UI here: what happens is reported through the hooks.

import { schemaVersionOf } from "../domain/family.js";
import { DATA_SCHEMA_VERSION } from "../domain/limits.js";
import {
  diffDocs,
  familyFromDocs,
  familyToDocs,
  missingDocs,
  planBatches,
  shadowFromServer,
} from "./firestore-mapping.js";
import { verifyMigration } from "./migration.js";

/**
 * @param {object} hooks
 * @param {(raw: object) => object} hooks.normalize   a raw family → the sanitized in-memory family
 * @param {(family: object, info: {mode: "normal"|"needs-upgrade", synced: boolean}) => void} hooks.onFamily
 *        a new family from the server (synced: no save of ours is still on its way)
 * @param {() => void} hooks.onNeedsUpgrade            the family still has the old structure (v2): read-only
 * @param {() => void} hooks.onNewerVersion            a newer version of the site upgraded it: read-only
 * @param {(status: "syncing"|"connected"|"error") => void} hooks.onStatus
 * @param {(err: unknown) => void} hooks.onRemoved     this account can no longer read the family
 * @param {(err: unknown) => void} hooks.onWriteError  a save was refused or failed
 */
export function createCloudSync(hooks) {
  const cloud = {
    ref: null, // families/{id} being shown (kept after disconnect until set again)
    mode: "none", // "none" | "loading" | "v2" | "v3" | "newer" | "upgrading"
    familyData: null, // last snapshot of families/{id}
    childDocs: new Map(), // childId → child document
    missionDocs: new Map(), // childId → Map(missionId → mission document)
    childrenLoaded: false,
    missionsLoaded: new Set(),
    unsubFamily: null,
    unsubChildren: null,
    unsubMissions: new Map(),
    shadow: null, // Map(path → document data) as last known on the server
    pendingWrites: 0,
    rebuildTimer: null,
    waitTimer: null,
    onFirstLoad: null,
    verifyTried: null,
  };

  function cloudDoc(path) {
    return path ? window.firebase.firestore().doc(`${cloud.ref.path}/${path}`) : cloud.ref;
  }

  async function commitCloudOps(ops) {
    const fs = window.firebase.firestore;
    const db = fs();
    const now = new Date().toISOString();
    for (const batchOps of planBatches(ops)) {
      const batch = db.batch();
      batchOps.forEach((op) => {
        const ref = cloudDoc(op.path);
        if (op.kind === "delete") {
          batch.delete(ref);
        } else if (op.kind === "set") {
          batch.set(ref, { ...op.data, createdAt: now, updatedAt: now });
        } else {
          const args = [];
          op.fields.forEach((f) => {
            args.push(new fs.FieldPath(...f.path));
            if (f.del) args.push(fs.FieldValue.delete());
            else if (f.remove) args.push(fs.FieldValue.arrayRemove(...f.remove));
            else if (f.union) args.push(fs.FieldValue.arrayUnion(...f.union));
            else args.push(f.value);
          });
          args.push(op.path ? "updatedAt" : "lastUpdated", now);
          batch.update(ref, ...args);
        }
      });
      await batch.commit();
    }
  }

  // Sends what changed in `family` since the server's last state
  async function save(family) {
    if (!cloud.ref || cloud.mode !== "v3" || !cloud.shadow) return;
    const desired = familyToDocs(family);
    const ops = diffDocs(cloud.shadow, desired);
    if (!ops.length) return;
    // Firestore applies the writes on this device right away; the shadow follows
    cloud.shadow = desired;
    cloud.pendingWrites += 1;
    hooks.onStatus("syncing");
    try {
      await commitCloudOps(ops);
      cloud.pendingWrites -= 1;
      if (!cloud.pendingWrites && cloud.mode === "v3") hooks.onStatus("connected");
    } catch (err) {
      cloud.pendingWrites -= 1;
      console.error("Firestore sync failed", err);
      hooks.onStatus("error");
      hooks.onWriteError(err);
      // Firestore undoes a refused write on this device; show what the server has
      scheduleRebuild();
    }
  }

  // Signed in, but the family can't take edits right now (loading, old structure, newer version)
  function isReadOnly() {
    return Boolean(cloud.ref) && (cloud.mode !== "v3" || !cloud.shadow);
  }

  // ---------- Real-time listeners ----------
  function finishFirstLoad() {
    const done = cloud.onFirstLoad;
    cloud.onFirstLoad = null;
    if (done) done();
  }

  function stopContentListeners() {
    if (cloud.unsubChildren) cloud.unsubChildren();
    cloud.unsubChildren = null;
    cloud.unsubMissions.forEach((unsub) => unsub());
    cloud.unsubMissions.clear();
    cloud.childDocs = new Map();
    cloud.missionDocs = new Map();
    cloud.childrenLoaded = false;
    cloud.missionsLoaded = new Set();
    clearTimeout(cloud.waitTimer);
    cloud.waitTimer = null;
  }

  function disconnect() {
    if (cloud.unsubFamily) cloud.unsubFamily();
    cloud.unsubFamily = null;
    stopContentListeners();
    clearTimeout(cloud.rebuildTimer);
    cloud.rebuildTimer = null;
    cloud.familyData = null;
    cloud.shadow = null;
    cloud.mode = "none";
    finishFirstLoad();
  }

  // Listens to the family document; for a version-3 family also to its children and each child's
  // missions. Resolves once the family is on screen (or can't be read).
  function connect(ref) {
    disconnect();
    cloud.ref = ref;
    cloud.mode = "loading";
    return new Promise((resolve) => {
      cloud.onFirstLoad = resolve;
      cloud.unsubFamily = ref.onSnapshot(onFamilySnapshot, onFamilySnapshotError);
    });
  }

  function onFamilySnapshot(snap) {
    if (!snap.exists) {
      finishFirstLoad();
      return;
    }
    const data = snap.data() || {};
    cloud.familyData = data;
    const version = schemaVersionOf(data);

    if (version > DATA_SCHEMA_VERSION) {
      // Upgraded by a newer version of the site: don't touch it
      cloud.mode = "newer";
      stopContentListeners();
      cloud.shadow = null;
      hooks.onNewerVersion();
      finishFirstLoad();
      return;
    }

    if (version < DATA_SCHEMA_VERSION) {
      // Still the old single document: show it, and offer the one-time upgrade
      cloud.mode = "v2";
      stopContentListeners();
      cloud.shadow = null;
      hooks.onFamily(hooks.normalize(data), { mode: "needs-upgrade", synced: false });
      finishFirstLoad();
      hooks.onNeedsUpgrade();
      return;
    }

    cloud.mode = "v3";
    if (!cloud.unsubChildren) startChildrenListener();
    // An upgrade that was copied but not yet checked (e.g. the upgrading device was closed)
    if (data.migration?.state === "copied" && "children" in data && cloud.verifyTried !== cloud.ref.id) {
      cloud.verifyTried = cloud.ref.id;
      verifyMigration(cloud.ref, hooks.normalize).catch((err) => console.warn("Upgrade check skipped", err && err.code));
    }
    scheduleRebuild();
  }

  function onFamilySnapshotError(err) {
    finishFirstLoad();
    hooks.onStatus("error");
    // e.g. another parent removed this account from the family
    if (err && err.code === "permission-denied") hooks.onRemoved(err);
  }

  function onContentSnapshotError(err) {
    // Removed from the family: the family listener handles that. Anything else shows in the sync dot.
    console.warn("Family data listener stopped", err && err.code);
    if (!(err && err.code === "permission-denied")) hooks.onStatus("error");
  }

  function startChildrenListener() {
    cloud.unsubChildren = cloud.ref.collection("children").onSnapshot((qs) => {
      cloud.childDocs = new Map(qs.docs.map((d) => [d.id, d.data()]));
      cloud.childrenLoaded = true;
      cloud.childDocs.forEach((_, childId) => {
        if (!cloud.unsubMissions.has(childId)) startMissionsListener(childId);
      });
      [...cloud.unsubMissions.keys()].forEach((childId) => {
        if (cloud.childDocs.has(childId)) return;
        cloud.unsubMissions.get(childId)();
        cloud.unsubMissions.delete(childId);
        cloud.missionDocs.delete(childId);
        cloud.missionsLoaded.delete(childId);
      });
      scheduleRebuild();
    }, onContentSnapshotError);
  }

  function startMissionsListener(childId) {
    const unsub = cloud.ref
      .collection("children")
      .doc(childId)
      .collection("missions")
      .onSnapshot((qs) => {
        cloud.missionDocs.set(childId, new Map(qs.docs.map((d) => [d.id, d.data()])));
        cloud.missionsLoaded.add(childId);
        scheduleRebuild();
      }, onContentSnapshotError);
    cloud.unsubMissions.set(childId, unsub);
  }

  // Several listeners report one change (another parent's batch reaches the family, children and
  // missions listeners separately): rebuild once, after they have all reported.
  function scheduleRebuild() {
    clearTimeout(cloud.rebuildTimer);
    cloud.rebuildTimer = setTimeout(() => rebuildFromCloud(false), 0);
  }

  function rebuildFromCloud(force) {
    if (cloud.mode !== "v3" || !cloud.familyData || !cloud.childrenLoaded) return;
    // Every child in childIds and every mission in a child's missionIds must have arrived
    const missing = missingDocs(cloud.familyData, cloud.childDocs, cloud.missionDocs, cloud.missionsLoaded);
    if (missing.length && !force) {
      if (!cloud.waitTimer) {
        cloud.waitTimer = setTimeout(() => {
          cloud.waitTimer = null;
          rebuildFromCloud(true);
        }, 4000);
      }
      return;
    }
    clearTimeout(cloud.waitTimer);
    cloud.waitTimer = null;
    if (missing.length) console.warn("Some family documents are missing; continuing without them", missing);

    const family = hooks.normalize(familyFromDocs(cloud.familyData, cloud.childDocs, cloud.missionDocs));
    cloud.shadow = shadowFromServer(family, cloud.familyData, cloud.childDocs, cloud.missionDocs);
    hooks.onFamily(family, { mode: "normal", synced: !cloud.pendingWrites });
    finishFirstLoad();
  }

  return {
    get ref() {
      return cloud.ref;
    },
    get mode() {
      return cloud.mode;
    },
    get familyData() {
      return cloud.familyData;
    },
    // Which family is open, before its listeners start (or null after signing out)
    setRef(ref) {
      cloud.ref = ref;
    },
    // A v2 → v3 upgrade is running: read-only until connect() is called again
    markUpgrading() {
      cloud.mode = "upgrading";
    },
    connect,
    disconnect,
    save,
    isReadOnly,
    // For the harness and tests only
    debugState: () => cloud,
  };
}
