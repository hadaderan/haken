// Security invariants that every refactor step must keep (docs/architecture.md, "Security invariants").
// These are static checks of the files in the repo; they need no browser and no Firebase.
import { test } from "node:test";
import assert from "node:assert/strict";
import { read, exists, siteScripts } from "../helpers/project.js";

function cspDirectives() {
  // The app's site (the old address only forwards to it)
  const sites = [JSON.parse(read("firebase.json")).hosting].flat();
  const hosting = sites.find((h) => h.target === "app") || sites[0];
  const csp = hosting.headers
    .flatMap((h) => h.headers)
    .find((h) => h.key === "Content-Security-Policy");
  assert.ok(csp, "firebase.json must send a Content-Security-Policy header");
  return Object.fromEntries(
    csp.value
      .split(";")
      .map((d) => d.trim().split(/\s+/))
      .filter((parts) => parts[0])
      .map(([name, ...values]) => [name, values])
  );
}

test("CSP: scripts only from known origins, never inline or eval", () => {
  const d = cspDirectives();
  const scriptSrc = d["script-src"] || d["default-src"];
  assert.ok(scriptSrc, "CSP needs script-src");
  for (const bad of ["'unsafe-inline'", "'unsafe-eval'", "'unsafe-hashes'", "*", "data:", "blob:", "http:", "https:"]) {
    assert.ok(!scriptSrc.includes(bad), `script-src must not allow ${bad}`);
  }
  assert.deepEqual(d["object-src"], ["'none'"], "object-src must be 'none'");
  assert.deepEqual(d["frame-ancestors"], ["'none'"], "frame-ancestors must be 'none'");
  assert.deepEqual(d["base-uri"], ["'self'"], "base-uri must be 'self'");
});

test("index.html: no inline scripts, no inline event handlers, no javascript: URLs", () => {
  const html = read("index.html");
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length > 0, "expected script tags");
  for (const [, attrs, body] of scripts) {
    const src = /\bsrc\s*=\s*"([^"]+)"/i.exec(attrs);
    assert.ok(src, `inline <script> found (CSP has no 'unsafe-inline'): ${attrs.trim() || body.trim().slice(0, 60)}`);
    assert.equal(body.trim(), "", `<script src="${src[1]}"> must have an empty body`);
    assert.ok(!/^(https?:)?\/\//i.test(src[1]), `script ${src[1]} must be served by this site`);
  }
  const tags = html.match(/<[a-z][^>]*>/gi) || [];
  const handlers = tags.filter((t) => /\son[a-z]+\s*=/i.test(t));
  assert.deepEqual(handlers, [], "inline on*= handlers are blocked by the CSP; bind events in JS");
  assert.ok(!/javascript:/i.test(html), "javascript: URLs are blocked by the CSP");
});

test("site JS: no eval-like calls, no inline handlers built into HTML strings", () => {
  for (const file of siteScripts()) {
    const code = read(file);
    assert.ok(!/\beval\s*\(/.test(code), `${file}: eval() is not allowed`);
    assert.ok(!/\bnew\s+Function\s*\(/.test(code), `${file}: new Function() is not allowed`);
    assert.ok(!/\bset(Timeout|Interval)\s*\(\s*["'`]/.test(code), `${file}: string timers are eval`);
    assert.ok(!/document\.write\s*\(/.test(code), `${file}: document.write is not allowed`);
    assert.ok(!/<[a-z][^>]*\son[a-z]+\s*=\s*["'\\$]/i.test(code), `${file}: inline on*= handler in an HTML string`);
  }
});

test("firestore.rules: everything outside the family documents is denied by default", () => {
  const rules = read("firestore.rules");
  assert.match(
    rules,
    /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read\s*,\s*write\s*:\s*if\s+false\s*;\s*\}/,
    "keep the default-deny block: match /{document=**} { allow read, write: if false; }"
  );
});

test("service worker: never stores invite codes, never touches Firebase or other sites", { skip: !exists("sw.js") }, () => {
  const sw = read("sw.js");
  assert.match(sw, /new Request\(\s*url\.origin\s*\+\s*url\.pathname\s*\)/, "cache entries must be keyed without the query string (?join=…)");
  assert.match(sw, /url\.pathname\.startsWith\(\s*["']\/__\/["']\s*\)/, "Firebase /__/ URLs must be skipped");
  assert.match(sw, /url\.origin\s*!==\s*self\.location\.origin/, "other origins must be skipped");
});

test("the old address forwards everything to the app's address and serves nothing of its own", () => {
  const sites = [JSON.parse(read("firebase.json")).hosting].flat();
  const old = sites.find((h) => h.target === "old-address");
  if (!old) return;
  assert.deepEqual(old.redirects, [
    { source: "/", destination: "https://haken-family.web.app/", type: 301 },
    { source: "/:path*", destination: "https://haken-family.web.app/:path*", type: 301 },
  ]);
  assert.equal(old.public, "hosting-redirect");
});
