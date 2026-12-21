import { test } from "node:test";
import assert from "node:assert/strict";
import { createMission, normalizeItem, normalizeMission } from "../../src/domain/mission.js";
import { MISSION_TYPES } from "../../src/domain/mission-types.js";
import { STICKER_CATALOG } from "../../src/stickers/catalog.js";
import { ctx, NOW } from "../helpers/domain.js";

test("createMission: 4–24 items, stickers per token never above the item count, id from the clock", () => {
  assert.equal(createMission({ itemCount: 2 }, ctx()).items.length, 4);
  assert.equal(createMission({ itemCount: 99 }, ctx()).items.length, 24);
  assert.equal(createMission({ itemCount: "x" }, ctx()).items.length, 16);
  assert.equal(createMission({ itemCount: 6, stickersPerToken: 10 }, ctx()).stickersPerToken, 6);
  assert.equal(createMission({ stickersPerToken: 0 }, ctx()).stickersPerToken, 4);
  assert.equal(createMission({}, ctx()).id, `mission_${NOW}`);
  assert.equal(createMission({ id: "mine" }, ctx()).id, "mine");
  assert.equal(createMission({}, ctx()).dailyStickerLimit, 1);
  assert.equal(createMission({ dailyStickerLimit: 0 }, ctx()).dailyStickerLimit, 0);
});

test("createMission: titles, icons and the album follow the mission type", () => {
  const en = createMission({ type: "english" }, ctx());
  assert.equal(en.title, MISSION_TYPES.english.label);
  assert.equal(en.icon, MISSION_TYPES.english.icon);
  assert.equal(en.items[0].title, `${MISSION_TYPES.english.itemPrefix} 1`);
  const unknown = createMission({ type: "nope", title: "שלי" }, ctx());
  assert.equal(unknown.icon, MISSION_TYPES.custom.icon);
  assert.equal(unknown.title, "שלי");
  const m = createMission({ itemCount: 16 }, ctx());
  assert.deepEqual(m.items.map((it) => it.id), Array.from({ length: 16 }, (_, i) => i + 1));
  assert.deepEqual(m.items.map((it) => it.stickerIndex), Array.from({ length: 16 }, (_, i) => i % STICKER_CATALOG.length));
  assert.equal(m.items[15].rarity, "gold");
  assert.equal(m.items[3].rarity, "silver");
  assert.ok(m.items.every((it) => !it.read && it.completedUnits === 0));
  assert.deepEqual(m.storyProgress, {});
  assert.deepEqual(m.customStories, []);
  assert.equal(m.prizeTiers.length, 3);
});

test("normalizeItem: a done item has all its units; partial units are kept within range", () => {
  const meta = MISSION_TYPES.reading;
  assert.equal(normalizeItem({ id: 16, read: true }, 15, 16, 4, meta).completedUnits, 2);
  assert.equal(normalizeItem({ id: 16, completedUnits: 5 }, 15, 16, 4, meta).completedUnits, 2);
  assert.equal(normalizeItem({ id: 16, completedUnits: -1 }, 15, 16, 4, meta).completedUnits, 0);
  assert.equal(normalizeItem({ id: 2, title: "  שם  " }, 1, 16, 4, meta).title, "שם");
  assert.equal(normalizeItem({}, 4, 16, 4, meta).id, 5);
  assert.equal(normalizeItem({ updatedAt: 5 }, 0, 16, 4, meta).updatedAt, null);
});

test("normalizeMission: a mission without items gets a fresh 16-step album", () => {
  const m = normalizeMission({ id: "m", type: "math" }, 0, 0, ctx());
  assert.equal(m.items.length, 16);
  assert.equal(m.type, "math");
  assert.equal(normalizeMission({ type: "evil" }, 1, 2, ctx()).id, "mission_1_2");
  assert.equal(normalizeMission({ type: "evil" }, 1, 2, ctx()).type, "reading");
});
