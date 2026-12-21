import { test } from "node:test";
import assert from "node:assert/strict";
import { pick, shuffleArray } from "../../src/domain/random.js";

// A fixed sequence instead of Math.random
const seq = (...values) => {
  let i = 0;
  return () => values[i++ % values.length];
};

test("shuffleArray returns a shuffled copy and leaves the original alone", () => {
  const list = [1, 2, 3, 4];
  const out = shuffleArray(list, seq(0, 0, 0));
  assert.deepEqual(list, [1, 2, 3, 4]);
  assert.deepEqual(out, [2, 3, 4, 1]);
  assert.deepEqual([...shuffleArray(list)].sort(), [1, 2, 3, 4]);
});

test("pick takes the element the random number points at", () => {
  assert.equal(pick(["a", "b", "c"], seq(0.99)), "c");
  assert.equal(pick(["a", "b", "c"], seq(0)), "a");
});

import { startsStageLetters } from "../../src/domain/english.js";

test("English 'starts' stage: only letters whose example word starts with them", () => {
  const letters = { A: { w: "apple" }, B: { w: "ball" }, X: { w: "box" }, Z: { w: "" } };
  assert.deepEqual(startsStageLetters(["A", "X", "B", "Z", "Q"], letters), ["A", "B"]);
  assert.deepEqual(startsStageLetters(["X"], letters), []);
});
