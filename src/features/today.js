// "My day" on the home screen: for the chosen child, every mission at a glance — what was achieved
// today and what is still waiting. Tapping a mission opens it.

import { localIsoDate } from "../domain/dates.js";
import { MISSION_TYPES } from "../domain/mission-types.js";
import { dailySummary } from "../domain/today.js";
import { delegate, html, setHtml } from "../ui/dom.js";

const plural = (n, one, many) => (n === 1 ? one : `${n} ${many}`);

export function createToday(app) {
  const { getActiveChild, getActiveMission, getTodayLocalIso, setLocalActiveMission } = app;
  const panel = document.getElementById("today-panel");

  delegate(panel, "click", "[data-today-mission]", (_e, el) => {
    const child = getActiveChild();
    setLocalActiveMission(child.id, el.dataset.todayMission);
    document.getElementById("mission-switcher-bar")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  function slots(x) {
    if (x.dailyLimit === 0) {
      const shown = Math.min(x.earnedToday, 5);
      return html`${Array.from({ length: shown }, () => html`<span class="today-slot is-on">⭐</span>`)}${
        x.earnedToday > 5 ? html`<span class="today-slot-more">+${x.earnedToday - 5}</span>` : ""
      }${x.earnedToday === 0 ? html`<span class="today-slot"></span>` : ""}`;
    }
    return html`${Array.from({ length: x.dailyLimit }, (_, i) =>
      i < x.earnedToday ? html`<span class="today-slot is-on">⭐</span>` : html`<span class="today-slot"></span>`
    )}`;
  }

  function statusLine(x) {
    const next = x.nextItem;
    if (x.status === "complete") return html`<strong>🏆 כל האלבום הושלם!</strong>`;
    if (x.status === "done") {
      return html`<strong>✅ היעד של היום הושלם!</strong>${
        x.remainingInAlbum ? html`<span>מחר מחכה ${next ? next.title : "השלב הבא"}</span>` : ""
      }`;
    }
    if (x.status === "started") {
      if (next && next.required > 1 && next.done > 0) {
        return html`<strong>💪 באמצע ${next.title}</strong><span>עוד ${plural(next.required - next.done, "פעם אחת", "פעמים")} ומקבלים מדבקה</span>`;
      }
      if (x.dailyLimit > 0) {
        const left = x.dailyLimit - x.earnedToday;
        return html`<strong>🔥 ${plural(x.earnedToday, "מדבקה אחת", "מדבקות")} היום!</strong><span>אפשר להשיג עוד ${plural(left, "מדבקה אחת", "מדבקות")} היום</span>`;
      }
      return html`<strong>🔥 ${plural(x.earnedToday, "מדבקה אחת", "מדבקות")} היום!</strong><span>אפשר להמשיך ולאסוף עוד</span>`;
    }
    return html`<strong>⏳ מחכה היום: ${next ? next.title : "השלב הבא"}</strong><span>${
      x.dailyLimit > 0
        ? `אפשר להשיג היום ${plural(x.dailyLimit, "מדבקה אחת", "מדבקות")}`
        : "אפשר לאסוף היום כמה מדבקות שרוצים"
    }</span>`;
  }

  function extras(x) {
    const bits = [];
    if (x.storiesToday) bits.push(`📖 ${plural(x.storiesToday, "סיפור אחד", "סיפורים")} היום`);
    if (x.prizesToday) bits.push(`🎁 ${plural(x.prizesToday, "פרס אחד", "פרסים")} מומשו היום`);
    return bits.length ? html`<div class="today-extras">${bits.map((b) => html`<span>${b}</span>`)}</div>` : "";
  }

  function headline(s) {
    if (s.goalsTotal === 0) return "כל האלבומים הושלמו! זה הזמן לפתוח מבצע חדש";
    if (s.allDone) return "🎉 כל היעדים של היום הושלמו! כל הכבוד!";
    if (s.stickersToday > 0) {
      return `כבר ${plural(s.stickersToday, "מדבקה אחת", "מדבקות")} היום · עוד ${plural(s.goalsTotal - s.goalsDone, "יעד אחד", "יעדים")} מחכים`;
    }
    return s.goalsTotal === 1 ? "יעד אחד מחכה היום — יאללה מתחילים!" : `${s.goalsTotal} יעדים מחכים היום — בוחרים אחד ומתחילים!`;
  }

  function renderToday() {
    const child = getActiveChild();
    const today = getTodayLocalIso();
    const summary = dailySummary(child, { today, localDateOf: (iso) => localIsoDate(new Date(iso)) });
    const active = getActiveMission();
    const dateLabel = new Date().toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" });
    const pct = summary.goalsTotal ? Math.round((summary.goalsDone / summary.goalsTotal) * 100) : 100;

    setHtml(
      panel,
      html`
        <div class="today-head">
          <div>
            <h2 class="today-title">☀️ היום של ${child.name}</h2>
            <p class="today-date">${dateLabel}</p>
          </div>
          <div class="today-score" aria-label="יעדים שהושלמו היום">
            <span class="today-score-num">${summary.goalsDone}/${summary.goalsTotal}</span>
            <span class="today-score-label">יעדים היום</span>
          </div>
        </div>
        <p class="today-headline">${headline(summary)}</p>
        <div class="progress-track today-track"><div class="progress-fill" style="width: ${pct}%"></div></div>
        <div class="today-grid">
          ${summary.missions.map((x) => {
            const meta = MISSION_TYPES[x.type] || MISSION_TYPES.custom;
            return html`
              <button type="button" class="today-card is-${x.status} ${x.missionId === active.id ? "is-active" : ""}"
                data-today-mission="${x.missionId}" data-mission-type="${x.type}">
                <span class="today-card-top">
                  <span class="today-card-icon" aria-hidden="true">${x.icon || meta.icon}</span>
                  <span class="today-card-title">${x.title}</span>
                  <span class="today-slots" dir="ltr">${slots(x)}</span>
                </span>
                <span class="today-card-status">${statusLine(x)}</span>
                ${extras(x)}
              </button>
            `;
          })}
        </div>
      `
    );
  }

  return { renderToday };
}
