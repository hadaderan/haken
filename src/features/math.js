// Grade 1 Math Practice tab (for math missions):
//   add10   — addition & subtraction within 10
//   skip2   — skip counting by 2s (2, 4, 6, 8...)
//   skip35  — skip counting by 3s, 5s, and 10s
//   missing — missing addend (? + 4 = 9)
//   groups  — equal groups / repeated addition within 20 & sequences up to 100
// Answering 5 questions correctly in a session advances the next sticker in the math mission.

import { shuffleArray } from "../domain/random.js";
import { launchConfetti } from "../ui/confetti.js";
import { showToast } from "../ui/toast.js";
import { awardFeedback } from "./celebrate.js";
import * as commands from "../state/commands.js";
import { html, setHtml } from "../ui/dom.js";

const SESSION_GOAL = 5;

const MODE_LABELS = {
  add10: "חיבור/חיסור עד 10",
  skip2: "קפיצות של 2",
  skip35: "קפיצות 3 / 5 / 10",
  missing: "מספר חסר",
  groups: "קבוצות שוות",
};

function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function makeChoices(answer, min = 0, max = 100) {
  const opts = new Set([answer]);
  const deltas = [-3, -2, -1, 1, 2, 3, 5, -5, 10];
  let guard = 0;
  while (opts.size < 3 && guard < 40) {
    guard += 1;
    const d = deltas[randInt(0, deltas.length - 1)];
    const cand = answer + d;
    if (cand >= min && cand <= max && cand !== answer) opts.add(cand);
  }
  while (opts.size < 3) opts.add(answer + opts.size);
  return shuffleArray([...opts]);
}

function buildQuestion(mode) {
  if (mode === "add10") {
    const isAdd = Math.random() < 0.65;
    if (isAdd) {
      const a = randInt(1, 7);
      const b = randInt(1, 10 - a);
      const ans = a + b;
      return { prompt: "כמה זה ביחד?", q: `${a} + ${b} = ?`, visual: `${"🍎".repeat(a)}  +  ${"🍏".repeat(b)}`, a: String(ans), opts: makeChoices(ans, 0, 10).map(String) };
    }
    const total = randInt(3, 10);
    const sub = randInt(1, total - 1);
    const ans = total - sub;
    return { prompt: "כמה נשאר?", q: `${total} - ${sub} = ?`, visual: "", a: String(ans), opts: makeChoices(ans, 0, 10).map(String) };
  }

  if (mode === "skip2") {
    const start = randInt(0, 5) * 2;
    const ans = start + 6;
    return {
      prompt: "קפיצות של 2! מה המספר הבא?",
      q: `${start}, ${start + 2}, ${start + 4}, ?`,
      visual: "🐸 +2  +2  +2",
      a: String(ans),
      opts: makeChoices(ans, 0, 24).map(String),
    };
  }

  if (mode === "skip35") {
    const step = [3, 5, 10][randInt(0, 2)];
    const start = step === 10 ? randInt(1, 6) * 10 : randInt(0, 4) * step;
    const ans = start + step * 3;
    return {
      prompt: `קפיצות של ${step}! מה המספר הבא?`,
      q: `${start}, ${start + step}, ${start + step * 2}, ?`,
      visual: `🦘 +${step}`,
      a: String(ans),
      opts: makeChoices(ans, 0, 100).map(String),
    };
  }

  if (mode === "missing") {
    const total = randInt(4, 15);
    const known = randInt(1, total - 1);
    const ans = total - known;
    return {
      prompt: "איזה מספר חסר?",
      q: `? + ${known} = ${total}`,
      visual: "",
      a: String(ans),
      opts: makeChoices(ans, 0, 20).map(String),
    };
  }

  // groups: repeated addition / equal groups within 20
  const groups = randInt(2, 4);
  const perGroup = [2, 3, 4, 5][randInt(0, 3)];
  const ans = groups * perGroup;
  return {
    prompt: `${groups} קבוצות שוות, בכל קבוצה ${perGroup}. כמה סה״כ?`,
    q: Array(groups).fill(perGroup).join(" + ") + " = ?",
    visual: Array(groups).fill("⭐".repeat(perGroup)).join("  |  "),
    a: String(ans),
    opts: makeChoices(ans, 2, 24).map(String),
  };
}

export function createMath(app) {
  const { getActiveChild, getActiveMission, here, run } = app;

  let activeMode = "add10";
  let sessionCorrect = 0;
  let current = buildQuestion(activeMode);
  let answered = false;

  function renderMathPractice() {
    const stage = document.getElementById("math-stage");
    if (!stage) return;
    const scoreEl = document.getElementById("math-session-score");
    if (scoreEl) scoreEl.textContent = `${sessionCorrect}/${SESSION_GOAL}`;

    setHtml(stage, html`
      <div class="game-prompt-label">${current.prompt}</div>
      <div class="game-stimulus" dir="ltr">${current.q}</div>
      ${current.visual ? html`<div class="story-preview-line" style="text-align:center;font-size:1.3rem;">${current.visual}</div>` : ""}
      <div class="game-options-grid">
        ${current.opts.map(
          (opt) => html`<button type="button" class="game-option-btn" data-math-opt="${opt}">${opt}</button>`
        )}
      </div>
      <div id="math-feedback-line" class="game-feedback-line"></div>
      <button type="button" id="math-next-btn" class="pill-btn primary-pill" hidden>לתרגיל הבא ←</button>
    `);

    stage.querySelectorAll("[data-math-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (answered) return;
        const chosen = btn.dataset.mathOpt;
        const fb = document.getElementById("math-feedback-line");
        if (chosen === current.a) {
          answered = true;
          btn.classList.add("is-correct");
          sessionCorrect += 1;
          if (scoreEl) scoreEl.textContent = `${sessionCorrect}/${SESSION_GOAL}`;
          fb.textContent = "מעולה! תשובה נכונה 🌟";
          launchConfetti();

          if (sessionCorrect >= SESSION_GOAL) {
            const child = getActiveChild();
            const mission = getActiveMission();
            const nextItem = mission.items.find((it) => !it.read);
            sessionCorrect = 0;
            if (nextItem) {
              const modeLabel = MODE_LABELS[activeMode] || activeMode;
              const result = run(commands.completeUnit, { ...here(), itemId: nextItem.id, title: `תרגול חשבון (${modeLabel})` });
              if (result.status === "earned") {
                const feedback = awardFeedback(result, { source: "card", childName: child.name });
                showToast(feedback.message);
              } else if (result.status === "progress") {
                showToast(`מעולה! התקדמת (${result.done}/${result.required}) בדרך למדבקה #${result.itemId}!`);
              } else if (result.status === "limit") {
                showToast(`כל הכבוד! סיימת סשן חשבון 🌟 כבר התקבלו כל המדבקות של היום — המדבקה מחכה למחר!`);
              }
            } else {
              showToast("כל הכבוד! סיימתם את כל האלבום, תמשיכו לתרגל בכיף!");
            }
          }
          document.getElementById("math-next-btn").hidden = false;
        } else {
          btn.classList.add("is-wrong");
          fb.textContent = "כמעט! נסו שוב 💪";
        }
      });
    });

    document.getElementById("math-next-btn").addEventListener("click", () => {
      answered = false;
      current = buildQuestion(activeMode);
      renderMathPractice();
    });
  }

  document.querySelectorAll(".math-mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeMode = btn.dataset.mathMode;
      answered = false;
      current = buildQuestion(activeMode);
      document.querySelectorAll(".math-mode-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderMathPractice();
    });
  });

  return { renderMathPractice };
}
