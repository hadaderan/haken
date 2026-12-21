import { test } from "node:test";
import assert from "node:assert/strict";
import { MISSION_TYPES, QUICK_TAGS } from "../../src/domain/mission-types.js";
import * as limits from "../../src/domain/limits.js";

test("every mission type has the fields the UI shows; only reading has stories", () => {
  assert.deepEqual(Object.keys(MISSION_TYPES), ["reading", "math", "english", "sport", "habit", "custom"]);
  for (const [type, meta] of Object.entries(MISSION_TYPES)) {
    for (const f of ["label", "icon", "itemPrefix", "unitPlural", "doneLabel", "itemFieldLabel", "subtitle"]) {
      assert.ok(typeof meta[f] === "string" && meta[f].length > 0, `${type}.${f}`);
    }
    assert.equal(meta.hasStories, type === "reading");
  }
});

test("quick tags are short texts", () => {
  assert.ok(QUICK_TAGS.length > 0);
  for (const t of QUICK_TAGS) assert.ok(typeof t === "string" && t.length > 0 && t.length <= 60);
});

test("limits match firestore.rules (security invariant 8)", () => {
  assert.equal(limits.DATA_SCHEMA_VERSION, 3);
  assert.equal(limits.MAX_CHILDREN, 20);
  assert.equal(limits.MAX_MISSIONS_PER_CHILD, 20);
  assert.equal(limits.MAX_WORDS, 500);
  assert.equal(limits.MAX_REDEMPTIONS, 200);
  assert.equal(limits.MAX_CUSTOM_STORIES, 30);
});
