import { test } from "node:test";
import assert from "node:assert/strict";
import { asObj, clampInt, cleanStr, keepOrder, safeId, uniqueIds } from "../../src/domain/sanitize.js";

test("clampInt floors, clamps and falls back on anything that is not a finite number", () => {
  assert.equal(clampInt("7.9", 0, 10, 1), 7);
  assert.equal(clampInt(-5, 0, 10, 1), 0);
  assert.equal(clampInt(1e9, 0, 10, 1), 10);
  for (const bad of [NaN, "abc", undefined, Infinity, {}, "<img>"]) assert.equal(clampInt(bad, 0, 10, 3), 3);
  assert.equal(clampInt(null, 0, 10, 3), 0); // Number(null) is 0, as before
});

test("cleanStr turns anything into a string of at most max chars", () => {
  assert.equal(cleanStr(null, 5), "");
  assert.equal(cleanStr(undefined, 5), "");
  assert.equal(cleanStr(12345678, 5), "12345");
  assert.equal(cleanStr({ toString: () => "x" }, 5), "x");
});

test("asObj accepts plain objects only", () => {
  assert.deepEqual(asObj({ a: 1 }), { a: 1 });
  for (const v of [null, undefined, [], "s", 3, true]) assert.equal(asObj(v), null);
});

test("safeId keeps [A-Za-z0-9_-], cuts at 60, avoids Firestore's reserved __x__ ids", () => {
  assert.equal(safeId("child_1", "f"), "child_1");
  assert.equal(safeId("a/b.c<script>", "f"), "a_b_c_script_");
  assert.equal(safeId("x".repeat(80), "f").length, 60);
  assert.equal(safeId("__name__", "f"), "x__name__");
  assert.equal(safeId("", "fallback"), "fallback");
  assert.equal(safeId(null, "fallback"), "fallback");
});

test("uniqueIds gives repeated or missing ids distinct values, in place", () => {
  const list = [{ id: "a" }, { id: "a" }, { id: "a" }, {}, { id: "a_2" }];
  const out = uniqueIds(list, (i) => `x_${i}`);
  assert.equal(out, list);
  assert.deepEqual(list.map((e) => e.id), ["a", "a_2", "a_3", "x_3", "a_2_2"]);
});

test("keepOrder keeps a finite numeric order only", () => {
  assert.deepEqual(keepOrder({ order: 3 }), { order: 3 });
  assert.deepEqual(keepOrder({ order: "3" }), {});
  assert.deepEqual(keepOrder({ order: NaN }), {});
  assert.deepEqual(keepOrder({}), {});
});
