import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createDefaultFamily,
  isFamilyUntouched,
  normalizeFamily,
  replaceContentKeepMembership,
  schemaVersionOf,
} from "../../src/domain/family.js";
import { ctx, NOW, clone } from "../helpers/domain.js";

const ISO_NOW = new Date(NOW).toISOString();

test("anything that is not a family becomes a fresh default family", () => {
  for (const raw of [null, undefined, "x", 5]) {
    const f = normalizeFamily(raw, ctx());
    assert.equal(f.schemaVersion, 3);
    assert.equal(f.children.length, 1);
    assert.equal(f.children[0].missions.length, 1);
    assert.equal(f.children[0].missions[0].type, "reading");
    assert.equal(f.children[0].missions[0].items.length, 16);
    assert.equal(f.lastUpdated, ISO_NOW);
    assert.deepEqual(f.memberEmails, []);
  }
});

test("a new signed-in family has only its creator, lower-cased", () => {
  const f = createDefaultFamily(null, { uid: "u1", email: "Parent@Example.com" }, ctx());
  assert.deepEqual(f.memberEmails, ["parent@example.com"]);
  assert.equal(f.ownerUid, "u1");
  assert.equal(f.lastUpdated, ISO_NOW);
  assert.equal(createDefaultFamily(null, null, ctx()).ownerUid, "local");
});

test("the oldest single-child shape (v1: books at the top level) becomes one child with one reading mission", () => {
  const v1 = {
    childName: " דנה ",
    stickersPerToken: 2,
    books: [
      { id: 1, title: "ספר א", read: true, readDate: "2026-11-01", stickerIndex: 3 },
      { id: 2, title: "ספר ב", read: false, completedUnits: 1 },
      { id: 3 },
      { id: 4 },
    ],
    prizeTiers: [
      { id: "a", cost: 1, title: "קטן" },
      { id: "b", cost: 2, title: "בינוני" },
      { id: "c", cost: 3, title: "גדול" },
    ],
    redeemedHistory: [{ id: "r1", title: "גלידה", cost: 1, date: "2026-11-02T10:00" }],
    stories: [
      { id: "story_sea", title: "הים", pages: [["x"]], readCount: 3, lastReadDate: "2026-11-03" },
      { id: "story_1734567890123", title: "שלי", pages: [["y"]], readCount: 1 },
      { id: "story_unknown", title: "?", pages: [["z"]] },
    ],
    difficultWords: [{ word: "שלום" }],
    albumArtStyle: "pencil",
  };
  const f = normalizeFamily(v1, ctx());
  assert.equal(f.children.length, 1);
  const child = f.children[0];
  assert.equal(child.name, "דנה");
  const m = child.missions[0];
  assert.equal(m.type, "reading");
  assert.equal(m.stickersPerToken, 2);
  assert.equal(m.albumArtStyle, "pencil");
  assert.deepEqual(m.items.map((it) => it.read), [true, false, false, false]);
  assert.equal(m.items[0].stickerIndex, 3);
  assert.equal(m.items[1].completedUnits, 1);
  assert.deepEqual(m.prizeTiers.map((t) => t.cost), [1, 2, 3]);
  assert.equal(m.redeemedHistory[0].date, "2026-11-02");
  // built-in copies keep only progress; family-written stories (story_<digits>) keep their text
  assert.deepEqual(m.storyProgress, {
    story_sea: { readCount: 3, lastReadDate: "2026-11-03" },
    story_1734567890123: { readCount: 1, lastReadDate: "" },
  });
  assert.deepEqual(m.customStories.map((s) => s.id), ["story_1734567890123"]);
  assert.equal("readCount" in m.customStories[0], false);
  assert.equal(m.difficultWords[0].word, "שלום");
});

