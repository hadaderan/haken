// Named content commands: (draft, payload, ctx) → result. The store hands each one a copy of the family
// (the draft) to change; a result with `rejected` leaves the family as it was. PURE: no DOM, no storage.
// ctx = { now (ms), today (local YYYY-MM-DD), rng () → [0,1), content }.
// Membership (invites, joining, removing, leaving) is not a command: see src/storage/membership.js.

import { awardUnit, isDailyCapped } from "../domain/awards.js";
import { createDefaultFamily, normalizeFamily, replaceContentKeepMembership } from "../domain/family.js";
import {
  MAX_CHILDREN,
  MAX_CUSTOM_STORIES,
  MAX_MISSIONS_PER_CHILD,
  MAX_REDEMPTIONS,
  MAX_WORDS,
} from "../domain/limits.js";
import { createMission } from "../domain/mission.js";
import { getStepProgression } from "../domain/progression.js";
import { missionMetrics } from "../domain/rewards.js";
import { getMissionStories } from "../domain/stories.js";

const iso = (ctx) => new Date(ctx.now).toISOString();
const MISSING = { rejected: "missing" };

function findChild(draft, childId) {
  return draft.children.find((c) => c.id === childId) || null;
}

function findMission(draft, childId, missionId) {
  const child = findChild(draft, childId);
  const mission = child ? child.missions.find((m) => m.id === missionId) : null;
  return mission ? { child, mission } : null;
}

// Replaces everything in the draft (import, clear)
function replaceAll(draft, next) {
  Object.keys(draft).forEach((k) => delete draft[k]);
  Object.assign(draft, next);
}

// ---------- Children and missions ----------

export function addChild(draft, { name, avatar, firstType }, ctx) {
  if (!name) return { rejected: "invalid" };
  if (draft.children.length >= MAX_CHILDREN) return { rejected: "limit" };
  const mission = createMission({ type: firstType, itemCount: 16, dailyStickerLimit: 1 }, ctx);
  const child = { id: `child_${ctx.now}`, name, avatar: avatar || "🧒", activeMissionId: mission.id, missions: [mission] };
  draft.children.push(child);
  return { childId: child.id };
}

export function deleteChild(draft, { childId }) {
  if (draft.children.length <= 1) return { rejected: "last-child" };
  if (!findChild(draft, childId)) return MISSING;
  draft.children = draft.children.filter((c) => c.id !== childId);
  return { nextChildId: draft.children[0].id };
}

// options: type, title, itemCount, stickersPerToken, dailyStickerLimit (as createMission takes them)
export function addMission(draft, { childId, ...options }, ctx) {
  const child = findChild(draft, childId);
  if (!child) return MISSING;
  if (child.missions.length >= MAX_MISSIONS_PER_CHILD) return { rejected: "limit" };
  const mission = createMission(options, ctx);
  child.missions.push(mission);
  return { missionId: mission.id, title: mission.title };
}

export function deleteMission(draft, { childId, missionId }, ctx) {
  const found = findMission(draft, childId, missionId);
  if (!found) return MISSING;
  const { child } = found;
  child.missions = child.missions.filter((m) => m.id !== missionId);
  // A child always has at least one mission: start a fresh reading album if this was the last
  if (child.missions.length === 0) child.missions.push(createMission({ type: "reading" }, ctx));
  child.activeMissionId = child.missions[0].id;
  return { nextMissionId: child.missions[0].id };
}

// The settings window: the child's name and avatar, and the mission's settings and prize tiers.
// Empty texts keep the current value. tiers: [{ cost, title, description }] by tier position.
export function saveSettings(draft, { childId, missionId, childName, childAvatar, title, stickersPerToken, dailyStickerLimit, tiers = [] }) {
  const found = findMission(draft, childId, missionId);
  if (!found) return MISSING;
  const { child, mission } = found;
  child.name = childName || child.name;
  child.avatar = childAvatar || "🧒";
  mission.title = title || mission.title;
  mission.stickersPerToken = Math.min(mission.items.length, Math.max(1, Number(stickersPerToken) || 4));
  mission.dailyStickerLimit = Math.max(0, Number(dailyStickerLimit));
  // Refresh silver/gold rarity milestones if stickersPerToken changed
  mission.items.forEach((it, idx) => {
    it.rarity = getStepProgression(idx + 1, mission.items.length, mission.stickersPerToken).rarity;
  });
  tiers.forEach((t, idx) => {
    if (!mission.prizeTiers[idx]) return;
    mission.prizeTiers[idx] = {
      ...mission.prizeTiers[idx],
      cost: Math.max(1, Number(t.cost) || 1),
      title: t.title || mission.prizeTiers[idx].title,
      description: t.description,
    };
  });
  return {};
}

