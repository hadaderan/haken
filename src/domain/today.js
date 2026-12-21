// "My day": what one child achieved today across all their missions, and what is still open today.
// PURE: `today` (YYYY-MM-DD, local) and `localDateOf` (ISO timestamp → local YYYY-MM-DD) are passed in.

import { missionMetrics } from "./rewards.js";

/**
 * @returns {{
 *   missions: Array<{ missionId, type, title, icon, earnedToday, dailyLimit, status, nextItem, inProgress,
 *                     storiesToday, prizesToday, remainingInAlbum }>,
 *   stickersToday: number, goalsDone: number, goalsTotal: number, allDone: boolean
 * }}
 * status per mission:
 *   "complete"   the whole album is done
 *   "done"       today's sticker limit is reached
 *   "started"    stickers or work today, more stickers possible today
 *   "waiting"    nothing yet today
 */
export function dailySummary(child, { today, localDateOf = (iso) => String(iso || "").slice(0, 10) }) {
  const missions = (child?.missions || []).map((mission) => {
    const m = missionMetrics(mission, today);
    const open = mission.items.filter((it) => !it.read);
    // The card the child works on next: one already started, otherwise the first open one
    const nextItem = open.find((it) => (Number(it.completedUnits) || 0) > 0) || open[0] || null;
    const workedToday = mission.items.some(
      (it) => !it.read && (Number(it.completedUnits) || 0) > 0 && it.updatedAt && localDateOf(it.updatedAt) === today
    );
    const storiesToday = Object.values(mission.storyProgress || {}).filter((p) => p && p.lastReadDate === today).length;
    const prizesToday = (mission.redeemedHistory || []).filter((r) => r.date === today).length;

    let status = "waiting";
    if (m.remainingBooks === 0) status = "complete";
    else if (m.isDailyCapped) status = "done";
    else if (m.earnedToday > 0 || workedToday || storiesToday > 0) status = "started";

    return {
      missionId: mission.id,
      type: mission.type,
      title: mission.title,
      icon: mission.icon,
      earnedToday: m.earnedToday,
      dailyLimit: m.dailyLimit,
      remainingInAlbum: m.remainingBooks,
      status,
      nextItem: nextItem
        ? {
            id: nextItem.id,
            title: nextItem.title,
            done: Number(nextItem.completedUnits) || 0,
            required: Number(nextItem.requiredUnits) || 1,
          }
        : null,
      inProgress: workedToday,
      storiesToday,
      prizesToday,
    };
  });

  // A mission with a daily limit is one "goal" for today; an unlimited one counts once it has a sticker
  const goals = missions.filter((x) => x.status !== "complete");
  const goalsDone = goals.filter((x) => x.status === "done" || (x.dailyLimit === 0 && x.earnedToday > 0)).length;
  return {
    missions,
    stickersToday: missions.reduce((sum, x) => sum + x.earnedToday, 0),
    goalsDone,
    goalsTotal: goals.length,
    allDone: goals.length > 0 && goalsDone === goals.length,
  };
}
