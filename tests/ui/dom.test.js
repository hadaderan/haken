// html`` escapes every interpolated value unless it is html`` itself or raw() (security invariant 2)
import { test } from "node:test";
import assert from "node:assert/strict";
import { html, raw, isHtml } from "../../src/ui/dom.js";

test("values are escaped; the template's own markup is kept", () => {
  const name = `<img src=x onerror=alert(1)> & "quotes" 'too'`;
  const out = String(html`<b title="${name}">${name}</b>`);
  assert.equal(out.includes("<img"), false);
  assert.equal(out, `<b title="&lt;img src=x onerror=alert(1)&gt; &amp; &quot;quotes&quot; &#39;too&#39;">&lt;img src=x onerror=alert(1)&gt; &amp; &quot;quotes&quot; &#39;too&#39;</b>`);
});

test("nested html and lists are not escaped twice; raw is kept as is", () => {
  const items = ["a<b", "c"];
  assert.equal(String(html`<ul>${items.map((i) => html`<li>${i}</li>`)}</ul>`), "<ul><li>a&lt;b</li><li>c</li></ul>");
  assert.equal(String(html`<div>${raw("<svg></svg>")}</div>`), "<div><svg></svg></div>");
  assert.ok(isHtml(html`x`));
});

test("numbers are text; null, undefined and false are empty", () => {
  assert.equal(String(html`${0}|${3.5}|${null}|${undefined}|${false}|${true}`), "0|3.5||||true");
});
