// The award rule (src/domain/awards.js), decided by the user on 2026-12-21, as a table.
import { test } from "node:test";
import assert from "node:assert/strict";
import { awardUnit, isDailyCapped } from "../../src/domain/awards.js";
import { awardFeedback } from "../../src/features/celebrate.js";

const TODAY = "2026-12-21";
const NOW = Date.UTC(2026, 11, 21, 10);

// A mission with `n` cards; `earnedToday` of them already earned today, the 2nd card needs `units`
function mission({ limit = 1, earnedToday = 0, units = 1, doneUnits = 0, perToken = 4, earnedBefore = 0 } = {}) {
  const items = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, read: false, readDate: "", requiredUnits: 1, completedUnits: 0, rarity: "normal" }));
  items.slice(0, earnedBefore).forEach((it) => Object.assign(it, { read: true, readDate: "2026-12-01", completedUnits: 1 }));
  items.slice(earnedBefore, earnedBefore + earnedToday).forEach((it) => Object.assign(it, { read: true, readDate: TODAY, completedUnits: 1 }));
  const target = items[earnedBefore + earnedToday];
  Object.assign(target, { requiredUnits: units, completedUnits: doneUnits });
  return { m: { dailyStickerLimit: limit, stickersPerToken: perToken, items, redeemedHistory: [] }, target };
}

const CASES = [
  // name,                                         setup,                                            override, status,     done, read
  ["one-unit sticker, room today",                  { limit: 1 },                                     false, "earned",   1, true],
  ["one-unit sticker, limit reached",               { limit: 1, earnedToday: 1 },                     false, "limit",    0, false],
  ["one-unit sticker, limit reached, parent says ok", { limit: 1, earnedToday: 1 },                   true,  "earned",   1, true],
  ["no limit (0)",                                  { limit: 0, earnedToday: 5 },                     false, "earned",   1, true],
  ["two units, first one, limit reached: counts",   { limit: 1, earnedToday: 1, units: 2 },           false, "progress", 1, false],
  ["two units, second one, limit reached: waits",   { limit: 1, earnedToday: 1, units: 2, doneUnits: 1 }, false, "limit", 1, false],
  ["two units, second one, parent says ok",         { limit: 1, earnedToday: 1, units: 2, doneUnits: 1 }, true, "earned", 2, true],
  ["two units, second one, room today",             { limit: 2, earnedToday: 1, units: 2, doneUnits: 1 }, false, "earned", 2, true],
];

for (const [name, setup, override, status, done, read] of CASES) {
  test(`award: ${name} → ${status}`, () => {
    const { m, target } = mission(setup);
    const before = structuredClone(target);
    const r = awardUnit(m, target, { date: TODAY, override, now: NOW });
    assert.equal(r.status, status);
    assert.equal(r.itemId, target.id);
    if (status === "limit") {
      assert.deepEqual(target, before, "a held-back unit changes nothing");
      assert.equal(r.done, done);
    } else {
      assert.equal(target.completedUnits, done);
      assert.equal(target.read, read);
      assert.equal(target.readDate, read ? TODAY : "");
      assert.equal(target.updatedAt, new Date(NOW).toISOString());
    }
  });
}

test("award: the limit counts the date the work was done", () => {
  const { m, target } = mission({ limit: 1, earnedToday: 1 });
  assert.equal(awardUnit(m, target, { date: "2026-12-22", now: NOW }).status, "earned");
  assert.equal(target.readDate, "2026-12-22");
});

test("award: an earned sticker again, or no card", () => {
  const { m } = mission({ earnedBefore: 1 });
  const before = structuredClone(m.items[0]);
  assert.equal(awardUnit(m, m.items[0], { date: TODAY, now: NOW }).status, "again");
  assert.deepEqual(m.items[0], before);
  assert.equal(awardUnit(m, undefined, { date: TODAY, now: NOW }).status, "missing");
});

test("award: completing the 4th sticker is a new prize token", () => {
  const { m, target } = mission({ limit: 0, earnedBefore: 3 });
  const r = awardUnit(m, target, { date: TODAY, now: NOW });
  assert.equal(r.newToken, true);
  assert.deepEqual(r.events, [{ type: "sticker-earned", rarity: "normal", newToken: true }]);
  const next = m.items[4];
  assert.equal(awardUnit(m, next, { date: TODAY, now: NOW }).newToken, false);
});

test("isDailyCapped leaves out the card being completed", () => {
  const { m } = mission({ limit: 1, earnedToday: 1 });
  assert.equal(isDailyCapped(m, TODAY), true);
  assert.equal(isDailyCapped(m, TODAY, 1), false, "re-saving today's own sticker is not over the limit");
  assert.equal(isDailyCapped({ ...m, dailyStickerLimit: 0 }, TODAY), false);
});

test("feedback texts: card and story, every status", () => {
  const child = { childName: "נועה" };
  const card = (r) => awardFeedback(r, { source: "card", ...child });
  assert.deepEqual(card({ earned: true, rarity: "gold" }), { message: "🥇 וואו! מדבקת זהב נדירה לנועה!", confetti: true });
  assert.equal(card({ earned: true, rarity: "normal", newToken: true }).message, "יש! מדבקה חדשה + זכות פרס חדשה לנועה!");
  assert.deepEqual(card({ earned: false }), { message: "הפרטים, המדבקה והמשוב נשמרו", confetti: false });
  const story = (r) => awardFeedback(r, { source: "story", storyTitle: "הים", ...child }).message;
  assert.equal(story({ status: "earned", rarity: "normal", itemId: 3 }), 'כל הכבוד לנועה! סיימת את "הים" וקיבלת מדבקה #3!');
  assert.equal(story({ status: "progress", itemId: 3, done: 1, required: 2 }), "מעולה! התקדמת (1/2) בדרך למדבקה #3!");
  assert.match(story({ status: "limit" }), /המדבקה מחכה למחר/);
  assert.equal(story({ status: "album-full" }), 'כל הכבוד לנועה! סיימת לקרוא את "הים"');
});
