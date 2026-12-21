// One mission: its album items, settings and lists. Creating and sanitizing. Pure: ctx = { now, content }.

import { STICKER_CATALOG } from "../stickers/catalog.js";
import { MISSION_TYPES } from "./mission-types.js";
import { getStepProgression } from "./progression.js";
import { normalizeRedeemed } from "./rewards.js";
import { asObj, clampInt, cleanStr } from "./sanitize.js";
import { normalizeMissionStories } from "./stories.js";
import { normalizeWords } from "./words.js";

// Factory helpers
export function createDefaultTiers() {
  return [
    {
      id: "small",
      cost: 1,
      title: "פרס קטן עכשיו",
      description: "גלידה, מדבקות אמיתיות, משחק קצר לבחירה או הפתעה קטנה.",
    },
    {
      id: "medium",
      cost: 2,
      title: "פרס בינוני (שמירת 2 זכויות)",
      description: "בחירת סרט ערב, יצירה שווה או בילוי קטן עם אבא/אמא.",
    },
    {
      id: "big",
      cost: 4,
      title: "פרס ענק! (שמירת כל 4 הזכויות)",
      description: "יום כיף מיוחד לבחירתך, מתנה גדולה או פעילות משפחתית חגיגית.",
    },
  ];
}

export function normalizeTiers(raw) {
  if (!Array.isArray(raw) || raw.length !== 3) return createDefaultTiers();
  return raw.map((t, i) => {
    const o = asObj(t) || {};
    return {
      id: cleanStr(o.id || `tier_${i}`, 40),
      cost: clampInt(o.cost, 1, 20, 1),
      title: cleanStr(o.title, 200),
      description: cleanStr(o.description, 500),
    };
  });
}

export function createMission({ id, type = "reading", title, itemCount = 16, stickersPerToken = 4, dailyStickerLimit = 1 }, ctx) {
  const meta = MISSION_TYPES[type] || MISSION_TYPES.custom;
  const count = Math.min(24, Math.max(4, Number(itemCount) || 16));
  const perTok = Math.min(count, Math.max(1, Number(stickersPerToken) || 4));
  const items = Array.from({ length: count }).map((_, idx) => {
    const stepNum = idx + 1;
    const stIdx = idx % STICKER_CATALOG.length;
    const prog = getStepProgression(stepNum, count, perTok);
    return {
      id: stepNum,
      title: `${meta.itemPrefix} ${stepNum}`,
      read: false,
      readDate: "",
      difficulty: prog.difficulty,
      requiredUnits: prog.requiredUnits,
      completedUnits: 0,
      rarity: prog.rarity,
      stickerIndex: stIdx,
      stickerMedium: STICKER_CATALOG[stIdx].defaultMedium,
      feedbackAuthor: "אבא",
      feedbackText: "",
      feedbackTags: [],
      updatedAt: null,
    };
  });

  return {
    id: id || `mission_${ctx.now}`,
    type,
    title: title || meta.label,
    icon: meta.icon,
    stickersPerToken: perTok,
    dailyStickerLimit: Math.max(0, Number(dailyStickerLimit ?? 1)),
    albumArtStyle: "mixed",
    prizeTiers: createDefaultTiers(),
    items,
    redeemedHistory: [],
    difficultWords: [],
    // Built-in stories are not copied: only progress per story id, plus stories the parents write
    storyProgress: {},
    customStories: [],
  };
}

