// Tokens, prizes and the daily sticker limit. Pure: the date is passed in.

import { MAX_REDEMPTIONS } from "./limits.js";
import { asObj, clampInt, cleanStr, keepOrder, uniqueIds } from "./sanitize.js";

export function normalizeRedeemed(raw) {
  if (!Array.isArray(raw)) return [];
  const list = raw.map(asObj).filter(Boolean).slice(0, MAX_REDEMPTIONS).map((e) => ({
    id: e.id,
    title: cleanStr(e.title, 200),
    cost: clampInt(e.cost, 0, 9999, 0),
    date: typeof e.date === "string" ? e.date.slice(0, 10) : "",
    ...keepOrder(e),
  }));
  return uniqueIds(list, (i) => `r_${i}`);
}

// Metrics & Daily Cap helpers
export function countStickersEarnedOnDate(mission, isoDate, excludeItemId = null) {
  return mission.items.filter(
    (b) => b.read && b.readDate === isoDate && (excludeItemId === null || b.id !== excludeItemId)
  ).length;
}

// Tokens and the daily limit of one mission on a given day
export function missionMetrics(mission, today) {
  const totalBooks = mission.items.length;
  const readCount = mission.items.filter((b) => b.read).length;
  const perToken = mission.stickersPerToken;
  const totalTokensEarned = Math.floor(readCount / perToken);
  const totalTokensSpent = mission.redeemedHistory.reduce((sum, item) => sum + (Number(item.cost) || 0), 0);
  const savedTokens = Math.max(0, totalTokensEarned - totalTokensSpent);
  const progressInCurrentToken = readCount % perToken;
  const dailyLimit = Number(mission.dailyStickerLimit || 0);
  const earnedToday = countStickersEarnedOnDate(mission, today);
  return {
    totalBooks,
    readCount,
    remainingBooks: totalBooks - readCount,
    perToken,
    totalTokensEarned,
    totalTokensSpent,
    savedTokens,
    progressInCurrentToken,
    neededForNextToken: perToken - progressInCurrentToken,
    dailyLimit,
    earnedToday,
    isDailyCapped: dailyLimit > 0 && earnedToday >= dailyLimit,
  };
}
