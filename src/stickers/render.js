// Draws a sticker as an SVG string from the catalog. Pure: same input, same markup.

import { STICKER_CATALOG, STICKER_SHAPES } from "./catalog.js";

// Hand-drawn SVG Sticker Builder (with Silver & Gold rare frame overlays)
export function resolveMedium(item, mission) {
  if (mission.albumArtStyle === "watercolor") return "watercolor";
  if (mission.albumArtStyle === "pencil") return "pencil";
  return item.stickerMedium || STICKER_CATALOG[(item.stickerIndex || 0) % STICKER_CATALOG.length].defaultMedium;
}

// Paints one sticker from its vector art in a real-media style.
//  watercolor: wet, slightly offset color washes with pooled rims + splatters, a loose ink line on top,
//              on textured cold-press paper.
//  pencil:     diagonal waxy shading that only catches the paper tooth + a sketchy double contour.
// Everything (die-cut border, drop shadow, foil) is drawn inside the SVG itself: no CSS filters,
// no full-square texture overlays — those broke rendering in some browsers.
export function renderHandDrawnStickerSvg(stickerIndex, medium, rarity = "normal", locked = false) {
  const item = STICKER_CATALOG[stickerIndex % STICKER_CATALOG.length];
  const shape = STICKER_SHAPES[item.shape] || STICKER_SHAPES.circle;

  if (locked) {
    return `
        <svg viewBox="0 0 120 120" class="hd-sticker hd-locked" aria-hidden="true">
          <g class="hd-sil">${shape.geo()}${item.art}</g>
        </svg>
      `;
  }

  const isPencil = medium === "pencil";
  const edge = rarity === "gold" ? "url(#foil-gold)" : rarity === "silver" ? "url(#foil-silver)" : "#ffffff";
  const sparkle =
    rarity === "gold"
      ? `<text x="92" y="24" font-size="18" class="hd-spark">✨</text>`
      : rarity === "silver"
      ? `<text x="94" y="24" font-size="15" class="hd-spark">✦</text>`
      : "";
  const dieCut = `
      <g transform="translate(2.6 3.6)">${shape.geo(`class="hd-shadow"`)}</g>
      ${shape.geo(`fill="${edge}" stroke="${edge}" stroke-width="${rarity === "normal" ? 7 : 8.5}" stroke-linejoin="round"`)}
    `;

  if (isPencil) {
    return `
        <svg viewBox="0 0 120 120" class="hd-sticker hd-pencil" aria-hidden="true">
          ${dieCut}
          <g filter="url(#paper-pc)">${shape.geo(`fill="#fffdf7"`)}</g>
          <g transform="rotate(-32 60 60)" filter="url(#pc-fill)">
            <g transform="rotate(32 60 60)">
              ${shape.wash(item.wash1, item.wash2)}
              <g transform="translate(0.8 -0.6)">${item.art}</g>
            </g>
          </g>
          <g class="hd-line" filter="url(#pc-line)">${item.art}</g>
          <g class="hd-line hd-line-ghost" transform="translate(-1.4 1.1) rotate(-1.2 60 60)" filter="url(#pc-line)">${item.art}</g>
          ${sparkle}
        </svg>
      `;
  }

  const dots = shape.splat
    .map(([x, y], i) => {
      const r = 1.3 + ((stickerIndex * 7 + i * 3) % 5) * 0.4;
      return `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="${i % 2 ? item.wash1 : item.wash2}" opacity="0.7"/>`;
    })
    .join("");
  return `
      <svg viewBox="0 0 120 120" class="hd-sticker hd-watercolor" aria-hidden="true">
        ${dieCut}
        <g filter="url(#paper-wc)">${shape.geo(`fill="#fffaf0"`)}</g>
        <g filter="url(#wc-paint)">
          ${shape.wash(item.wash1, item.wash2)}
          ${dots}
          <g transform="translate(-2.2 1.8)">${item.art}</g>
        </g>
        <g class="hd-line" filter="url(#wc-line)">${item.art}</g>
        ${sparkle}
      </svg>
    `;
}
