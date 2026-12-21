// Hard words: the practice list of a mission (marked in the reader, or typed by a parent).

import { cleanWordToken } from "../domain/words.js";
import { launchConfetti } from "../ui/confetti.js";
import { showToast } from "../ui/toast.js";
import * as commands from "../state/commands.js";
import { html, setHtml } from "../ui/dom.js";

export function createWords(app) {
  const { getActiveMission, here, run } = app;

  function renderHardWordsPanel() {
    const mission = getActiveMission();
    const list = document.getElementById("hard-words-list");
    if (!list) return;
    const words = mission.difficultWords || [];
    const activeCount = words.filter((w) => !w.mastered).length;
    const masteredCount = words.filter((w) => w.mastered).length;
    document.getElementById("hw-active-count").textContent = activeCount;
    document.getElementById("hw-mastered-count").textContent = masteredCount;

    if (words.length === 0) {
      setHtml(list, html`<div class="empty-state" style="width:100%;">עדיין לא סומנו מילים קשות. פתחו סיפור בטאב "ספריית סיפורים", לחצו על "✎ סימון מילים קשות" וסמנו כל מילה שדורשת תרגול.</div>`);
      return;
    }

    const sorted = words.slice().sort((a, b) => Number(a.mastered) - Number(b.mastered) || (b.count || 1) - (a.count || 1));
    setHtml(list, html`${sorted
      .map(
        (item) => html`
          <div class="hw-card ${item.mastered ? "is-mastered" : ""}">
            <div>
              <div class="hw-word-text">${item.word}</div>
              <div class="hw-meta">${item.source || "קריאה בבית"}${item.count > 1 ? html` • סומנה ${item.count} פעמים` : ""}</div>
            </div>
            <div class="hw-actions">
              <button type="button" class="hw-action-btn" data-toggle-hw="${item.id}">
                ${item.mastered ? "לתרגול שוב" : "נלמדה! ✓"}
              </button>
              <button type="button" class="hw-del-btn" data-del-hw="${item.id}" aria-label="מחיקה">✕</button>
            </div>
          </div>
        `
      )}`);

    list.querySelectorAll("[data-toggle-hw]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const result = run(commands.toggleHardWord, { ...here(), id: btn.dataset.toggleHw });
        if (result.rejected) return;
        if (result.mastered) {
          launchConfetti();
          showToast(`אלוף/ה! המילה "${result.word}" סומנה כנלמדה`);
        }
      });
    });

    list.querySelectorAll("[data-del-hw]").forEach((btn) => {
      btn.addEventListener("click", () => {
        run(commands.removeHardWord, { ...here(), id: btn.dataset.delHw });
      });
    });
  }

  // Manual hard word
  document.getElementById("manual-hard-word-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const wordInput = document.getElementById("manual-hw-input");
    const sourceInput = document.getElementById("manual-hw-source");
    const word = cleanWordToken(wordInput.value);
    if (!word) return;
    const source = sourceInput.value.trim() || "ספרון מודפס";
    const result = run(commands.addHardWord, { ...here(), word, source });
    if (result.rejected === "limit") {
      showToast("רשימת המילים מלאה — מחקו מילים שכבר נלמדו");
      return;
    }
    if (result.rejected) return;
    wordInput.value = "";
    sourceInput.value = "";
    showToast(`המילה "${word}" נוספה לרשימת התרגול`);
  });

  return { renderHardWordsPanel };
}
