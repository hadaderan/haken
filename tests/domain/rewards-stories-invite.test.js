import { test } from "node:test";
import assert from "node:assert/strict";
import { countStickersEarnedOnDate, missionMetrics } from "../../src/domain/rewards.js";
import { getMissionStories, storiesFromStorage } from "../../src/domain/stories.js";
import {
  INVITE_CODE_LENGTH,
  INVITE_TTL_MS,
  inviteLink,
  isInviteLive,
  isPendingJoinFresh,
  newInvite,
  parseJoinParam,
} from "../../src/domain/invite.js";
import { localIsoDate } from "../../src/domain/dates.js";
import { ctx, NOW, BUILT_IN } from "../helpers/domain.js";

const item = (id, read, readDate = "") => ({ id, read, readDate });

test("missionMetrics: tokens earned, spent and saved; the daily limit", () => {
  const mission = {
    stickersPerToken: 4,
    dailyStickerLimit: 1,
    items: [
      ...Array.from({ length: 8 }, (_, i) => item(i + 1, true, "2026-12-01")),
      item(9, true, "2026-12-21"),
      ...Array.from({ length: 7 }, (_, i) => item(10 + i, false)),
    ],
    redeemedHistory: [{ cost: 1 }, { cost: "x" }],
  };
  const m = missionMetrics(mission, "2026-12-21");
  assert.deepEqual(m, {
    totalBooks: 16,
    readCount: 9,
    remainingBooks: 7,
    perToken: 4,
    totalTokensEarned: 2,
    totalTokensSpent: 1,
    savedTokens: 1,
    progressInCurrentToken: 1,
    neededForNextToken: 3,
    dailyLimit: 1,
    earnedToday: 1,
    isDailyCapped: true,
  });
  assert.equal(missionMetrics(mission, "2026-12-22").isDailyCapped, false);
  assert.equal(missionMetrics({ ...mission, dailyStickerLimit: 0 }, "2026-12-21").isDailyCapped, false);
  // spending more than was earned never shows a negative balance
  assert.equal(missionMetrics({ ...mission, redeemedHistory: [{ cost: 9 }] }, "2026-12-21").savedTokens, 0);
});

test("stickers on a date: only done items with that date, optionally leaving one out", () => {
  const mission = { items: [item(1, true, "2026-12-21"), item(2, true, "2026-12-21"), item(3, false, "2026-12-21")] };
  assert.equal(countStickersEarnedOnDate(mission, "2026-12-21"), 2);
  assert.equal(countStickersEarnedOnDate(mission, "2026-12-21", 1), 1);
  assert.equal(countStickersEarnedOnDate(mission, "2026-12-20"), 0);
});

test("a reading mission's library: built-in stories, then the family's, each with its progress", () => {
  const mission = {
    type: "reading",
    storyProgress: { story_cat: { readCount: 2, lastReadDate: "2026-12-20" } },
    customStories: [{ id: "story_1734567890123", title: "שלי", pages: [["x"]] }],
  };
  const lib = getMissionStories(mission, ctx());
  assert.deepEqual(lib.map((s) => s.id), ["story_sea", "story_cat", "story_1734567890123"]);
  assert.deepEqual(lib.map((s) => s.readCount), [0, 2, 0]);
  assert.equal(lib[1].lastReadDate, "2026-12-20");
  // built-in stories are shared content: the library is a copy
  assert.equal(BUILT_IN[1].readCount, undefined);
  // other mission types have no built-in stories
  assert.deepEqual(getMissionStories({ ...mission, type: "math" }, ctx()).map((s) => s.id), ["story_1734567890123"]);
});

test("stored pages ({lines}) read back as lists of lines", () => {
  assert.deepEqual(storiesFromStorage([{ id: "s", pages: [{ lines: ["a"] }, ["b"], 5] }])[0].pages, [["a"], ["b"], []]);
  assert.equal(storiesFromStorage("x"), "x");
});

test("invites: 18 characters from the alphabet, 7 days, one link format", () => {
  const values = Uint32Array.from({ length: INVITE_CODE_LENGTH }, (_, i) => i * 7919);
  const inv = newInvite(values, NOW);
  assert.equal(inv.code.length, 18);
  assert.match(inv.code, /^[A-HJ-NP-Za-km-z2-9]+$/);
  assert.equal(inv.expiresAt, NOW + INVITE_TTL_MS);
  assert.equal(INVITE_TTL_MS, 7 * 24 * 3600 * 1000);
  assert.deepEqual(newInvite(values, NOW), inv); // deterministic for the same random values
  assert.equal(isInviteLive(inv, NOW), true);
  assert.equal(isInviteLive(inv, inv.expiresAt), false);
  assert.equal(isInviteLive(undefined, NOW), false);
  assert.equal(inviteLink("https://x.example", "fam id", inv.code), `https://x.example/?join=fam%20id~${inv.code}`);
});

test("?join= is accepted only in its exact shape", () => {
  assert.deepEqual(parseJoinParam("fam_1~ABCDEFGHJKLMNP"), { familyId: "fam_1", code: "ABCDEFGHJKLMNP" });
  for (const bad of [null, "", "fam_1", "fam~ABCDEFGHJKLMNP", "fam_1~short", "fam_1~ABCDEFGH<script>", "f/a/m~ABCDEFGHJKLMNP", `fam_1~${"A".repeat(65)}`]) {
    assert.equal(parseJoinParam(bad), null, String(bad));
  }
  assert.equal(isPendingJoinFresh({ at: NOW }, NOW + 23 * 3600e3), true);
  assert.equal(isPendingJoinFresh({ at: NOW }, NOW + 24 * 3600e3), false);
});

test("local dates use the device's time zone", () => {
  assert.equal(localIsoDate(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
  assert.equal(localIsoDate(new Date(2026, 11, 31, 0, 1)), "2026-12-31");
});
