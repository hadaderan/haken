// Every content command with a fixed ctx (src/state/commands.js), and the store around them.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as commands from "../../src/state/commands.js";
import { createStore } from "../../src/state/store.js";
import { createDefaultFamily, normalizeFamily } from "../../src/domain/family.js";
import { MAX_CHILDREN, MAX_CUSTOM_STORIES, MAX_MISSIONS_PER_CHILD, MAX_REDEMPTIONS, MAX_WORDS } from "../../src/domain/limits.js";
import { ctx as domainCtx, NOW, BUILT_IN, clone } from "../helpers/domain.js";

const TODAY = "2026-12-21";
const ctx = (over = {}) => ({ ...domainCtx(), today: TODAY, rng: () => 0.5, ...over });
const ISO = new Date(NOW).toISOString();

// A family with one child and one reading mission; daily limit 1, 4 stickers per prize
function family(missionPatch = {}) {
  const f = createDefaultFamily(null, { uid: "u1", email: "parent@example.com" }, ctx());
  Object.assign(f.children[0].missions[0], missionPatch);
  return normalizeFamily(clone(f), ctx());
}
const ids = (f) => ({ childId: f.children[0].id, missionId: f.children[0].missions[0].id });
const mission = (f) => f.children[0].missions[0];
const markRead = (f, n, date = "2026-12-01") => mission(f).items.slice(0, n).forEach((it) => Object.assign(it, { read: true, readDate: date, completedUnits: it.requiredUnits }));

test("addChild: a child with a first mission; ids from ctx; the limit", () => {
  const f = family();
  const r = commands.addChild(f, { name: "דנה", avatar: "", firstType: "math" }, ctx());
  assert.equal(r.childId, `child_${NOW}`);
  const child = f.children.at(-1);
  assert.equal(child.avatar, "🧒");
  assert.equal(child.missions[0].type, "math");
  assert.equal(commands.addChild(f, { name: "" }, ctx()).rejected, "invalid");
  while (f.children.length < MAX_CHILDREN) f.children.push(clone(child));
  assert.equal(commands.addChild(f, { name: "x", firstType: "reading" }, ctx()).rejected, "limit");
});

test("deleteChild: never the last child", () => {
  const f = family();
  assert.equal(commands.deleteChild(f, { childId: f.children[0].id }).rejected, "last-child");
  commands.addChild(f, { name: "דנה", firstType: "reading" }, ctx());
  const first = f.children[0].id;
  assert.deepEqual(commands.deleteChild(f, { childId: first }), { nextChildId: `child_${NOW}` });
  assert.equal(f.children.length, 1);
});

test("addMission and deleteMission: a child keeps at least one mission", () => {
  const f = family();
  const { childId, missionId } = ids(f);
  const r = commands.addMission(f, { childId, type: "english", title: "שיעורי אנגלית", itemCount: 16, dailyStickerLimit: 1 }, ctx());
  assert.equal(r.title, "שיעורי אנגלית");
  assert.equal(f.children[0].missions.length, 2);
  assert.deepEqual(commands.deleteMission(f, { childId, missionId }, ctx()), { nextMissionId: r.missionId });
  const last = commands.deleteMission(f, { childId, missionId: r.missionId }, ctx({ now: NOW + 5 }));
  assert.equal(f.children[0].missions.length, 1);
  assert.equal(f.children[0].missions[0].type, "reading");
  assert.equal(last.nextMissionId, f.children[0].missions[0].id);
  while (f.children[0].missions.length < MAX_MISSIONS_PER_CHILD) f.children[0].missions.push(clone(f.children[0].missions[0]));
  assert.equal(commands.addMission(f, { childId, type: "math" }, ctx()).rejected, "limit");
  assert.equal(commands.addMission(f, { childId: "nobody", type: "math" }, ctx()).rejected, "missing");
});

test("saveSettings: empty texts keep the values, numbers are clamped, rarity follows", () => {
  const f = family();
  const m = mission(f);
  commands.saveSettings(f, {
    ...ids(f),
    childName: "",
    childAvatar: "",
    title: "",
    stickersPerToken: "99",
    dailyStickerLimit: "-3",
    tiers: [{ cost: "0", title: "", description: "גלידה" }],
  });
  assert.equal(f.children[0].avatar, "🧒");
  assert.equal(m.stickersPerToken, m.items.length);
  assert.equal(m.dailyStickerLimit, 0);
  assert.equal(m.prizeTiers[0].cost, 1);
  assert.equal(m.prizeTiers[0].description, "גלידה");
  assert.equal(m.items.filter((i) => i.rarity === "silver").length, 0);
  assert.equal(m.items.at(-1).rarity, "gold");
});

