import { test } from "node:test";
import assert from "node:assert/strict";
import { getDifficultyLabel, getStepProgression } from "../../src/domain/progression.js";

test("a 16-step album: difficulty, units and rarity per step", () => {
  // ratio = step / 16: above 0.32 → level 2 (steps 6–10), above 0.68 → level 3 with 2 units (steps 11–16)
  const table = Array.from({ length: 16 }, (_, i) => getStepProgression(i + 1, 16, 4));
  assert.deepEqual(
    table.map((p) => p.difficulty),
    [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3]
  );
  assert.deepEqual(
    table.map((p) => p.requiredUnits),
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2]
  );
  assert.deepEqual(
    table.map((p, i) => (p.rarity === "normal" ? "" : `${i + 1}:${p.rarity}`)).filter(Boolean),
    ["4:silver", "8:silver", "12:silver", "16:gold"]
  );
});

test("the last step is gold even when it is also a token step; perToken 0 means no silver", () => {
  assert.equal(getStepProgression(8, 8, 4).rarity, "gold");
  const none = Array.from({ length: 6 }, (_, i) => getStepProgression(i + 1, 6, 0).rarity);
  assert.deepEqual(none, ["normal", "normal", "normal", "normal", "normal", "gold"]);
});

test("a zero total does not divide by zero", () => {
  assert.deepEqual(getStepProgression(1, 0, 4), { difficulty: 3, requiredUnits: 2, rarity: "normal" });
});

test("difficulty labels", () => {
  assert.match(getDifficultyLabel(1), /רמה 1/);
  assert.match(getDifficultyLabel(2), /רמה 2/);
  assert.match(getDifficultyLabel(3), /רמה 3/);
  assert.match(getDifficultyLabel(99), /רמה 1/);
});
