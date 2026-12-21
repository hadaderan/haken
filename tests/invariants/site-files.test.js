// The site's entry and offline files: index.html loads src/main.js, and the service worker
// precaches every module so an installed app opens offline (sw.js CORE).
import { test } from "node:test";
import assert from "node:assert/strict";
import { read, listFiles } from "../helpers/project.js";

test("index.html loads the app from src/main.js as a module", () => {
  const scripts = [...read("index.html").matchAll(/<script\b[^>]*>/g)].map((m) => m[0]);
  assert.ok(scripts.some((s) => /type="module"/.test(s) && /src="src\/main\.js"/.test(s)), scripts.join("\n"));
  assert.ok(!scripts.some((s) => /src="app\.js"/.test(s)));
});

test("the service worker precaches every module of src/", () => {
  const sw = read("sw.js");
  const core = new Set([...sw.match(/const CORE = \[([\s\S]*?)\];/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]));
  const missing = listFiles("src", (n) => n.endsWith(".js")).map((f) => "/" + f).filter((f) => !core.has(f));
  assert.deepEqual(missing, []);
  const stale = [...core].filter((f) => f.startsWith("/src/") && !listFiles("src", () => true).includes(f.slice(1)));
  assert.deepEqual(stale, []);
});