test("saveItem: the daily limit of the chosen date, the parent override, the result", () => {
  const f = family({ dailyStickerLimit: 1 });
  markRead(f, 1, TODAY);
  const base = { ...ids(f), itemId: 2, read: true, completedUnits: 1, title: "", date: TODAY, stickerIndex: 3, stickerMedium: "pencil", feedbackAuthor: "אמא", feedbackText: "יופי", feedbackTags: ["a"] };
  assert.equal(commands.saveItem(clone(f), base, ctx()).rejected, "limit");
  // Another date has room
  const other = clone(f);
  assert.equal(commands.saveItem(other, { ...base, date: "2026-12-20" }, ctx()).earned, true);
  const r = commands.saveItem(f, { ...base, parentOverride: true }, ctx());
  assert.equal(r.earned, true);
  const it = mission(f).items[1];
  assert.deepEqual([it.read, it.readDate, it.title, it.updatedAt, it.feedbackTags], [true, TODAY, "שלב 2", ISO, ["a"]]);
  // Editing an earned sticker is not limited and earns nothing new
  assert.equal(commands.saveItem(f, { ...base, feedbackText: "שוב" }, ctx()).earned, false);
});

test("saveItem: the 4th sticker is a new prize token", () => {
  const f = family({ dailyStickerLimit: 0, stickersPerToken: 4 });
  markRead(f, 3);
  const r = commands.saveItem(f, { ...ids(f), itemId: 4, read: true, completedUnits: 1, date: TODAY, feedbackTags: [] }, ctx());
  assert.equal(r.newToken, true);
});

test("completeUnit (an English lesson): progress, earned, limit, again", () => {
  const f = family({ dailyStickerLimit: 1 });
  const m = mission(f);
  m.items[0].requiredUnits = 2;
  const p = { ...ids(f), itemId: 1 };
  assert.equal(commands.completeUnit(f, p, ctx()).status, "progress");
  assert.equal(commands.completeUnit(f, p, ctx()).status, "earned");
  assert.equal(m.items[0].readDate, TODAY);
  assert.equal(commands.completeUnit(f, p, ctx()).rejected, "again");
  assert.equal(commands.completeUnit(f, { ...p, itemId: 2 }, ctx()).rejected, "limit");
  assert.equal(commands.completeUnit(f, { ...p, itemId: 2, override: true }, ctx()).status, "earned");
  assert.equal(commands.completeUnit(f, { ...p, itemId: 99 }, ctx()).rejected, "missing");
});

test("recordStoryRead: the reading always counts; a unit, a sticker, or it waits for tomorrow", () => {
  const f = family({ dailyStickerLimit: 1 });
  const m = mission(f);
  m.items[0].requiredUnits = 2;
  m.items[1].requiredUnits = 2;
  m.items[0].title = "ספרון 1";
  const p = { ...ids(f), storyId: BUILT_IN[0].id };
  const a = commands.recordStoryRead(f, p, ctx());
  assert.deepEqual([a.status, a.itemId, a.done, a.required, a.storyTitle], ["progress", 1, 1, 2, BUILT_IN[0].title]);
  assert.equal(m.items[0].title, BUILT_IN[0].title, "a card still called ספרון N takes the story's name");
  assert.deepEqual(m.storyProgress[BUILT_IN[0].id], { readCount: 1, lastReadDate: TODAY });
  assert.equal(commands.recordStoryRead(f, p, ctx()).status, "earned");
  // Over the limit: the first unit of the next card still counts, the completing one waits
  assert.equal(commands.recordStoryRead(f, p, ctx()).status, "progress");
  const held = commands.recordStoryRead(f, p, ctx());
  assert.deepEqual([held.status, held.itemId, held.rejected], ["limit", 2, undefined]);
  assert.deepEqual([m.items[1].read, m.items[1].completedUnits], [false, 1]);
  assert.equal(m.storyProgress[BUILT_IN[0].id].readCount, 4);
  // A parent gives it today
  assert.equal(commands.completeUnit(f, { ...ids(f), itemId: 2, override: true }, ctx()).status, "earned");
  assert.equal(commands.recordStoryRead(f, { ...p, storyId: "nope" }, ctx()).rejected, "missing");
});

test("addStory: trimmed sizes and the limit", () => {
  const f = family();
  const long = "א".repeat(1200);
  commands.addStory(f, { ...ids(f), title: "ת".repeat(300), emoji: "📖", difficulty: 2, level: "רמה 2", pages: [[long]] }, ctx());
  const s = mission(f).customStories[0];
  assert.deepEqual([s.id, s.title.length, s.pages[0][0].length], [`story_${NOW}`, 200, 1000]);
  assert.equal(commands.addStory(f, { ...ids(f), title: "", emoji: "", pages: [["x"]] }, ctx()).rejected, "invalid");
  while (mission(f).customStories.length < MAX_CUSTOM_STORIES) mission(f).customStories.push(clone(s));
  assert.equal(commands.addStory(f, { ...ids(f), title: "x", emoji: "", pages: [["x"]] }, ctx()).rejected, "limit");
});

