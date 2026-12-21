// Layering rule of the target architecture (docs/architecture.md, "Dependency rules").
// Pure modules must run in Node: no browser globals, no Firebase, no imports from UI layers.
// Until phase 2 creates src/, there is nothing to check and the test is skipped.
import { test } from "node:test";
import assert from "node:assert/strict";
import { read, listFiles, exists } from "../helpers/project.js";

// Folders whose files must stay pure (and therefore unit-testable with Node).
const PURE_DIRS = ["src/domain", "src/stickers"];
// Pure files that live elsewhere (mapping between the domain and the stored documents).
const PURE_FILES_PATTERN = /^src\/storage\/.*-mapping\.js$/;

const BROWSER_GLOBALS = /\b(window|document|localStorage|sessionStorage|navigator|location|history|firebase|alert|confirm|prompt)\s*[.(]/;
const UI_IMPORT = /\bfrom\s+["'][^"']*\/(ui|features|state|storage)\/[^"']*["']/;

const pureFiles = () => [
  ...PURE_DIRS.flatMap((d) => listFiles(d, (n) => n.endsWith(".js"))),
  ...listFiles("src/storage", (n) => n.endsWith(".js")).filter((f) => PURE_FILES_PATTERN.test(f)),
];

test("pure modules use no browser globals and import no UI, state or storage code", { skip: exists("src") ? false : "src/ does not exist yet (phase 2)" }, () => {
  const problems = [];
  for (const file of pureFiles()) {
    // Ignore comments so documentation may mention window or document
    const code = read(file).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
    if (BROWSER_GLOBALS.test(code)) problems.push(`${file}: uses a browser global (${code.match(BROWSER_GLOBALS)[0]})`);
    const isMapping = PURE_FILES_PATTERN.test(file);
    if (!isMapping && UI_IMPORT.test(code)) problems.push(`${file}: imports from ${code.match(UI_IMPORT)[0]}`);
  }
  assert.deepEqual(problems, []);
});

// Only the storage layer talks to Firebase, and only src/storage/device.js to localStorage
// (security invariant 7: one list of keys, cleared on sign-out).
const stripComments = (code) => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

test("only src/storage uses Firebase", { skip: exists("src/storage") ? false : "no storage layer yet" }, () => {
  const offenders = [...listFiles("src", (n) => n.endsWith(".js"))]
    .filter(exists)
    .filter((f) => !f.startsWith("src/storage/"))
    .filter((f) => /\bfirebase\s*\./.test(stripComments(read(f))));
  assert.deepEqual(offenders, []);
});

test("only src/storage/device.js uses localStorage", { skip: exists("src/storage/device.js") ? false : "no device module yet" }, () => {
  const offenders = [...listFiles("src", (n) => n.endsWith(".js"))]
    .filter(exists)
    .filter((f) => f !== "src/storage/device.js")
    .filter((f) => /\b(localStorage|sessionStorage)\b/.test(stripComments(read(f))));
  assert.deepEqual(offenders, []);
});

// The cloud sync's `ref` is read-only (src/storage/firestore.js): it changes only through setRef,
// which also resets the listeners. Assigning it throws in a module (a sign-out bug found in S8).
test("nothing outside src/storage assigns the sync's ref", { skip: exists("src/storage") ? false : "no storage layer yet" }, () => {
  const offenders = [...listFiles("src", (n) => n.endsWith(".js"))]
    .filter(exists)
    .filter((f) => !f.startsWith("src/storage/"))
    .filter((f) => /\bsync\.ref\s*=[^=]/.test(stripComments(read(f))));
  assert.deepEqual(offenders, []);
});