export function normalizeItem(it, idx, totalCount, perToken, meta) {
  const stepNum = clampInt(Number(it.id) || idx + 1, 1, 9999, idx + 1);
  const prog = getStepProgression(stepNum, totalCount, perToken);
  const stIdx =
    typeof it.stickerIndex === "number" && it.stickerIndex >= 0 && it.stickerIndex < STICKER_CATALOG.length
      ? it.stickerIndex
      : idx % STICKER_CATALOG.length;
  const requiredUnits = Number(it.requiredUnits) >= 1 ? Number(it.requiredUnits) : prog.requiredUnits;
  const isRead = Boolean(it.read);
  const completedUnits = isRead
    ? requiredUnits
    : Math.min(requiredUnits, Math.max(0, Number(it.completedUnits) || 0));

  return {
    id: stepNum,
    title: typeof it.title === "string" && it.title.trim() ? it.title.trim().slice(0, 200) : `${meta.itemPrefix} ${stepNum}`,
    read: isRead,
    readDate: typeof it.readDate === "string" ? it.readDate : "",
    difficulty: [1, 2, 3].includes(Number(it.difficulty)) ? Number(it.difficulty) : prog.difficulty,
    requiredUnits,
    completedUnits,
    rarity: ["normal", "silver", "gold"].includes(it.rarity) ? it.rarity : prog.rarity,
    stickerIndex: stIdx,
    stickerMedium: ["watercolor", "pencil"].includes(it.stickerMedium)
      ? it.stickerMedium
      : STICKER_CATALOG[stIdx].defaultMedium,
    feedbackAuthor: ["אבא", "אמא", "אבא ואמא"].includes(it.feedbackAuthor) ? it.feedbackAuthor : "אבא",
    feedbackText: typeof it.feedbackText === "string" ? it.feedbackText.slice(0, 5000) : "",
    feedbackTags: Array.isArray(it.feedbackTags)
      ? it.feedbackTags.filter((t) => typeof t === "string").slice(0, 20).map((t) => t.slice(0, 60))
      : [],
    updatedAt: typeof it.updatedAt === "string" ? it.updatedAt.slice(0, 40) : null,
  };
}

// One sanitizing step for every family that comes from the cloud, this device, or a backup file.
// It reads both the old shape (v2: mission.stories with copies of the built-in stories) and the
// current one, and always returns the current in-memory shape.
export function normalizeMission(m, cIdx, mIdx, ctx) {
  const type = MISSION_TYPES[m.type] ? m.type : "reading";
  const meta = MISSION_TYPES[type];
  const rawItems = (Array.isArray(m.items) ? m.items : Array.isArray(m.books) ? m.books : [])
    .map((it) => asObj(it) || {})
    .slice(0, 24);
  const totalCount = rawItems.length > 0 ? rawItems.length : 16;
  const perToken = clampInt(Number(m.stickersPerToken) || 4, 1, totalCount, 4);
  const items =
    rawItems.length > 0
      ? rawItems.map((it, i) => normalizeItem(it, i, totalCount, perToken, meta))
      : createMission({ type, itemCount: 16, stickersPerToken: perToken }, ctx).items;
  // Two cards with the same step number would share one entry in the cloud
  const seenSteps = new Set();
  items.forEach((it) => {
    if (seenSteps.has(it.id)) {
      let n = 1;
      while (seenSteps.has(n)) n += 1;
      it.id = n;
    }
    seenSteps.add(it.id);
  });

  return {
    id: m.id ?? `mission_${cIdx}_${mIdx}`,
    type,
    title: typeof m.title === "string" && m.title.trim() ? m.title.trim().slice(0, 120) : meta.label,
    icon: typeof m.icon === "string" && m.icon.trim() ? m.icon.trim().slice(0, 16) : meta.icon,
    stickersPerToken: perToken,
    dailyStickerLimit: typeof m.dailyStickerLimit === "number" ? clampInt(m.dailyStickerLimit, 0, 50, 1) : 1,
    albumArtStyle: ["mixed", "watercolor", "pencil"].includes(m.albumArtStyle) ? m.albumArtStyle : "mixed",
    prizeTiers: normalizeTiers(m.prizeTiers),
    items,
    redeemedHistory: normalizeRedeemed(m.redeemedHistory),
    difficultWords: normalizeWords(m.difficultWords),
    ...normalizeMissionStories(m, ctx),
  };
}
