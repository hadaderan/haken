// Prizes: the prize tiers, redeeming tokens for a prize, and undoing a redemption.

import { launchConfetti } from "../ui/confetti.js";
import { formatDateHe } from "../ui/format.js";
import { closeModal, openModal } from "../ui/modal.js";
import { showToast } from "../ui/toast.js";
import * as commands from "../state/commands.js";
import { html, setHtml } from "../ui/dom.js";

export function createRewards(app) {
  const { getActiveMission, getMetrics, here, run } = app;

  function renderRewardsTab() {
    const mission = getActiveMission();
    const m = getMetrics();
    document.getElementById("banner-stickers-per-token").textContent = m.perToken;
    document.getElementById("rewards-balance-number").textContent = m.savedTokens;

    const tiersGrid = document.getElementById("prize-tiers-grid");
    setHtml(tiersGrid, html`${mission.prizeTiers
      .map((tier) => {
        const cost = Number(tier.cost) || 1;
        const canAfford = m.savedTokens >= cost;
        const missing = cost - m.savedTokens;
        return html`
          <div class="tier-card ${canAfford ? "affordable" : ""}">
            <div>
              <span class="tier-cost-pill">${cost} ${cost === 1 ? "זכות פרס" : "זכויות פרס"}</span>
              <h3 class="tier-title">${tier.title}</h3>
              <p class="tier-desc">${tier.description}</p>
            </div>
            <button
              type="button"
              class="pill-btn ${canAfford ? "primary-pill" : ""}"
              data-redeem-tier="${tier.id}"
              ${canAfford ? "" : "disabled"}
            >
              ${canAfford ? "מימוש הפרס עכשיו!" : html`חסרות עוד ${missing} זכויות`}
            </button>
          </div>
        `;
      })}`);

    tiersGrid.querySelectorAll("[data-redeem-tier]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tier = mission.prizeTiers.find((t) => t.id === btn.dataset.redeemTier);
        if (!tier) return;
        document.getElementById("redeem-prize-title").value = tier.title;
        document.getElementById("redeem-prize-cost").value = tier.cost;
        openModal("redeem-modal");
      });
    });

    const historyList = document.getElementById("redeemed-history-list");
    if (mission.redeemedHistory.length === 0) {
      setHtml(historyList, html`<div class="empty-state">עדיין לא מומשו פרסים. אפשר לשמור את הזכויות כדי לצבור פרס גדול יותר!</div>`);
    } else {
      setHtml(historyList, html`${mission.redeemedHistory
        .slice()
        .reverse()
        .map(
          (entry) => html`
            <div class="history-item">
              <div>
                <strong>${entry.title}</strong>
                <div class="history-item-meta">מומש ב־${formatDateHe(entry.date)} • עלות: ${Number(entry.cost) || 0} ${Number(entry.cost) === 1 ? "זכות" : "זכויות"}</div>
              </div>
              <button type="button" class="text-danger-btn" data-undo-redeem="${entry.id}">ביטול</button>
            </div>
          `
        )}`);

      historyList.querySelectorAll("[data-undo-redeem]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (run(commands.undoRedeem, { ...here(), id: btn.dataset.undoRedeem }).rejected) return;
          showToast("המימוש בוטל והזכויות חזרו לקופה");
        });
      });
    }
  }

  document.getElementById("add-custom-redeem-btn").addEventListener("click", () => {
    document.getElementById("redeem-prize-title").value = "";
    document.getElementById("redeem-prize-cost").value = 1;
    openModal("redeem-modal");
  });

  document.getElementById("redeem-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = document.getElementById("redeem-prize-title").value.trim();
    const cost = document.getElementById("redeem-prize-cost").value;
    const result = run(commands.redeemPrize, { ...here(), title, cost });
    if (result.rejected === "not-enough") {
      showToast(`אין מספיק זכויות בקופה (יש כרגע ${result.savedTokens})`);
      return;
    }
    if (result.rejected === "limit") {
      showToast("רשימת הפרסים שמומשו מלאה — מחקו מימושים ישנים");
      return;
    }
    if (result.rejected) return;
    closeModal("redeem-modal");
    launchConfetti();
    showToast(`איזה כיף! מומש הפרס: ${title}`);
  });

  return { renderRewardsTab };
}
