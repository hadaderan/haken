import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { STICKER_CATALOG, STICKER_SHAPES } from "../../src/stickers/catalog.js";
import { renderHandDrawnStickerSvg, resolveMedium } from "../../src/stickers/render.js";

const MEDIUMS = ["watercolor", "pencil"];
const RARITIES = ["normal", "silver", "gold"];

function everySticker(limit = STICKER_CATALOG.length) {
  let all = "";
  for (let i = 0; i < limit; i++)
    for (const m of MEDIUMS) for (const r of RARITIES) for (const locked of [false, true]) all += renderHandDrawnStickerSvg(i, m, r, locked);
  return all;
}

// Characterization: the exact markup of the original 16 stickers, recorded when the renderer moved out
// of app.js (docs/architecture.md, step S2). Adding new stickers at the end must never alter them.
test("sticker markup is unchanged (characterization)", () => {
  const original = everySticker(16);
  assert.equal(STICKER_CATALOG.length, 116);
  assert.equal(original.length, 365132);
  assert.equal(createHash("sha256").update(original).digest("hex"), "4f51443daff3ee017d5a1cbf7afc65d12ecba871928e7494a171bc8ab6b7ae66");
});

test("every sticker is one self-contained SVG with nothing executable in it", () => {
  for (let i = 0; i < STICKER_CATALOG.length; i++) {
    for (const m of MEDIUMS) {
      const svg = renderHandDrawnStickerSvg(i, m, "gold").trim();
      assert.match(svg, /^<svg\b[\s\S]*<\/svg>$/);
      assert.doesNotMatch(svg, /undefined|NaN|<script|\son[a-z]+\s*=|javascript:/i);
    }
  }
});

test("indexes wrap around the catalog; every catalog shape exists", () => {
  assert.equal(renderHandDrawnStickerSvg(STICKER_CATALOG.length + 3, "pencil"), renderHandDrawnStickerSvg(3, "pencil"));
  for (const s of STICKER_CATALOG) {
    assert.ok(STICKER_SHAPES[s.shape], `unknown shape ${s.shape}`);
    assert.ok(MEDIUMS.includes(s.defaultMedium), `bad default medium ${s.defaultMedium}`);
  }
});

test("resolveMedium: the album's art style wins, 'mixed' uses the card's own medium", () => {
  const item = { stickerIndex: 1, stickerMedium: "pencil" };
  assert.equal(resolveMedium(item, { albumArtStyle: "watercolor" }), "watercolor");
  assert.equal(resolveMedium(item, { albumArtStyle: "pencil" }), "pencil");
  assert.equal(resolveMedium(item, { albumArtStyle: "mixed" }), "pencil");
  assert.equal(resolveMedium({ stickerIndex: 1 }, { albumArtStyle: "mixed" }), STICKER_CATALOG[1].defaultMedium);
});