test("v2 missions (full story copies) and v3 missions (storyProgress + customStories) read the same", () => {
  const v2 = {
    children: [
      {
        id: "c1",
        name: "א",
        missions: [
          {
            id: "m1",
            type: "reading",
            stories: [
              { id: "story_sea", title: "הים", pages: [["x"]], readCount: 2, lastReadDate: "2026-12-01" },
              { id: "story_1734567890123", title: "שלי", pages: [{ lines: ["a", "b"] }], readCount: 0 },
            ],
          },
        ],
      },
    ],
  };
  const fromV2 = normalizeFamily(v2, ctx()).children[0].missions[0];
  assert.deepEqual(fromV2.storyProgress, { story_sea: { readCount: 2, lastReadDate: "2026-12-01" } });
  assert.deepEqual(fromV2.customStories[0].pages, [["a", "b"]]);

  const v3 = clone(v2);
  delete v3.children[0].missions[0].stories;
  Object.assign(v3.children[0].missions[0], { storyProgress: fromV2.storyProgress, customStories: fromV2.customStories });
  const fromV3 = normalizeFamily(v3, ctx()).children[0].missions[0];
  assert.deepEqual(fromV3, fromV2);
});

// Security review SEC-3: values that would carry HTML or script into the page are coerced or dropped
test("SEC-3 payloads are coerced or dropped by normalizeFamily", () => {
  const evil = '<img src=x onerror="alert(1)">';
  const raw = {
    children: [
      {
        id: "c/1",
        name: evil.repeat(5),
        avatar: evil,
        missions: [
          {
            id: "m 1",
            type: "reading",
            title: evil,
            icon: evil,
            stickersPerToken: evil,
            dailyStickerLimit: evil,
            albumArtStyle: evil,
            prizeTiers: [
              { id: evil, cost: evil, title: evil, description: evil },
              { cost: 2 },
              { cost: 1e9 },
            ],
            items: [
              { id: evil, read: "yes", difficulty: evil, rarity: evil, stickerIndex: 999, stickerMedium: evil,
                feedbackAuthor: evil, feedbackTags: [evil, 5, { x: 1 }, null], requiredUnits: evil, completedUnits: evil },
              { id: 2 },
              { id: 3 },
              { id: 4 },
            ],
            redeemedHistory: [{ id: "r", title: evil, cost: evil, date: { toString: () => evil } }],
            difficultWords: [{ word: evil, source: evil, count: evil, mastered: evil, date: 5 }],
            storyProgress: { [evil]: { readCount: evil, lastReadDate: 7 } },
            customStories: [
              { id: "story_1734567890123", title: evil, emoji: evil, difficulty: evil, level: evil, pages: { length: evil } },
              { id: "story_1734567890124", title: "ok", pages: [["line", 5]] },
              { id: "story_1734567890125", title: "ok", pages: [["line"]] },
            ],
          },
        ],
      },
    ],
  };
  const f = normalizeFamily(raw, ctx());
  const child = f.children[0];
  assert.equal(child.id, "c_1");
  assert.equal(child.name.length, 60);
  assert.equal(child.avatar.length, 16);
  const m = child.missions[0];
  assert.equal(m.id, "m_1");
  assert.equal(m.title.length, evil.length > 120 ? 120 : evil.length);
  assert.equal(m.stickersPerToken, 4);
  assert.equal(m.dailyStickerLimit, 1);
  assert.equal(m.albumArtStyle, "mixed");
  assert.deepEqual(m.prizeTiers.map((t) => t.cost), [1, 2, 20]);
  assert.ok(m.prizeTiers.every((t) => typeof t.cost === "number"));
  const it = m.items[0];
  assert.equal(it.read, true);
  assert.ok([1, 2, 3].includes(it.difficulty));
  assert.ok(["normal", "silver", "gold"].includes(it.rarity));
  assert.ok(it.stickerIndex >= 0 && it.stickerIndex < 16);
  assert.ok(["watercolor", "pencil"].includes(it.stickerMedium));
  assert.equal(it.feedbackAuthor, "אבא");
  assert.deepEqual(it.feedbackTags, [evil.slice(0, 60)]);
  assert.equal(typeof it.requiredUnits, "number");
  assert.equal(it.completedUnits, it.requiredUnits);
  assert.deepEqual(m.redeemedHistory[0].cost, 0);
  assert.equal(m.redeemedHistory[0].date, "");
  assert.equal(m.difficultWords[0].count, 1);
  assert.equal(m.difficultWords[0].mastered, true);
  assert.equal(m.difficultWords[0].date, "");
  // story ids become safe ids; numbers are numbers
  const [progressId] = Object.keys(m.storyProgress);
  assert.match(progressId, /^[\w-]+$/);
  assert.equal(m.storyProgress[progressId].readCount, 0);
  assert.equal(m.storyProgress[progressId].lastReadDate, "");
  // a story whose pages are not lists of text lines is dropped
  assert.deepEqual(m.customStories.map((s) => s.id), ["story_1734567890125"]);
  // nothing in the result is anything but plain data
  const json = JSON.stringify(f);
  assert.doesNotMatch(json, /function|undefined/);
});

