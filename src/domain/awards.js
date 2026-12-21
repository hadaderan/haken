// The award rule: one unit of work on an album card (a story read, an English lesson, a step).
// Decided by the user on 2026-12-21 (docs/architecture.md §3.3):
//   - Every unit of work counts as progress, even after the daily limit is reached.
//   - The limit holds back only the unit that would COMPLETE a sticker ("the sticker waits for tomorrow").
//   - A parent override completes it today (card, story and English lesson alike).
//   - The limit is counted for the date the work was done: today for a story or an English lesson,
//     the chosen date for a card marked by hand.
// PURE: changes only the item it is given.

import { countStickersEarnedOnDate, missionMetrics } from "./rewards.js";

// The mission already has its stickers for `date` (the item being completed is not counted)
export function isDailyCapped(mission, date, exceptItemId) {
  const limit = Number(mission.dailyStickerLimit || 0);
  return limit > 0 && countStickersEarnedOnDate(mission, date, exceptItemId) >= limit;
}

/**
 * Adds one unit of work to `item` (a card of `mission`).
 * @returns {{ status: "earned"|"progress"|"limit"|"again"|"missing", itemId?, rarity?, done?, required?,
 *            newToken?, events: object[] }}
 *   earned   the sticker is complete (newToken: it also completed a prize token)
 *   progress a unit counted, more are needed (done / required)
 *   limit    this unit would complete the sticker, but the day's stickers are all earned: nothing changed
 *   again    the sticker was already earned: nothing changed
 */
export function awardUnit(mission, item, { date, override = false, now }) {
  if (!item) return { status: "missing", events: [] };
  if (item.read) return { status: "again", itemId: item.id, events: [] };
  const required = Number(item.requiredUnits) || 1;
  const done = Math.min(required, (Number(item.completedUnits) || 0) + 1);
  if (done >= required && !override && isDailyCapped(mission, date, item.id)) {
    return { status: "limit", itemId: item.id, rarity: item.rarity, done: done - 1, required, events: [{ type: "sticker-waiting" }] };
  }
  const tokensBefore = missionMetrics(mission, date).totalTokensEarned;
  item.completedUnits = done;
  item.updatedAt = new Date(now).toISOString();
  if (done < required) {
    return { status: "progress", itemId: item.id, rarity: item.rarity, done, required, events: [{ type: "progress", done, required }] };
  }
  item.read = true;
  item.readDate = date;
  const newToken = missionMetrics(mission, date).totalTokensEarned > tokensBefore;
  return {
    status: "earned",
    itemId: item.id,
    rarity: item.rarity,
    done,
    required,
    newToken,
    events: [{ type: "sticker-earned", rarity: item.rarity, newToken }],
  };
}
