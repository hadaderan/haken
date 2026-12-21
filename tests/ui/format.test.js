import { test } from "node:test";
import assert from "node:assert/strict";
import { escapeHtml, formatDateHe } from "../../src/ui/format.js";
import { cleanWordToken } from "../../src/domain/words.js";

test("escapeHtml escapes the five HTML-significant characters", () => {
  assert.equal(escapeHtml(`<img src=x onerror="a('b')">&`), "&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;");
  assert.equal(escapeHtml(5), "5");
  assert.equal(escapeHtml(null), "null");
  assert.equal(escapeHtml("שָׁלוֹם"), "שָׁלוֹם");
});

test("formatDateHe shows YYYY-MM-DD as DD/MM/YYYY and leaves other text alone", () => {
  assert.equal(formatDateHe("2026-12-21"), "21/12/2026");
  assert.equal(formatDateHe(""), "");
  assert.equal(formatDateHe("21.12.2026"), "21.12.2026");
});

test("cleanWordToken strips Latin and Hebrew punctuation at both ends only", () => {
  assert.equal(cleanWordToken('"שָׁלוֹם!"'), "שָׁלוֹם");
  assert.equal(cleanWordToken("(בַּיִת),"), "בַּיִת");
  assert.equal(cleanWordToken("צה״ל"), "צה״ל");
  assert.equal(cleanWordToken("׳גדול׳"), "גדול");
  assert.equal(cleanWordToken("--"), "");
});