test("prototype keys in the input do not pollute anything", () => {
  const raw = JSON.parse('{"__proto__": {"polluted": 1}, "children": [{"name": "a", "__proto__": {"x": 1}, "missions": [{"__proto__": {"y": 1}}]}]}');
  const f = normalizeFamily(raw, ctx());
  assert.equal({}.polluted, undefined);
  assert.equal(f.polluted, undefined);
  assert.equal(f.children[0].x, undefined);
  assert.equal(f.children[0].missions[0].y, undefined);
});

test("limits shared with firestore.rules are applied", () => {
  const mission = (i) => ({
    id: `m${i}`,
    type: "reading",
    items: Array.from({ length: 30 }, (_, k) => ({ id: k + 1 })),
    difficultWords: Array.from({ length: 600 }, (_, k) => ({ id: `w${k}`, word: `מילה${k}` })),
    redeemedHistory: Array.from({ length: 300 }, (_, k) => ({ id: `r${k}`, cost: 0 })),
    storyProgress: Object.fromEntries(Array.from({ length: 250 }, (_, k) => [`s${k}`, { readCount: 1 }])),
    customStories: Array.from({ length: 40 }, (_, k) => ({ id: `story_17345678901${String(k).padStart(2, "0")}`, title: "t", pages: [["x"]] })),
  });
  const raw = {
    children: Array.from({ length: 25 }, (_, c) => ({
      id: `c${c}`,
      name: `ילד ${c}`,
      missions: c === 0 ? Array.from({ length: 30 }, (_, i) => mission(i)) : [mission(0)],
    })),
  };
  const f = normalizeFamily(raw, ctx());
  assert.equal(f.children.length, 20);
  assert.equal(f.children[0].missions.length, 20);
  const m = f.children[0].missions[0];
  assert.equal(m.items.length, 24);
  assert.equal(m.difficultWords.length, 500);
  assert.equal(m.redeemedHistory.length, 200);
  assert.equal(Object.keys(m.storyProgress).length, 200);
  assert.equal(m.customStories.length, 30);
});

test("ids: repeated child, mission and step ids are made unique", () => {
  const raw = {
    children: [
      { id: "c", name: "א", missions: [{ id: "m", items: [{ id: 1 }, { id: 1 }, { id: 3 }, { id: 4 }] }, { id: "m" }] },
      { id: "c", name: "ב" },
    ],
  };
  const f = normalizeFamily(raw, ctx());
  assert.deepEqual(f.children.map((c) => c.id), ["c", "c_2"]);
  assert.deepEqual(f.children[0].missions.map((m) => m.id), ["m", "m_2"]);
  assert.deepEqual(f.children[0].missions[0].items.map((it) => it.id), [1, 2, 3, 4]);
  // a child without missions gets a reading album
  assert.equal(f.children[1].missions[0].type, "reading");
});

