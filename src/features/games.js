// Reading games tab: opposites, masculine/feminine, word-to-picture, and "אות קופצת" (flash.js).
// Owns the game mode and the session stars.

import { READING_GAMES } from "../content.js";
import { shuffleArray } from "../domain/random.js";
import { launchConfetti } from "../ui/confetti.js";
import { createFlash } from "./flash.js";
import { html, setHtml } from "../ui/dom.js";

export function createGames(app) {
  const { getActiveMission } = app;

  // Reading Mini-Games Engine (Opposites, Gender, Word-to-Picture)
  let activeGameMode = "opposites";

  let gameIndexByMode = { opposites: 0, gender: 0, wordpic: 0, hiriq: 0 };

  let gameSessionStars = 0;

  let gameAnswered = false;

  function renderReadingGame() {
    const stage = document.getElementById("game-stage");
    if (!stage) return;
    if (activeGameMode === "flash") {
      renderFlashGame(stage);
      return;
    }
    const game = READING_GAMES[activeGameMode];
    if (!game || !Array.isArray(game.items) || game.items.length === 0) {
      setHtml(stage, html`<div class="empty-state">אין עדיין תוכן למשחק הזה.</div>`);
      return;
    }
    const idx = gameIndexByMode[activeGameMode] % game.items.length;
    const item = game.items[idx];
    const shuffled = shuffleArray(item.opts);
    gameAnswered = false;

    setHtml(stage, html`
      <div class="game-prompt-label">${game.prompt} (${idx + 1}/${game.items.length})</div>
      <div class="game-stimulus">${item.q}</div>
      <div class="game-options-grid">
        ${shuffled
          .map(
            (opt) =>
              html`<button type="button" class="game-option-btn" data-game-opt="${opt}">${opt}</button>`
          )}
      </div>
      <div id="game-feedback-line" class="game-feedback-line"></div>
      <button type="button" id="game-next-btn" class="pill-btn primary-pill" hidden>לשאלה הבאה ←</button>
    `);

    stage.querySelectorAll("[data-game-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (gameAnswered) return;
        const chosen = btn.dataset.gameOpt;
        const fb = document.getElementById("game-feedback-line");
        if (chosen === item.a) {
          gameAnswered = true;
          btn.classList.add("is-correct");
          gameSessionStars += 1;
          document.getElementById("game-session-stars").textContent = gameSessionStars;
          fb.textContent = "כל הכבוד! תשובה נכונה 🌟";
          document.getElementById("game-next-btn").hidden = false;
          launchConfetti();
        } else {
          btn.classList.add("is-wrong");
          fb.textContent = "כמעט! נסו תשובה אחרת 💪";
        }
      });
    });

    document.getElementById("game-next-btn").addEventListener("click", () => {
      gameIndexByMode[activeGameMode] = (gameIndexByMode[activeGameMode] + 1) % game.items.length;
      renderReadingGame();
    });
  }

  document.querySelectorAll("[data-game-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeGameMode = btn.dataset.gameMode;
      document.querySelectorAll("[data-game-mode]").forEach((b) => b.classList.toggle("active", b === btn));
      renderReadingGame();
    });
  });

  const { renderFlashGame } = createFlash({
    getActiveMission,
    get activeGameMode() {
      return activeGameMode;
    },
    get gameSessionStars() {
      return gameSessionStars;
    },
    set gameSessionStars(v) {
      gameSessionStars = v;
    },
  });

  return { renderReadingGame };
}
