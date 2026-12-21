// Device storage (src/storage/device.js): known keys only, and sign-out leaves no family data.
import { test } from "node:test";
import assert from "node:assert/strict";

class MemoryStorage {
  #m = new Map();
  getItem(k) {
    return this.#m.has(k) ? this.#m.get(k) : null;
  }
  setItem(k, v) {
    this.#m.set(k, String(v));
  }
  removeItem(k) {
    this.#m.delete(k);
  }
  keys() {
    return [...this.#m.keys()].sort();
  }
}

globalThis.window ??= {};
globalThis.location ??= { origin: "https://example.com" };
const storage = new MemoryStorage();
globalThis.localStorage = storage;
const device = await import("../../src/storage/device.js");

test("an unknown key is refused, so every key is in the list", () => {
  assert.throws(() => device.writeKey("something_new", "1"), /Unknown device key/);
  assert.throws(() => device.readKey("something_new"), /Unknown device key/);
});

test("the key lists cover each key once", () => {
  assert.equal(new Set(device.DEVICE_KEYS).size, device.DEVICE_KEYS.length);
  for (const k of [device.LOCAL_FAMILY_KEY, device.LOCAL_UI_SELECTION_KEY, device.PREFERRED_FAMILY_KEY, device.PENDING_JOIN_KEY]) {
    assert.ok(device.FAMILY_DATA_KEYS.includes(k), k);
  }
});

test("signing out removes the family data and keeps the device preferences", () => {
  device.DEVICE_KEYS.forEach((k) => device.writeKey(k, "x"));
  device.clearFamilyData();
  assert.deepEqual(storage.keys(), [...device.PREFERENCE_KEYS].sort());
});

test("the UI selection survives a round trip and bad JSON", () => {
  device.saveUiSelection({ child_1: "mission_1" });
  assert.deepEqual(device.loadUiSelection(), { child_1: "mission_1" });
  device.writeKey(device.LOCAL_UI_SELECTION_KEY, "{not json");
  assert.deepEqual(device.loadUiSelection(), {});
});