export function setArtStyle(draft, { childId, missionId, style }) {
  const found = findMission(draft, childId, missionId);
  if (!found) return MISSING;
  found.mission.albumArtStyle = style;
  return {};
}

// ---------- Album items ----------

// The card editor. Marking a sticker done by hand counts toward the daily limit of the chosen date,
// unless a parent approves it (domain/awards.js). Units set by hand are never limited.
export function saveItem(draft, { childId, missionId, itemId, read, completedUnits, title, date, stickerIndex, stickerMedium, feedbackAuthor, feedbackText, feedbackTags, parentOverride }, ctx) {
  const found = findMission(draft, childId, missionId);
  const book = found && found.mission.items.find((b) => b.id === itemId);
  if (!book) return MISSING;
  const { mission } = found;
  const wasRead = book.read;
  const chosenDate = date || ctx.today;
  if (!wasRead && read && !parentOverride && isDailyCapped(mission, chosenDate, itemId)) return { rejected: "limit" };
  const prevTokens = missionMetrics(mission, ctx.today).totalTokensEarned;
  book.read = read;
  book.completedUnits = completedUnits;
  book.title = title || `שלב ${itemId}`;
  book.readDate = book.read ? chosenDate : "";
  book.stickerIndex = stickerIndex;
  book.stickerMedium = stickerMedium;
  book.feedbackAuthor = feedbackAuthor;
  book.feedbackText = feedbackText;
  book.feedbackTags = [...feedbackTags];
  book.updatedAt = iso(ctx);
  return {
    earned: !wasRead && book.read,
    rarity: book.rarity,
    newToken: missionMetrics(mission, ctx.today).totalTokensEarned > prevTokens,
  };
}

// One unit of work on a card, done today: an English lesson, or a parent's override of a story's
// "the sticker waits for tomorrow". title: renames a card still called "ספרון N".
// status (domain/awards.js): earned | progress | limit | again | missing; only earned and progress change it.
export function completeUnit(draft, { childId, missionId, itemId, override = false, title }, ctx) {
  const found = findMission(draft, childId, missionId);
  const item = found ? found.mission.items.find((b) => b.id === itemId) : null;
  return applyUnit(found && found.mission, item, { override, title }, ctx);
}

function applyUnit(mission, item, { override, title }, ctx) {
  const result = mission ? awardUnit(mission, item, { date: ctx.today, override, now: ctx.now }) : { status: "missing", events: [] };
  if (result.status !== "earned" && result.status !== "progress") return { ...result, rejected: result.status };
  if (title && item.title.startsWith("ספרון ")) item.title = title;
  return result;
}

// ---------- Stories ----------

// A story read to the end: counted in the story's progress, and one unit of the next sticker
// (domain/awards.js). status: earned | progress | limit (the reading still counts) | album-full
export function recordStoryRead(draft, { childId, missionId, storyId }, ctx) {
  const found = findMission(draft, childId, missionId);
  if (!found) return MISSING;
  const { mission } = found;
  const story = getMissionStories(mission, ctx).find((s) => s.id === storyId);
  if (!story) return MISSING;
  // Progress is kept per story id; the story text itself is never copied into the family
  mission.storyProgress = mission.storyProgress || {};
  mission.storyProgress[story.id] = { readCount: (Number(story.readCount) || 0) + 1, lastReadDate: ctx.today };

  const nextItem = mission.items.find((it) => !it.read);
  if (!nextItem) return { status: "album-full", storyTitle: story.title, events: [] };
  const { rejected, ...result } = applyUnit(mission, nextItem, { override: false, title: story.title }, ctx);
  return { ...result, storyTitle: story.title };
}

// pages: [[line, …], …] (one or two pages)
export function addStory(draft, { childId, missionId, title, emoji, difficulty, level, pages }, ctx) {
  const found = findMission(draft, childId, missionId);
  if (!found) return MISSING;
  const { mission } = found;
  if (!title || !pages.length || !pages[0].length) return { rejected: "invalid" };
  mission.customStories = mission.customStories || [];
  if (mission.customStories.length >= MAX_CUSTOM_STORIES) return { rejected: "limit" };
  mission.customStories.push({
    id: `story_${ctx.now}`,
    title: title.slice(0, 200),
    emoji: emoji.slice(0, 24),
    difficulty,
    level,
    pages: pages.map((p) => p.map((line) => line.slice(0, 1000))),
  });
  return {};
}