test("redeemPrize and undoRedeem: only what was saved", () => {
  const f = family({ stickersPerToken: 4 });
  markRead(f, 8); // 2 tokens
  assert.deepEqual(commands.redeemPrize(f, { ...ids(f), title: "סרט", cost: "3" }, ctx()), { rejected: "not-enough", savedTokens: 2 });
  assert.deepEqual(commands.redeemPrize(f, { ...ids(f), title: "סרט", cost: "2" }, ctx()), {});
  assert.deepEqual(mission(f).redeemedHistory.at(-1), { id: `r_${NOW}`, title: "סרט", cost: 2, date: TODAY });
  commands.undoRedeem(f, { ...ids(f), id: `r_${NOW}` });
  assert.equal(mission(f).redeemedHistory.length, 0);
  const full = family({ stickersPerToken: 1 });
  markRead(full, 2);
  mission(full).redeemedHistory = Array.from({ length: MAX_REDEMPTIONS }, (_, i) => ({ id: `r${i}`, title: "x", cost: 0, date: TODAY }));
  assert.equal(commands.redeemPrize(full, { ...ids(full), title: "x", cost: 1 }, ctx()).rejected, "limit");
});

test("hard words: add, count again, toggle, remove; story taps", () => {
  const f = family();
  const p = ids(f);
  commands.addHardWord(f, { ...p, word: "שולחן", source: "ספרון" }, ctx());
  commands.addHardWord(f, { ...p, word: "שולחן", source: "שוב" }, ctx());
  const w = mission(f).difficultWords;
  assert.deepEqual([w.length, w[0].id, w[0].count, w[0].source, w[0].date], [1, `hw_${NOW}`, 2, "שוב", TODAY]);
  assert.deepEqual(commands.toggleHardWord(f, { ...p, id: w[0].id }), { mastered: true, word: "שולחן" });
  assert.deepEqual(commands.toggleStoryWord(f, { ...p, word: "שולחן", storyTitle: "הים" }, ctx()), { outcome: "restored" });
  assert.deepEqual(commands.toggleStoryWord(f, { ...p, word: "שולחן", storyTitle: "הים" }, ctx()), { outcome: "removed" });
  assert.deepEqual(commands.toggleStoryWord(f, { ...p, word: "כיסא", storyTitle: "הים" }, ctx()), { outcome: "added" });
  assert.equal(mission(f).difficultWords[0].id, `hw_${NOW}_i`); // (0.5).toString(36) = "0.i"
  commands.removeHardWord(f, { ...p, id: mission(f).difficultWords[0].id });
  assert.equal(mission(f).difficultWords.length, 0);
  mission(f).difficultWords = Array.from({ length: MAX_WORDS }, (_, i) => ({ id: `w${i}`, word: `w${i}`, mastered: false }));
  assert.equal(commands.addHardWord(f, { ...p, word: "חדש", source: "" }, ctx()).rejected, "limit");
  assert.equal(commands.toggleStoryWord(f, { ...p, word: "חדש", storyTitle: "" }, ctx()).rejected, "limit");
});

test("setArtStyle", () => {
  const f = family();
  commands.setArtStyle(f, { ...ids(f), style: "pencil" });
  assert.equal(mission(f).albumArtStyle, "pencil");
});

test("importBackup and clearAll keep this family's parents and invite", () => {
  const f = family();
  f.memberEmails = ["parent@example.com", "other@example.com"];
  f.invite = { code: "C".repeat(18), expiresAt: NOW + 1000 };
  const fromFile = normalizeFamily({ ...clone(f), memberEmails: ["evil@example.com"], invite: null, children: [{ ...clone(f.children[0]), name: "מגיבוי" }] }, ctx());
  commands.importBackup(f, { family: fromFile, myEmail: "parent@example.com" });
  assert.equal(f.children[0].name, "מגיבוי");
  assert.deepEqual(f.memberEmails, ["parent@example.com", "other@example.com"]);
  assert.equal(f.invite.code, "C".repeat(18));
  markRead(f, 3);
  commands.clearAll(f, {}, ctx());
  assert.equal(mission(f).items.filter((i) => i.read).length, 0);
  assert.deepEqual(f.memberEmails, ["parent@example.com", "other@example.com"]);
});

test("store: a command works on a copy; rejected or read-only changes nothing", () => {
  const f = family();
  let editable = true;
  const seen = [];
  const store = createStore({ family: f, ui: { selection: { activeChildId: "x" } } }, { ctx: () => ctx({ now: NOW + 1000 }), canEdit: () => editable });
  store.subscribe((s, change) => seen.push(change));
  const r = store.dispatch(commands.setArtStyle, { ...ids(f), style: "pencil" });
  assert.deepEqual(r, {});
  assert.equal(mission(f).albumArtStyle, "mixed", "the original family is not changed");
  assert.equal(mission(store.getState().family).albumArtStyle, "pencil");
  assert.equal(store.getState().family.lastUpdated, new Date(NOW + 1000).toISOString());
  const before = store.getState().family;
  assert.equal(store.dispatch(commands.deleteChild, { childId: f.children[0].id }).rejected, "last-child");
  assert.equal(store.getState().family, before);
  editable = false;
  assert.deepEqual(store.dispatch(commands.setArtStyle, { ...ids(f), style: "watercolor" }), { rejected: "read-only" });
  assert.equal(store.getState().family, before);
  store.replaceFamily(family(), { source: "remote" });
  store.setSelection({}, { save: false });
  assert.deepEqual(seen, [
    { type: "family", source: "local" },
    { type: "family", source: "remote" },
    { type: "selection", save: false },
  ]);
  assert.deepEqual(store.getState().ui.selection, {});
});
