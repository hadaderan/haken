// Every element id the scripts look up must exist: in index.html, or in an HTML string the
// scripts build themselves. A missing id only fails when someone clicks, so it is checked here.
// This is the safety net for moving code out of app.js (docs/architecture.md, migration plan).
import { test } from "node:test";
import assert from "node:assert/strict";
import { read, siteScripts } from "../helpers/project.js";

const idsIn = (text) => new Set([...text.matchAll(/\bid\s*=\s*"([A-Za-z][\w-]*)"/g)].map((m) => m[1]));

test("every getElementById / #id lookup has a matching element", () => {
  const known = idsIn(read("index.html"));
  const files = siteScripts();
  files.forEach((f) => idsIn(read(f)).forEach((id) => known.add(id)));

  const missing = [];
  for (const file of files) {
    const code = read(file);
    const lookups = [
      ...[...code.matchAll(/getElementById\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]),
      ...[...code.matchAll(/querySelector(?:All)?\(\s*["'`]#([A-Za-z][\w-]*)/g)].map((m) => m[1]),
    ];
    lookups.filter((id) => !known.has(id)).forEach((id) => missing.push(`${file}: #${id}`));
  }
  assert.deepEqual([...new Set(missing)], [], "ids used in code but defined nowhere");
});

test("index.html has no duplicate ids", () => {
  const all = [...read("index.html").matchAll(/\bid\s*=\s*"([^"]+)"/g)].map((m) => m[1]);
  const dupes = all.filter((id, i) => all.indexOf(id) !== i);
  assert.deepEqual([...new Set(dupes)], [], "duplicate ids in index.html");
});
