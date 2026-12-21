// Schema v3 mapping (src/storage/firestore-mapping.js): the family ⇄ its Firestore documents, the diff
// that turns an edit into targeted updates, and the pure pieces of the live sync.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createDefaultFamily, normalizeFamily } from "../../src/domain/family.js";
import { createMission } from "../../src/domain/mission.js";
import {
  canonicalJson,
  diffDocs,
  familyFromDocs,
  familyToDocs,
  missingDocs,
  planBatches,
  shadowFromServer,
} from "../../src/storage/firestore-mapping.js";
import { ctx, clone } from "../helpers/domain.js";

// A synthetic family: two children, the second with a reading and an English mission, some progress
function sampleFamily() {
  const fam = createDefaultFamily(null, { uid: "u1", email: "parent@example.com" }, ctx());
  const raw = clone(fam);
  raw.children.push({
    id: "child_2",
    name: "ילד שני",
    avatar: "👦",
    missions: [createMission({ type: "english" }, ctx({ now: ctx().now + 1 }))],
  });
  const m = raw.children[0].missions[0];
  m.items[0].read = true;
  m.items[0].readDate = "2026-12-20";
  m.difficultWords = [{ id: "hw_1", word: "שולחן", addedAt: "2026-12-20" }];
  return normalizeFamily(raw, ctx());
}

// Splits documents the way Firestore stores them, to read them back
function asServer(fam, extra = {}) {
  const docs = familyToDocs(clone(fam));
  const familyData = { ...docs.get(""), ...extra };
  const childDocs = new Map();
  const missionDocs = new Map();
  docs.forEach((data, path) => {
    const p = path.split("/");
    if (p.length === 2) childDocs.set(p[1], data);
    if (p.length === 4) {
      if (!missionDocs.has(p[1])) missionDocs.set(p[1], new Map());
      missionDocs.get(p[1]).set(p[3], data);
    }
  });
  return { docs, familyData, childDocs, missionDocs };
}

test("a family read back from its documents is the same family", () => {
  const fam = sampleFamily();
  const { familyData, childDocs, missionDocs } = asServer(fam, { memberEmails: fam.memberEmails, ownerUid: fam.ownerUid });
  const back = normalizeFamily(familyFromDocs(familyData, childDocs, missionDocs), ctx());
  assert.equal(canonicalJson(Object.fromEntries(familyToDocs(back))), canonicalJson(Object.fromEntries(familyToDocs(clone(fam)))));
  assert.deepEqual(back.memberEmails, ["parent@example.com"]);
  assert.equal(back.children.length, 2);
});

test("earning one sticker is one update of one field path", () => {
  const fam = sampleFamily();
  const before = familyToDocs(clone(fam));
  const next = clone(fam);
  const mission = next.children[0].missions[0];
  mission.items[3].read = true;
  mission.items[3].readDate = "2026-12-21";
  const ops = diffDocs(before, familyToDocs(next));
  assert.equal(ops.length, 1);
  assert.equal(ops[0].kind, "update");
  assert.equal(ops[0].path, `children/${next.children[0].id}/missions/${mission.id}`);
  assert.deepEqual(ops[0].fields.map((f) => f.path), [["items", String(mission.items[3].id)]]);
});

test("no change, no writes", () => {
  const fam = sampleFamily();
  assert.deepEqual(diffDocs(familyToDocs(clone(fam)), familyToDocs(clone(fam))), []);
});

test("content sync never writes membership: memberEmails, invite, joinCode, ownerUid", () => {
  const fam = sampleFamily();
  const next = clone(fam);
  next.memberEmails = ["parent@example.com", "intruder@example.com"];
  next.invite = { code: "X".repeat(18), expiresAt: 1 };
  next.joinCode = "X".repeat(18);
  next.ownerUid = "someone-else";
  const ops = diffDocs(familyToDocs(clone(fam)), familyToDocs(next));
  assert.deepEqual(ops, []);
  const allKeys = [...familyToDocs(next).values()].flatMap((d) => Object.keys(d));
  for (const key of ["memberEmails", "invite", "joinCode", "ownerUid"]) assert.ok(!allKeys.includes(key), key);
});

test("adding and removing a child: a set, ids merged, and deletes for its documents", () => {
  const fam = sampleFamily();
  const without = clone(fam);
  without.children.pop();
  const ops = diffDocs(familyToDocs(clone(without)), familyToDocs(clone(fam)));
  assert.ok(ops.some((o) => o.kind === "set" && o.path === "children/child_2"));
  const famOp = ops.find((o) => o.path === "");
  assert.deepEqual(famOp.fields, [{ path: ["childIds"], union: ["child_2"] }]);

  const back = diffDocs(familyToDocs(clone(fam)), familyToDocs(clone(without)));
  assert.ok(back.some((o) => o.kind === "delete" && o.path === "children/child_2"));
  assert.ok(back.some((o) => o.kind === "delete" && o.path.startsWith("children/child_2/missions/")));
});

test("a rebuild waits for every child and mission that the ids name", () => {
  const { familyData, childDocs, missionDocs } = asServer(sampleFamily());
  const all = new Set(childDocs.keys());
  assert.deepEqual(missingDocs(familyData, childDocs, missionDocs, all), []);
  assert.deepEqual(missingDocs(familyData, childDocs, missionDocs, new Set(["child_1"])), ["child_2"]);
  const partial = new Map(missionDocs);
  partial.set("child_2", new Map());
  const mid = [...missionDocs.get("child_2").keys()][0];
  assert.deepEqual(missingDocs(familyData, childDocs, partial, all), [`child_2/${mid}`]);
});

test("the shadow keeps only documents that exist on the server, with ids as stored", () => {
  const fam = sampleFamily();
  const { familyData, childDocs, missionDocs } = asServer(fam);
  familyData.childIds = [...familyData.childIds, "child_ghost"];
  childDocs.delete("child_2");
  const shadow = shadowFromServer(clone(fam), familyData, childDocs, missionDocs);
  assert.deepEqual(shadow.get("").childIds, ["child_1", "child_2", "child_ghost"]);
  assert.ok(!shadow.has("children/child_2"));
  assert.ok(shadow.has("children/child_1"));
  // The next save re-creates child_2 and drops the id of the missing one
  const ops = diffDocs(shadow, familyToDocs(clone(fam)));
  assert.ok(ops.some((o) => o.kind === "set" && o.path === "children/child_2"));
  assert.deepEqual(ops.find((o) => o.path === "").fields, [{ path: ["childIds"], remove: ["child_ghost"] }]);
});

const op = (path) => ({ kind: "update", path, fields: [] });

test("batches: the family document first, at most 8 children per batch", () => {
  const ops = [];
  for (let c = 0; c < 9; c++) ops.push(op(`children/c${c}`), op(`children/c${c}/missions/m`));
  ops.push(op(""));
  const batches = planBatches(ops);
  assert.equal(batches.length, 2);
  assert.equal(batches[0][0].path, "");
  assert.equal(batches[0].length, 1 + 8 * 2);
  assert.deepEqual(batches[1].map((o) => o.path), ["children/c8", "children/c8/missions/m"]);
  assert.equal(batches.flat().length, ops.length);
});

test("batches: at most 450 operations, one child's documents never split", () => {
  const ops = [];
  for (let c = 0; c < 3; c++) for (let i = 0; i < 200; i++) ops.push(op(`children/c${c}/missions/m${i}`));
  const batches = planBatches(ops);
  assert.deepEqual(batches.map((b) => b.length), [400, 200]);
  assert.deepEqual(planBatches([]), []);
});
