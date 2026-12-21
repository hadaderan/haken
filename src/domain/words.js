// Hard words: cleaning a word taken from a story line. Pure.

import { MAX_WORDS } from "./limits.js";
import { asObj, clampInt, cleanStr, keepOrder, uniqueIds } from "./sanitize.js";

export function cleanWordToken(token) {
  return token.replace(/^[.,!?:;"'()[\]״׳־-]+|[.,!?:;"'()[\]״׳־-]+$/g, "").trim();
}

export function normalizeWords(raw) {
  if (!Array.isArray(raw)) return [];
  const list = raw
    .map(asObj)
    .filter((w) => w && String(w.word ?? "").trim())
    .slice(0, MAX_WORDS)
    .map((w) => ({
      id: w.id,
      word: cleanStr(w.word, 60),
      source: cleanStr(w.source, 200),
      count: clampInt(w.count, 1, 9999, 1),
      mastered: Boolean(w.mastered),
      date: typeof w.date === "string" ? w.date.slice(0, 10) : "",
      ...keepOrder(w),
    }));
  return uniqueIds(list, (i) => `hw_${i}`);
}
