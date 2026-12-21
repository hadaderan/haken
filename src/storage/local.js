// This device's copy of the family: the whole family in local mode, and a mirror of the cloud family
// when signed in (so the next start shows something before the cloud answers).

import { createDefaultFamily, normalizeFamily } from "../domain/family.js";
import { LEGACY_LOCAL_KEY, LOCAL_FAMILY_KEY, readKey, writeKey } from "./device.js";

export function loadLocalFamily(ctx) {
  try {
    const v2 = readKey(LOCAL_FAMILY_KEY);
    if (v2) return normalizeFamily(JSON.parse(v2), ctx);
    const legacy = readKey(LEGACY_LOCAL_KEY);
    if (legacy) return createDefaultFamily(JSON.parse(legacy), null, ctx);
    return createDefaultFamily(null, null, ctx);
  } catch {
    return createDefaultFamily(null, null, ctx);
  }
}

export function persistLocalFamily(family) {
  try {
    writeKey(LOCAL_FAMILY_KEY, JSON.stringify(family));
  } catch {
    // storage full or blocked: the cloud copy is still saved
  }
}
