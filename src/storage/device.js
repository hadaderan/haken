// Every localStorage key the app uses, and the only code that reads or writes them (besides the
// family copy in local.js). Security invariant 7: sign-out clears FAMILY_DATA_KEYS, and an unknown
// key throws, so a key added later can't be forgotten by the list.

import { APP_CONFIG } from "../config.js";

export const LOCAL_FAMILY_KEY = "family_missions_hub_v2";

export const LOCAL_UI_SELECTION_KEY = "family_missions_ui_sel_v1";

// Older single-child version kept its data under this key; it is moved into a family once.
export const LEGACY_LOCAL_KEY = APP_CONFIG.legacyLocalKey || "reading_dashboard_v1";

// Local-only UI selection (prevents one parent's child switch from hijacking the other parent's screen)
export function loadUiSelection() {
  try {
    return JSON.parse(readKey(LOCAL_UI_SELECTION_KEY) || "{}");
  } catch {
    return {};
  }
}

export function saveUiSelection(sel) {
  try {
    writeKey(LOCAL_UI_SELECTION_KEY, JSON.stringify(sel));
  } catch {
    // ignore storage errors
  }
}

export const PENDING_JOIN_KEY = "family_pending_join";

export const PREFERRED_FAMILY_KEY = "family_preferred_id";

export const FLASH_SETTINGS_KEY = "flash_letters_settings";

export const INSTALL_BANNER_KEY = "install_banner_dismissed";

// Every key above. Family data (removed on sign-out and when another account signs in) and device
// preferences (kept: the flash-letters settings and the dismissed install banner).
export const FAMILY_DATA_KEYS = [LOCAL_FAMILY_KEY, LOCAL_UI_SELECTION_KEY, PREFERRED_FAMILY_KEY, PENDING_JOIN_KEY];
export const PREFERENCE_KEYS = [FLASH_SETTINGS_KEY, INSTALL_BANNER_KEY, LEGACY_LOCAL_KEY];
export const DEVICE_KEYS = [...FAMILY_DATA_KEYS, ...PREFERENCE_KEYS];

function known(key) {
  if (!DEVICE_KEYS.includes(key)) throw new Error(`Unknown device key: ${key} (add it to src/storage/device.js)`);
  return key;
}

export function readKey(key) {
  return localStorage.getItem(known(key));
}

export function writeKey(key, value) {
  localStorage.setItem(known(key), value);
}

export function removeKey(key) {
  localStorage.removeItem(known(key));
}

// Signing out leaves nothing of the family on this device (shared tablets)
export function clearFamilyData() {
  FAMILY_DATA_KEYS.forEach((k) => localStorage.removeItem(k));
}
