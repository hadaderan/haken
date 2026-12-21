// A mission's story library: the built-in stories (from the content) plus the ones the parents wrote,
// joined with the progress per story id. Pure: the content comes in through ctx.

import { MAX_CUSTOM_STORIES } from "./limits.js";
import { MISSION_TYPES } from "./mission-types.js";
import { asObj, clampInt, cleanStr, keepOrder, safeId, uniqueIds } from "./sanitize.js";

// Built-in stories live in content/lessons.js and are never copied into a family: a mission keeps
// only progress per story id (storyProgress) and the stories the parents wrote (customStories).
// This merges them into the list the story library and reader show.
export function getMissionStories(mission, ctx) {
  const progress = mission.storyProgress || {};
  const withProgress = (st) => ({
    ...st,
    readCount: Number(progress[st.id]?.readCount) || 0,
    lastReadDate: progress[st.id]?.lastReadDate || "",
  });
  const builtIn = MISSION_TYPES[mission.type]?.hasStories ? ctx.content.DEFAULT_STORIES : [];
  return [...builtIn, ...(mission.customStories || [])].map(withProgress);
}

// Firestore cannot store a list inside a list, and story pages are lists of lines.
// In the cloud each page is saved as {lines: [...]}; in the app it is a plain list again.
export function storiesFromStorage(stories) {
  if (!Array.isArray(stories)) return stories;
  return stories.map((st) =>
    st && Array.isArray(st.pages)
      ? {
          ...st,
          pages: st.pages.map((p) => (Array.isArray(p) ? p : p && Array.isArray(p.lines) ? p.lines : [])),
        }
      : st
  );
}

// Stories whose pages are not lists of text lines are dropped
export function normalizeStories(raw) {
  if (!Array.isArray(raw)) return [];
  const list = raw
    .map(asObj)
    .filter(
      (st) =>
        st &&
        Array.isArray(st.pages) &&
        st.pages.every((p) => Array.isArray(p) && p.every((line) => typeof line === "string"))
    )
    .map((st) => ({
      id: st.id,
      title: cleanStr(st.title, 200),
      emoji: cleanStr(st.emoji, 24),
      difficulty: clampInt(st.difficulty, 1, 3, 1),
      level: cleanStr(st.level, 120),
      readCount: clampInt(st.readCount, 0, 1e6, 0),
      lastReadDate: typeof st.lastReadDate === "string" ? st.lastReadDate.slice(0, 40) : "",
      pages: st.pages.slice(0, 20).map((p) => p.slice(0, 40).map((line) => line.slice(0, 1000))),
      ...keepOrder(st),
    }));
  return uniqueIds(list, (i) => `story_${i}`);
}

// Progress per story id: {readCount, lastReadDate}. Covers built-in and family-written stories.
export function normalizeProgress(raw) {
  const out = {};
  Object.entries(asObj(raw) || {})
    .slice(0, 200)
    .forEach(([id, p]) => {
      const o = asObj(p) || {};
      out[safeId(id, "story")] = {
        readCount: clampInt(o.readCount, 0, 1e6, 0),
        lastReadDate: typeof o.lastReadDate === "string" ? o.lastReadDate.slice(0, 40) : "",
      };
    });
  return out;
}

// A story the parents wrote: its text, without progress (that is in storyProgress)
export function toCustomStory(st) {
  const { readCount, lastReadDate, ...rest } = st;
  return rest;
}

// The story editor gives stories ids like story_1734567890123; built-in ones have names (story_sea)
export const CUSTOM_STORY_ID = /^story_\d{9,}$/;

// Version 2 kept a full copy of every built-in story in each reading mission.
// Built-in copies keep only their progress; stories the parents wrote keep their text.
export function splitLegacyStories(stories, ctx) {
  const builtInIds = new Set(ctx.content.DEFAULT_STORIES.map((st) => st.id));
  const storyProgress = {};
  const customStories = [];
  stories.forEach((st) => {
    if (st.readCount > 0 || st.lastReadDate) {
      storyProgress[st.id] = { readCount: st.readCount, lastReadDate: st.lastReadDate };
    }
    if (!builtInIds.has(st.id) && CUSTOM_STORY_ID.test(st.id)) customStories.push(toCustomStory(st));
  });
  return { storyProgress, customStories: customStories.slice(0, MAX_CUSTOM_STORIES) };
}

// Story fields of a mission, from either shape (v3: storyProgress + customStories; v2: stories)
export function normalizeMissionStories(m, ctx) {
  if (asObj(m.storyProgress) || Array.isArray(m.customStories)) {
    const customStories = normalizeStories(storiesFromStorage(m.customStories))
      .slice(0, MAX_CUSTOM_STORIES)
      .map(toCustomStory);
    return { storyProgress: normalizeProgress(m.storyProgress), customStories };
  }
  return splitLegacyStories(normalizeStories(storiesFromStorage(m.stories)), ctx);
}
