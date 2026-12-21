// Shared helpers for the zero-dependency test suite (node:test + node:assert, no packages).
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

export const path = (rel) => join(ROOT, rel);
export const exists = (rel) => existsSync(path(rel));
export const read = (rel) => readFileSync(path(rel), "utf8");

// Runs one of the site's classic (non-module) scripts, such as config.js or content/lessons.js,
// in an isolated context with a bare `window`, and returns that window.
export function runClassicScript(rel, extraGlobals = {}) {
  const window = {};
  const context = vm.createContext({ window, ...extraGlobals });
  vm.runInContext(read(rel), context, { filename: rel });
  return window;
}

// All files under a folder (relative to the project root) whose name matches `test`.
export function listFiles(relDir, test = () => true) {
  if (!exists(relDir)) return [];
  const out = [];
  const walk = (abs) => {
    for (const name of readdirSync(abs)) {
      const full = join(abs, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (test(name)) out.push(relative(ROOT, full));
    }
  };
  walk(path(relDir));
  return out.sort();
}

// The site's own JavaScript: src/**/*.js (entry src/main.js), qr.js and sw.js.
export function siteScripts() {
  return [
    ...["qr.js", "sw.js"].filter(exists),
    ...listFiles("src", (n) => n.endsWith(".js")),
  ];
}
