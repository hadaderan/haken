// Security invariant 2 (docs/architecture.md §7): strings become markup in one place only.
// Every screen is drawn with setHtml(el, html`…`) from src/ui/dom.js: html`` escapes each value,
// raw() is kept for our own SVG (stickers, QR codes), and setHtml refuses anything else.
import { test } from "node:test";
import assert from "node:assert/strict";
import { read, listFiles } from "../helpers/project.js";
import { html, raw, setHtml } from "../../src/ui/dom.js";

const stripComments = (code) => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");

test("only src/ui/dom.js writes markup (no innerHTML, outerHTML, insertAdjacentHTML or document.write elsewhere)", () => {
  const sinks = /\.(innerHTML|outerHTML)\s*[+]?=|\binsertAdjacentHTML\s*\(|\bdocument\.write(ln)?\s*\(/;
  const offenders = listFiles("src", (n) => n.endsWith(".js"))
    .filter((f) => f !== "src/ui/dom.js")
    .filter((f) => sinks.test(stripComments(read(f))));
  assert.deepEqual(offenders, []);
});

test("raw() is used only for our own SVG (sticker renderer, QR code)", () => {
  const uses = listFiles("src", (n) => n.endsWith(".js"))
    .filter((f) => f !== "src/ui/dom.js")
    .flatMap((f) => [...stripComments(read(f)).matchAll(/\braw\(([^)]*)/g)].map((m) => `${f}: raw(${m[1].trim().split("(")[0]}`));
  const allowed = /raw\((renderHandDrawnStickerSvg|window\.QRMini\.toSvg)$/;
  assert.deepEqual(uses.filter((u) => !allowed.test(u)), []);
});

test("setHtml refuses plain strings and lists, and writes html`` markup", () => {
  const el = { innerHTML: "" };
  assert.throws(() => setHtml(el, "<b>x</b>"), TypeError);
  assert.throws(() => setHtml(el, [html`<i>a</i>`]), TypeError);
  setHtml(el, html`<b>${"<script>"}</b>${raw("<svg></svg>")}`);
  assert.equal(el.innerHTML, "<b>&lt;script&gt;</b><svg></svg>");
});
