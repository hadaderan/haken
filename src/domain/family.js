// The family aggregate: creating it, reading every stored shape (v1, v2, v3, backup files) into the
// current one, and the membership rule for replacing its content. Pure: ctx = { now, content }.

import { DATA_SCHEMA_VERSION, MAX_CHILDREN, MAX_MISSIONS_PER_CHILD } from "./limits.js";
import { MISSION_TYPES } from "./mission-types.js";
import { createMission, normalizeItem, normalizeMission, normalizeTiers } from "./mission.js";
import { normalizeRedeemed } from "./rewards.js";
import { asObj, uniqueIds } from "./sanitize.js";
import { normalizeStories, splitLegacyStories, storiesFromStorage } from "./stories.js";
import { normalizeWords } from "./words.js";

export function convertLegacyToChild(legacyRaw, ctx) {
  const perTok = Number(legacyRaw?.stickersPerToken) || 4;
  const baseMission = createMission({
    id: "mission_reading_1",
    type: "reading",
    title: "מבצע הקריאה",
    itemCount: 16,
    stickersPerToken: perTok,
    dailyStickerLimit: 1,
  }, ctx);

  if (legacyRaw && typeof legacyRaw === "object") {
    if (Array.isArray(legacyRaw.books) && legacyRaw.books.length > 0) {
      baseMission.items = legacyRaw.books.map((b, idx) =>
        normalizeItem(b, idx, legacyRaw.books.length, perTok, MISSION_TYPES.reading)
      );
    }
    baseMission.prizeTiers = normalizeTiers(legacyRaw.prizeTiers);
    baseMission.redeemedHistory = normalizeRedeemed(legacyRaw.redeemedHistory);
    if (Array.isArray(legacyRaw.stories) && legacyRaw.stories.length > 0) {
      Object.assign(baseMission, splitLegacyStories(normalizeStories(storiesFromStorage(legacyRaw.stories)), ctx));
    }
    baseMission.difficultWords = normalizeWords(legacyRaw.difficultWords);
    if (["mixed", "watercolor", "pencil"].includes(legacyRaw.albumArtStyle)) {
      baseMission.albumArtStyle = legacyRaw.albumArtStyle;
    }
  }

  return {
    id: "child_1",
    name: typeof legacyRaw?.childName === "string" && legacyRaw.childName.trim() ? legacyRaw.childName.trim() : "הילד/ה",
    avatar: "👧🏼",
    activeMissionId: baseMission.id,
    missions: [baseMission],
  };
}

export function createDefaultFamily(legacyData, ownerUser, ctx) {
  const firstChild = convertLegacyToChild(legacyData, ctx);
  const email = ownerUser?.email ? ownerUser.email.toLowerCase() : "";
  return {
    schemaVersion: DATA_SCHEMA_VERSION,
    ownerUid: ownerUser?.uid || "local",
    memberEmails: email ? [email] : [],
    activeChildId: firstChild.id,
    children: [firstChild],
    lastUpdated: new Date(ctx.now).toISOString(),
  };
}

export function normalizeFamily(raw, ctx) {
  if (!raw || typeof raw !== "object") return createDefaultFamily(null, null, ctx);
  if (Array.isArray(raw.books) && !Array.isArray(raw.children)) {
    return createDefaultFamily(raw, null, ctx);
  }

  const rawChildren = (Array.isArray(raw.children) ? raw.children : [])
    .map(asObj)
    .filter(Boolean)
    .slice(0, MAX_CHILDREN);
  const children =
    rawChildren.length > 0
      ? uniqueIds(
          rawChildren.map((ch, cIdx) => {
            const rawMissions = (Array.isArray(ch.missions) ? ch.missions : [])
              .map(asObj)
              .filter(Boolean)
              .slice(0, MAX_MISSIONS_PER_CHILD);
            const missions =
              rawMissions.length > 0
                ? uniqueIds(
                    rawMissions.map((m, mIdx) => normalizeMission(m, cIdx, mIdx, ctx)),
                    (i) => `mission_${cIdx}_${i}`
                  )
                : [createMission({ id: "mission_reading_1", type: "reading" }, ctx)];

            const activeMissionId = missions.some((m) => m.id === ch.activeMissionId)
              ? ch.activeMissionId
              : missions[0].id;

            return {
              id: ch.id ?? `child_${cIdx}`,
              name:
                typeof ch.name === "string" && ch.name.trim() ? ch.name.trim().slice(0, 60) : `ילד/ה ${cIdx + 1}`,
              avatar: typeof ch.avatar === "string" && ch.avatar.trim() ? ch.avatar.trim().slice(0, 16) : "🧒",
              activeMissionId,
              missions,
            };
          }),
          (i) => `child_${i}`
        )
      : createDefaultFamily(null, null, ctx).children;

  const activeChildId = children.some((c) => c.id === raw.activeChildId) ? raw.activeChildId : children[0].id;
  const memberEmails = Array.isArray(raw.memberEmails)
    ? Array.from(new Set(raw.memberEmails.map((e) => String(e).trim().toLowerCase()).filter(Boolean)))
    : [];

  const normalized = {
    schemaVersion: DATA_SCHEMA_VERSION,
    ownerUid: typeof raw.ownerUid === "string" && raw.ownerUid ? raw.ownerUid : "local",
    memberEmails,
    activeChildId,
    children,
    lastUpdated: typeof raw.lastUpdated === "string" ? raw.lastUpdated : new Date(ctx.now).toISOString(),
  };
  // Parent invite (QR / link): kept so the security rules can check a joining parent's code
  if (
    raw.invite &&
    typeof raw.invite.code === "string" &&
    raw.invite.code.length >= 16 &&
    raw.invite.code.length <= 64 &&
    Number.isInteger(raw.invite.expiresAt)
  ) {
    normalized.invite = { code: raw.invite.code, expiresAt: raw.invite.expiresAt };
  }
  return normalized;
}

// A family nobody has used yet: one child, nothing read, no prizes, words, notes or own stories.
export function isFamilyUntouched(fam) {
  if (fam.children.length !== 1) return false;
  return fam.children.every((ch) =>
    ch.missions.every(
      (m) =>
        m.items.every((it) => !it.read && !it.completedUnits && !String(it.feedbackText || "").trim()) &&
        m.redeemedHistory.length === 0 &&
        m.difficultWords.length === 0 &&
        m.customStories.length === 0 &&
        Object.values(m.storyProgress || {}).every((p) => !p.readCount)
    )
  );
}

// A backup file or "clear all" replaces the children and missions, never who belongs to the family
// (security invariant 4): the parents, the invite and the owner always come from the current family.
export function replaceContentKeepMembership(current, next, myEmail = "") {
  const out = { ...next };
  out.memberEmails = [...(current.memberEmails || [])];
  if (!out.memberEmails.length && myEmail) out.memberEmails = [myEmail];
  delete out.invite;
  delete out.joinCode;
  if (current.invite) out.invite = { ...current.invite };
  out.ownerUid = current.ownerUid;
  return out;
}

export function schemaVersionOf(data) {
  const v = Number(data?.schemaVersion);
  return Number.isFinite(v) && v > 0 ? v : 2;
}
