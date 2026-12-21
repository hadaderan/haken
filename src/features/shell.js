// The app frame: drawing the whole screen after any change (renderAll), the child and mission
// switchers, and the sync dot in the header.

import { MAX_MISSIONS_PER_CHILD } from "../domain/limits.js";
import { MISSION_TYPES } from "../domain/mission-types.js";
import { missionMetrics } from "../domain/rewards.js";
import { switchTab } from "../ui/nav.js";
import { showToast } from "../ui/toast.js";
import * as commands from "../state/commands.js";
import { html, setHtml } from "../ui/dom.js";

export function createShell(app) {
  const { getActiveChild, getActiveMission, getTodayLocalIso, run, setLocalActiveChild, setLocalActiveMission } = app;

  function getMetrics() {
    return missionMetrics(getActiveMission(), getTodayLocalIso());
  }

  // Renderers
  function renderAll() {
    const child = getActiveChild();
    const mission = getActiveMission();
    const meta = MISSION_TYPES[mission.type] || MISSION_TYPES.custom;

    document.title = `${mission.title} של ${child.name} · הקן`;
    document.body.dataset.mission = mission.type || "custom";
    document.getElementById("hero-mission-badge").textContent = `${mission.icon || meta.icon} ${meta.label}`;
    document.getElementById("mission-title-display").textContent = mission.title;
    document.getElementById("child-name-display").textContent = child.name;
    document.getElementById("hero-subtitle").textContent = meta.subtitle;
    document.querySelectorAll(".child-name-inline").forEach((el) => {
      el.textContent = child.name;
    });

    // Show/hide reading-specific & math-specific tabs & panels
    const storiesTabBtn = document.getElementById("stories-tab-btn");
    const gamesTabBtn = document.getElementById("games-tab-btn");
    const mathTabBtn = document.getElementById("math-tab-btn");
    const hardWordsPanel = document.getElementById("hard-words-panel");
    const isMath = mission.type === "math";
    storiesTabBtn.hidden = !meta.hasStories;
    gamesTabBtn.hidden = !meta.hasStories;
    if (mathTabBtn) mathTabBtn.hidden = !isMath;
    hardWordsPanel.hidden = !meta.hasStories;
    if (
      (!meta.hasStories && (storiesTabBtn.classList.contains("active") || gamesTabBtn.classList.contains("active"))) ||
      (!isMath && mathTabBtn && mathTabBtn.classList.contains("active"))
    ) {
      switchTab("stickers");
    }

    document.getElementById("album-section-heading").textContent = `${mission.items.length} ${
      mission.type === "reading" ? "הספרונים והמדבקות" : "שלבים ומדבקות"
    }`;
    document.getElementById("album-section-desc").textContent =
      mission.items.length >= 12
        ? `הקושי עולה בהדרגה: שלבים ראשונים קלים, אמצע מתקדם, והשלבים האחרונים דורשים 2 ${meta.unitPlural} למדבקה!`
        : "לחצו על כל כרטיס כדי לסמן שהושלם, לבחור מדבקה מצוירת ולהוסיף משוב קצר.";

    document.querySelectorAll(".art-style-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.artStyle === mission.albumArtStyle);
    });

    renderChildSwitcher();
    renderMissionSwitcher();
    app.renderToday();
    app.renderStats();
    app.renderDailyPacingBanner();
    app.renderBooksGrid();
    app.renderStoriesTab();
    app.renderRewardsTab();
    app.renderHardWordsPanel();
    app.renderFeedbackFeed();
    app.renderFamilyMembers();
    renderSyncStatus();
  }

  function renderChildSwitcher() {
    const activeChild = getActiveChild();
    const bar = document.getElementById("child-switcher-bar");
    setHtml(bar, html`${app.family.children
      .map(
        (child) => html`
          <button type="button" class="child-pill ${child.id === activeChild.id ? "active" : ""}" data-select-child="${child.id}">
            <span>${child.avatar || "🧒"}</span>
            <span>${child.name}</span>
          </button>
        `
      )}`);

    bar.querySelectorAll("[data-select-child]").forEach((btn) => {
      btn.addEventListener("click", () => setLocalActiveChild(btn.dataset.selectChild));
    });
  }

  function renderMissionSwitcher() {
    const child = getActiveChild();
    const activeMission = getActiveMission();
    const bar = document.getElementById("mission-switcher-bar");
    const pills = child.missions.map(
      (m) => html`
          <button type="button" class="mission-pill ${m.id === activeMission.id ? "active" : ""}" data-select-mission="${m.id}">
            <span>${m.icon || "⭐"}</span>
            <span>${m.title}</span>
          </button>
        `
    );
    // One tap to start English lessons, for a child who doesn't have them yet
    const addEnglish = child.missions.some((m) => m.type === "english")
      ? ""
      : html`<button type="button" class="mission-pill mission-pill-new" data-add-english>
            <span>🔤</span><span>שיעורי אנגלית</span><span class="new-badge">חדש!</span>
          </button>`;
    setHtml(bar, html`${pills}${addEnglish}`);

    bar.querySelectorAll("[data-select-mission]").forEach((btn) => {
      btn.addEventListener("click", () => setLocalActiveMission(child.id, btn.dataset.selectMission));
    });
    bar.querySelector("[data-add-english]")?.addEventListener("click", () => {
      if (child.missions.length >= MAX_MISSIONS_PER_CHILD) {
        showToast(`אפשר עד ${MAX_MISSIONS_PER_CHILD} מבצעים לכל ילד/ה`);
        return;
      }
      const result = run(commands.addMission, { childId: child.id, type: "english", title: "שיעורי אנגלית", itemCount: 16, dailyStickerLimit: 1 });
      if (result.rejected) return;
      setLocalActiveMission(child.id, result.missionId);
      showToast("נפתחו שיעורי אנגלית! לוחצים על שיעור 1 כדי להתחיל");
    });
  }

  function renderSyncStatus() {
    const dot = document.getElementById("sync-dot");
    const text = document.getElementById("sync-status-text");
    dot.className = "status-dot";

    if (app.firebaseMode === "connected") {
      dot.classList.add("connected");
      text.textContent = "מסונכרן ומאובטח";
    } else if (app.firebaseMode === "syncing") {
      dot.classList.add("syncing");
      text.textContent = "מסנכרן...";
    } else if (app.firebaseMode === "error") {
      dot.classList.add("error");
      text.textContent = "שגיאת סנכרון";
    } else if (app.firebaseMode === "upgrade") {
      dot.classList.add("syncing");
      text.textContent = "נדרש שדרוג חד-פעמי";
    } else if (app.firebaseMode === "newer") {
      dot.classList.add("error");
      text.textContent = "יש גרסה חדשה — רעננו";
    } else {
      text.textContent = "מצב מקומי";
    }
    const upgradeBtn = document.getElementById("upgrade-data-btn");
    if (upgradeBtn) upgradeBtn.hidden = !(app.sync.ref && app.sync.mode === "v2");
  }

  return { getMetrics, renderAll, renderSyncStatus };
}
