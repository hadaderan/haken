// "My day" summary (src/domain/today.js): what a child achieved today across their missions.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dailySummary } from "../../src/domain/today.js";

const TODAY = "2026-12-21";

function mission(id, { limit = 1, earnedToday = 0, earnedBefore = 0, total = 6, units = 1, doneUnits = 0, updatedAt = null, extra = {} } = {}) {
  const items = Array.from({ length: total }, (_, i) => ({
    id: i + 1, title: `שלב ${i + 1}`, read: false, readDate: "", requiredUnits: 1, completedUnits: 0, updatedAt: null,
  }));
  items.slice(0, earnedBefore).forEach((it) => Object.assign(it, { read: true, readDate: "2026-12-01", completedUnits: 1 }));
  items.slice(earnedBefore, earnedBefore + earnedToday).forEach((it) => Object.assign(it, { read: true, readDate: TODAY, completedUnits: 1 }));
  const next = items[earnedBefore + earnedToday];
  if (next) Object.assign(next, { requiredUnits: units, completedUnits: doneUnits, updatedAt });
  return { id, type: "reading", title: id, icon: "📚", dailyStickerLimit: limit, stickersPerToken: 4, items, redeemedHistory: [], ...extra };
}

test("today: nothing yet → waiting, next card is the first open one", () => {
  const s = dailySummary({ missions: [mission("a", { earnedBefore: 2 })] }, { today: TODAY });
  assert.equal(s.missions[0].status, "waiting");
  assert.equal(s.missions[0].nextItem.id, 3);
  assert.equal(s.stickersToday, 0);
  assert.deepEqual([s.goalsDone, s.goalsTotal, s.allDone], [0, 1, false]);
});

test("today: limit reached → done; all goals done", () => {
  const s = dailySummary({ missions: [mission("a", { earnedToday: 1 })] }, { today: TODAY });
  assert.equal(s.missions[0].status, "done");
  assert.equal(s.stickersToday, 1);
  assert.equal(s.allDone, true);
});

test("today: a sticker earned with room for more → started", () => {
  const s = dailySummary({ missions: [mission("a", { limit: 2, earnedToday: 1 })] }, { today: TODAY });
  assert.equal(s.missions[0].status, "started");
  assert.equal(s.missions[0].earnedToday, 1);
});

test("today: half of a two-unit card done today → started, in progress", () => {
  const m = mission("a", { units: 2, doneUnits: 1, updatedAt: "2026-12-21T08:00:00.000Z" });
  const s = dailySummary({ missions: [m] }, { today: TODAY });
  assert.equal(s.missions[0].status, "started");
  assert.equal(s.missions[0].inProgress, true);
  assert.deepEqual(s.missions[0].nextItem, { id: 1, title: "שלב 1", done: 1, required: 2 });
});

test("today: a story read today counts as started", () => {
  const m = mission("a", { extra: { storyProgress: { story_sea: { readCount: 2, lastReadDate: TODAY } } } });
  const s = dailySummary({ missions: [m] }, { today: TODAY });
  assert.equal(s.missions[0].status, "started");
  assert.equal(s.missions[0].storiesToday, 1);
});

test("today: a finished album is not a goal", () => {
  const s = dailySummary({ missions: [mission("a", { earnedBefore: 6 }), mission("b")] }, { today: TODAY });
  assert.equal(s.missions[0].status, "complete");
  assert.equal(s.missions[0].nextItem, null);
  assert.equal(s.goalsTotal, 1);
});

test("today: unlimited mission counts as a goal done once it has a sticker", () => {
  const s = dailySummary({ missions: [mission("a", { limit: 0, earnedToday: 3 }), mission("b", { earnedToday: 1 })] }, { today: TODAY });
  assert.equal(s.missions[0].status, "started");
  assert.deepEqual([s.goalsDone, s.goalsTotal, s.allDone, s.stickersToday], [2, 2, true, 4]);
});
