// Children and missions: adding a child or a mission, the settings window (names, prize tiers, the
// daily limit), and deleting a mission or a child.

import { MAX_CHILDREN, MAX_MISSIONS_PER_CHILD } from "../domain/limits.js";
import { MISSION_TYPES } from "../domain/mission-types.js";
import { confirmAction } from "../ui/dialogs.js";
import { closeModal, openModal } from "../ui/modal.js";
import { showToast } from "../ui/toast.js";
import * as commands from "../state/commands.js";
import { html, setHtml } from "../ui/dom.js";

export function createSettings(app) {
  const { getActiveChild, getActiveMission, run, setLocalActiveChild, setLocalActiveMission } = app;

  function openSettingsModal() {
    const child = getActiveChild();
    const mission = getActiveMission();
    document.getElementById("setting-child-name").value = child.name;
    document.getElementById("setting-child-avatar").value = child.avatar || "🧒";
    document.getElementById("setting-mission-title").value = mission.title;
    document.getElementById("setting-stickers-per-token").value = mission.stickersPerToken;
    document.getElementById("setting-daily-limit").value = String(mission.dailyStickerLimit ?? 1);
    document.getElementById("delete-child-btn").hidden = app.family.children.length <= 1;

    const container = document.getElementById("settings-tiers-list");
    setHtml(container, html`${mission.prizeTiers
      .map(
        (tier, idx) => html`
          <div class="tier-edit-row" data-tier-idx="${idx}">
            <input type="number" class="tier-cost-input" min="1" max="20" value="${Number(tier.cost) || 1}" title="כמות זכויות" required />
            <input type="text" class="tier-title-input" value="${tier.title}" placeholder="שם הפרס" required />
            <input type="text" class="tier-desc-input" value="${tier.description}" placeholder="תיאור קצר" />
          </div>
        `
      )}`);
    openModal("settings-modal");
  }

  // Add Child
  document.getElementById("add-child-btn").addEventListener("click", () => {
    document.getElementById("add-child-form").reset();
    document.getElementById("new-child-avatar").value = "🧒";
    openModal("add-child-modal");
  });

  document.getElementById("add-child-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("new-child-name").value.trim();
    if (!name) return;
    if (app.family.children.length >= MAX_CHILDREN) {
      showToast(`אפשר עד ${MAX_CHILDREN} ילדים במשפחה`);
      return;
    }
    const avatar = document.getElementById("new-child-avatar").value.trim() || "🧒";
    const firstType = document.getElementById("new-child-mission-type").value;
    const result = run(commands.addChild, { name, avatar, firstType });
    if (result.rejected) return;
    setLocalActiveChild(result.childId);
    closeModal("add-child-modal");
    showToast(`נפתח פרופיל חדש ל${name}!`);
  });

  // Add Extensible Mission
  document.getElementById("add-mission-btn").addEventListener("click", () => {
    document.getElementById("add-mission-form").reset();
    document.getElementById("new-mission-count").value = 16;
    document.getElementById("new-mission-per-token").value = 4;
    document.getElementById("new-mission-daily-limit").value = "1";
    openModal("add-mission-modal");
  });

  document.getElementById("new-mission-type").addEventListener("change", (e) => {
    const meta = MISSION_TYPES[e.target.value];
    const titleEl = document.getElementById("new-mission-title");
    if (meta && !titleEl.value.trim()) {
      titleEl.placeholder = `למשל: ${meta.label}`;
    }
  });

  document.getElementById("add-mission-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const child = getActiveChild();
    if (child.missions.length >= MAX_MISSIONS_PER_CHILD) {
      showToast(`אפשר עד ${MAX_MISSIONS_PER_CHILD} מבצעים לכל ילד/ה`);
      return;
    }
    const type = document.getElementById("new-mission-type").value;
    const title = document.getElementById("new-mission-title").value.trim();
    const itemCount = Number(document.getElementById("new-mission-count").value) || 16;
    const perToken = Number(document.getElementById("new-mission-per-token").value) || 4;
    const dailyStickerLimit = Number(document.getElementById("new-mission-daily-limit").value);
    const result = run(commands.addMission, { childId: child.id, type, title, itemCount, stickersPerToken: perToken, dailyStickerLimit });
    if (result.rejected) return;
    setLocalActiveMission(child.id, result.missionId);
    closeModal("add-mission-modal");
    showToast(`נפתח מבצע חדש: ${result.title}`);
  });

  document.getElementById("edit-name-btn").addEventListener("click", openSettingsModal);

  document.getElementById("settings-btn").addEventListener("click", openSettingsModal);

  document.getElementById("settings-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const child = getActiveChild();
    const mission = getActiveMission();
    const tiers = [];
    document.querySelectorAll(".tier-edit-row").forEach((row) => {
      tiers[Number(row.dataset.tierIdx)] = {
        cost: row.querySelector(".tier-cost-input").value,
        title: row.querySelector(".tier-title-input").value.trim(),
        description: row.querySelector(".tier-desc-input").value.trim(),
      };
    });
    const result = run(commands.saveSettings, {
      childId: child.id,
      missionId: mission.id,
      childName: document.getElementById("setting-child-name").value.trim(),
      childAvatar: document.getElementById("setting-child-avatar").value.trim(),
      title: document.getElementById("setting-mission-title").value.trim(),
      stickersPerToken: document.getElementById("setting-stickers-per-token").value,
      dailyStickerLimit: document.getElementById("setting-daily-limit").value,
      tiers,
    });
    if (result.rejected) return;
    closeModal("settings-modal");
    showToast("ההגדרות עודכנו");
  });

  document.getElementById("delete-mission-btn").addEventListener("click", () => {
    const child = getActiveChild();
    const mission = getActiveMission();
    const stickers = mission.items.filter((it) => it.read).length;
    const lost = stickers > 0 ? `\n${stickers} מדבקות, הפרסים וההתקדמות של המבצע יימחקו.` : "";
    if (!confirmAction(`למחוק את המבצע "${mission.title}" של ${child.name}?${lost}\nאי אפשר לבטל את זה.`)) return;
    const result = run(commands.deleteMission, { childId: child.id, missionId: mission.id });
    if (result.rejected) return;
    setLocalActiveMission(child.id, result.nextMissionId);
    closeModal("settings-modal");
    showToast("המבצע נמחק");
  });

  document.getElementById("delete-child-btn").addEventListener("click", () => {
    const child = getActiveChild();
    if (app.family.children.length <= 1) return;
    if (!confirmAction(`למחוק את הפרופיל של ${child.name} ואת כל המבצעים?`)) return;
    const result = run(commands.deleteChild, { childId: child.id });
    if (result.rejected) return;
    setLocalActiveChild(result.nextChildId);
    closeModal("settings-modal");
    showToast("הפרופיל נמחק");
  });
}