test("membership fields: e-mails cleaned, invite kept only in the exact shape the rules check", () => {
  const base = { children: [{ id: "c", name: "א" }] };
  const f = normalizeFamily({ ...base, memberEmails: [" A@Example.com ", "a@example.com", "", "b@example.com"] }, ctx());
  assert.deepEqual(f.memberEmails, ["a@example.com", "b@example.com"]);
  const good = { code: "A".repeat(18), expiresAt: NOW + 1000 };
  assert.deepEqual(normalizeFamily({ ...base, invite: { ...good, extra: "<x>" } }, ctx()).invite, good);
  for (const bad of [
    { code: "A".repeat(15), expiresAt: NOW },
    { code: "A".repeat(65), expiresAt: NOW },
    { code: "A".repeat(18), expiresAt: 1.5 },
    { code: 123456789012345678, expiresAt: NOW },
    "invite",
  ]) {
    assert.equal(normalizeFamily({ ...base, invite: bad }, ctx()).invite, undefined, JSON.stringify(bad));
  }
  assert.equal(normalizeFamily({ ...base, joinCode: "x" }, ctx()).joinCode, undefined);
});

test("isFamilyUntouched: only a single child with nothing done anywhere", () => {
  const fresh = createDefaultFamily(null, null, ctx());
  assert.equal(isFamilyUntouched(fresh), true);
  const done = clone(fresh);
  done.children[0].missions[0].items[0].read = true;
  assert.equal(isFamilyUntouched(done), false);
  const partial = clone(fresh);
  partial.children[0].missions[0].items[5].completedUnits = 1;
  assert.equal(isFamilyUntouched(partial), false);
  const note = clone(fresh);
  note.children[0].missions[0].items[0].feedbackText = " יפה ";
  assert.equal(isFamilyUntouched(note), false);
  const word = clone(fresh);
  word.children[0].missions[0].difficultWords.push({ word: "x" });
  assert.equal(isFamilyUntouched(word), false);
  const read = clone(fresh);
  read.children[0].missions[0].storyProgress = { story_sea: { readCount: 1 } };
  assert.equal(isFamilyUntouched(read), false);
  const two = clone(fresh);
  two.children.push(clone(two.children[0]));
  assert.equal(isFamilyUntouched(two), false);
});

// Security invariant 4 (SEC-2): a backup file can never change who belongs to the family
test("replaceContentKeepMembership keeps parents, invite and owner from the current family", () => {
  const current = {
    ownerUid: "owner",
    memberEmails: ["a@example.com", "b@example.com"],
    invite: { code: "C".repeat(18), expiresAt: NOW + 1 },
    children: [{ id: "old" }],
  };
  const file = {
    ownerUid: "attacker",
    memberEmails: ["attacker@example.com"],
    invite: { code: "K".repeat(18), expiresAt: NOW + 9e9 },
    joinCode: "K".repeat(18),
    children: [{ id: "new" }],
  };
  const out = replaceContentKeepMembership(current, file, "a@example.com");
  assert.deepEqual(out.memberEmails, current.memberEmails);
  assert.notEqual(out.memberEmails, current.memberEmails);
  assert.deepEqual(out.invite, current.invite);
  assert.equal(out.ownerUid, "owner");
  assert.equal("joinCode" in out, false);
  assert.deepEqual(out.children, [{ id: "new" }]);
  // local mode: no parents yet; signed in with an empty list, only one's own e-mail
  const local = replaceContentKeepMembership({ ownerUid: "local", memberEmails: [] }, file);
  assert.deepEqual(local.memberEmails, []);
  assert.equal("invite" in local, false);
  assert.deepEqual(replaceContentKeepMembership({ ownerUid: "u", memberEmails: [] }, file, "me@example.com").memberEmails, ["me@example.com"]);
  // the input objects are not changed
  assert.deepEqual(file.memberEmails, ["attacker@example.com"]);
});

test("schemaVersionOf: a missing or invalid version is the old structure (2)", () => {
  assert.equal(schemaVersionOf({}), 2);
  assert.equal(schemaVersionOf(null), 2);
  assert.equal(schemaVersionOf({ schemaVersion: 0 }), 2);
  assert.equal(schemaVersionOf({ schemaVersion: "3" }), 3);
  assert.equal(schemaVersionOf({ schemaVersion: 4 }), 4);
});

test("normalizing twice changes nothing (stable shape)", () => {
  const once = normalizeFamily({ children: [{ id: "c", name: "א", missions: [{ id: "m", type: "english", items: [{ id: 1, read: true }] }] }] }, ctx());
  assert.deepEqual(normalizeFamily(clone(once), ctx()), once);
});