// ---------- Rewards ----------

export function redeemPrize(draft, { childId, missionId, title, cost }, ctx) {
  const found = findMission(draft, childId, missionId);
  if (!found) return MISSING;
  const { mission } = found;
  const price = Math.max(1, Number(cost) || 1);
  const saved = missionMetrics(mission, ctx.today).savedTokens;
  if (price > saved) return { rejected: "not-enough", savedTokens: saved };
  if (mission.redeemedHistory.length >= MAX_REDEMPTIONS) return { rejected: "limit" };
  mission.redeemedHistory.push({ id: `r_${ctx.now}`, title, cost: price, date: ctx.today });
  return {};
}

export function undoRedeem(draft, { childId, missionId, id }) {
  const found = findMission(draft, childId, missionId);
  if (!found) return MISSING;
  found.mission.redeemedHistory = found.mission.redeemedHistory.filter((r) => r.id !== id);
  return {};
}

// ---------- Hard words ----------

// Typed by a parent (a word from a printed booklet): added, or counted again if already there
export function addHardWord(draft, { childId, missionId, word, source }, ctx) {
  const found = findMission(draft, childId, missionId);
  if (!found) return MISSING;
  const { mission } = found;
  if (!word) return { rejected: "invalid" };
  const existing = mission.difficultWords.find((w) => w.word === word);
  if (existing) {
    existing.count = (Number(existing.count) || 1) + 1;
    existing.mastered = false;
    existing.source = source;
    return {};
  }
  if (mission.difficultWords.length >= MAX_WORDS) return { rejected: "limit" };
  mission.difficultWords.push({ id: `hw_${ctx.now}`, word, source, count: 1, mastered: false, date: ctx.today });
  return {};
}

// A word tapped in the reader: removed if it is being practised, back to practice if it was learned,
// otherwise added. outcome: removed | restored | added
export function toggleStoryWord(draft, { childId, missionId, word, storyTitle }, ctx) {
  const found = findMission(draft, childId, missionId);
  if (!found) return MISSING;
  const { mission } = found;
  if (!word) return { rejected: "invalid" };
  const existing = mission.difficultWords.find((w) => w.word === word);
  if (existing && !existing.mastered) {
    mission.difficultWords = mission.difficultWords.filter((w) => w.word !== word);
    return { outcome: "removed" };
  }
  if (existing) {
    existing.mastered = false;
    existing.count = (Number(existing.count) || 1) + 1;
    existing.source = storyTitle;
    return { outcome: "restored" };
  }
  if (mission.difficultWords.length >= MAX_WORDS) return { rejected: "limit" };
  mission.difficultWords.push({
    id: `hw_${ctx.now}_${ctx.rng().toString(36).slice(2, 6)}`,
    word,
    source: storyTitle,
    count: 1,
    mastered: false,
    date: ctx.today,
  });
  return { outcome: "added" };
}

export function toggleHardWord(draft, { childId, missionId, id }) {
  const found = findMission(draft, childId, missionId);
  const entry = found && found.mission.difficultWords.find((w) => w.id === id);
  if (!entry) return MISSING;
  entry.mastered = !entry.mastered;
  return { mastered: entry.mastered, word: entry.word };
}

export function removeHardWord(draft, { childId, missionId, id }) {
  const found = findMission(draft, childId, missionId);
  if (!found) return MISSING;
  found.mission.difficultWords = found.mission.difficultWords.filter((w) => w.id !== id);
  return {};
}

// ---------- Whole family ----------

// A backup file (already normalized) replaces the content; who belongs to the family never comes
// from a file.
export function importBackup(draft, { family, myEmail = "" }) {
  replaceAll(draft, replaceContentKeepMembership(draft, family, myEmail));
  return {};
}

// "Delete everything": a fresh first child and mission, same parents
export function clearAll(draft, _payload, ctx) {
  const fresh = replaceContentKeepMembership(draft, createDefaultFamily(null, null, ctx));
  replaceAll(draft, normalizeFamily(fresh, ctx));
  return {};
}
