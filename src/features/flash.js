// Reading game "אות קופצת": a letter, syllable or word pops up and the child reads it aloud.

import { DEFAULT_STORIES, READING_GAMES } from "../content.js";
import { pick } from "../domain/random.js";
import { FLASH_SETTINGS_KEY, readKey, writeKey } from "../storage/device.js";
import { launchConfetti } from "../ui/confetti.js";
import { getCurrentTab } from "../ui/nav.js";
import { showToast } from "../ui/toast.js";
import { html, setHtml } from "../ui/dom.js";

export function createFlash(app) {
  const { getActiveMission } = app;

  // ---------- Reading game: "אות קופצת" (a letter / syllable / word pops up, the child reads it) ----------
  const FLASH_VOWELS = [
    { id: "kamatz", name: "קָמָץ", mark: "\u05B8" },
    { id: "patach", name: "פַּתָּח", mark: "\u05B7" },
    { id: "tsere", name: "צֵירֵי", mark: "\u05B5" },
    { id: "segol", name: "סֶגּוֹל", mark: "\u05B6" },
    { id: "hiriq", name: "חִירִיק", mark: "\u05B4" },
    { id: "holam", name: "חוֹלָם", mark: "\u05B9" },
    { id: "holamMale", name: "חוֹלָם מָלֵא", suffix: "\u05D5\u05B9" },
    { id: "kubutz", name: "קֻבּוּץ", mark: "\u05BB" },
    { id: "shuruk", name: "שׁוּרוּק", suffix: "\u05D5\u05BC" },
    { id: "shva", name: "שְׁוָא", mark: "\u05B0" },
  ];

  const FLASH_LETTERS = [
    "א", "בּ", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט", "י", "כּ", "כ", "ל", "מ", "נ", "ס", "ע", "פּ", "פ", "צ", "ק", "ר",
    "שׁ", "שׂ", "ת",
  ];

  const FLASH_GUTTURALS = ["א", "ה", "ח", "ע"];

  const FLASH_LENGTHS = [
    { id: "letter", label: "אוֹת אַחַת" },
    { id: "syllable", label: "שְׁתֵּי אוֹתִיּוֹת" },
    { id: "word", label: "מִלִּים מֵהַסִּפּוּרִים" },
  ];

  const FLASH_COLORS = ["#ff4fa3", "#7c5cff", "#ff8a00", "#00b37e", "#0a84ff", "#e11d74"];

  let flashSettings = (() => {
    try {
      const v = JSON.parse(readKey(FLASH_SETTINGS_KEY) || "null");
      if (v && Array.isArray(v.vowels) && v.vowels.length) return v;
    } catch {
      /* ignore */
    }
    return { vowels: ["kamatz", "patach"], length: "letter" };
  })();

  let flashCount = 0;

  let flashCurrent = "";

  const saveFlashSettings = () => writeKey(FLASH_SETTINGS_KEY, JSON.stringify(flashSettings));

  function flashLetterWithVowel(letter, vowel) {
    if (vowel.suffix) return letter + vowel.suffix;
    return letter + vowel.mark;
  }

  function flashVowelOptions(letter, prevWasShva, isLast) {
    return FLASH_VOWELS.filter((v) => flashSettings.vowels.includes(v.id)).filter((v) => {
      if (v.id === "shva" && (FLASH_GUTTURALS.includes(letter) || (prevWasShva && !isLast))) return false;
      if (letter === "ו" && ["holam", "holamMale", "shuruk", "kubutz"].includes(v.id)) return false;
      return true;
    });
  }

  function makeFlashSyllables(count) {
    let out = "";
    let prevShva = false;
    for (let i = 0; i < count; i++) {
      let letter = pick(FLASH_LETTERS);
      let options = flashVowelOptions(letter, prevShva, i === count - 1);
      for (let tries = 0; !options.length && tries < 30; tries++) {
        letter = pick(FLASH_LETTERS);
        options = flashVowelOptions(letter, prevShva, i === count - 1);
      }
      if (!options.length) options = flashVowelOptions("ב", false, true);
      const vowel = pick(options);
      out += flashLetterWithVowel(letter, vowel);
      prevShva = vowel.id === "shva";
    }
    return out;
  }

  // Real words from the story library whose vowels are all on the allowed list
  function flashWordBank() {
    const mission = getActiveMission();
    const texts = [];
    const stories = [...DEFAULT_STORIES, ...(mission.customStories || [])];
    stories.forEach((st) => (st.pages || []).forEach((page) => page.forEach((line) => texts.push(line))));
    Object.values(READING_GAMES).forEach((g) => g.items.forEach((it) => texts.push(it.q, ...it.opts)));
    (mission.difficultWords || []).forEach((w) => texts.push(typeof w === "string" ? w : w.word || ""));
    const allowedMarks = new Set(
      FLASH_VOWELS.filter((v) => flashSettings.vowels.includes(v.id) && v.mark).map((v) => v.mark)
    );
    if (flashSettings.vowels.includes("holamMale")) allowedMarks.add("\u05B9");
    const words = new Set();
    texts
      .join(" ")
      .split(/[\s,.!?:;"״׳'()\-–—]+/)
      .forEach((w) => {
        const word = w.replace(/[^\u05B0-\u05C2\u05D0-\u05EA]/g, "");
        const letters = word.replace(/[^\u05D0-\u05EA]/g, "");
        if (letters.length < 2 || letters.length > 6) return;
        if (!/[\u05B0-\u05BB]/.test(word)) return; // must carry nikud
        let ok = true;
        for (let i = 0; i < word.length && ok; i++) {
          const ch = word[i];
          const code = ch.charCodeAt(0);
          if (code >= 0x05b0 && code <= 0x05bb) {
            if (ch === "\u05B9" && word[i - 1] === "ו" && !flashSettings.vowels.includes("holamMale")) ok = false;
            else if (ch === "\u05B9" && word[i - 1] !== "ו" && !flashSettings.vowels.includes("holam")) ok = false;
            else if (ch !== "\u05B9" && !allowedMarks.has(ch)) ok = false;
          }
          if (ch === "ו" && word[i + 1] === "\u05BC" && !/[\u05B0-\u05BB]/.test(word[i + 2] || "")) {
            if (!flashSettings.vowels.includes("shuruk")) ok = false;
          }
        }
        if (ok) words.add(word);
      });
    return [...words];
  }

  function nextFlashItem() {
    let next = "";
    for (let tries = 0; tries < 8 && (!next || next === flashCurrent); tries++) {
      if (flashSettings.length === "word") {
        const bank = flashWordBank();
        next = bank.length ? pick(bank) : makeFlashSyllables(2);
      } else {
        next = makeFlashSyllables(flashSettings.length === "syllable" ? 2 : 1);
      }
    }
    flashCurrent = next;
    return next;
  }

  function showFlashCard(animate = true) {
    const card = document.getElementById("flash-card");
    if (!card) return;
    const text = nextFlashItem();
    card.textContent = text;
    card.style.setProperty("--flash-color", pick(FLASH_COLORS));
    card.style.setProperty("--flash-tilt", `${(Math.random() * 10 - 5).toFixed(1)}deg`);
    card.classList.toggle("is-long", text.replace(/[^\u05D0-\u05EA]/g, "").length > 3);
    if (animate) {
      card.classList.remove("pop");
      void card.offsetWidth;
      card.classList.add("pop");
    }
  }

  function flashAdvance() {
    flashCount += 1;
    document.getElementById("flash-count").textContent = flashCount;
    if (flashCount % 5 === 0) {
      app.gameSessionStars += 1;
      document.getElementById("game-session-stars").textContent = app.gameSessionStars;
      launchConfetti();
      showToast(`⭐ קראתם ${flashCount}! כוכב אימון נוסף`);
    }
    showFlashCard();
  }

  function renderFlashGame(stage) {
    const wordCount = flashSettings.length === "word" ? flashWordBank().length : null;
    setHtml(stage, html`
      <div class="flash-game">
        <details class="flash-settings" ${flashCount === 0 ? "open" : ""}>
          <summary>⚙️ איזה ניקוד מותר? <span class="flash-settings-hint">(לחצו כדי לבחור)</span></summary>
          <div class="flash-chip-group" role="group" aria-label="ניקוד מותר">
            ${FLASH_VOWELS.map(
              (v) => html`
                <button type="button" class="flash-chip ${flashSettings.vowels.includes(v.id) ? "active" : ""}" data-flash-vowel="${v.id}" aria-pressed="${String(flashSettings.vowels.includes(v.id))}">
                  <span class="flash-chip-sample">${flashLetterWithVowel("בּ", v)}</span>
                  <span class="flash-chip-name">${v.name}</span>
                </button>`
            )}
          </div>
          <div class="flash-chip-group flash-length-group" role="group" aria-label="מה קופץ">
            ${FLASH_LENGTHS.map(
              (l) =>
                html`<button type="button" class="flash-len-btn ${flashSettings.length === l.id ? "active" : ""}" data-flash-length="${l.id}">${l.label}</button>`
            )}
          </div>
          ${
            wordCount !== null
              ? html`<p class="flash-bank-note">${
                  wordCount
                    ? html`${wordCount} מילים מהסיפורים מתאימות לניקוד שנבחר`
                    : "אין עדיין מילים מהסיפורים עם הניקוד הזה — נציג הברות במקום"
                }</p>`
              : ""
          }
        </details>

        <button type="button" class="flash-stage" id="flash-stage" aria-label="הבא">
          <span class="flash-burst" aria-hidden="true"></span>
          <span id="flash-card" class="flash-card pop" aria-live="polite"></span>
        </button>

        <div class="flash-controls">
          <div class="flash-counter">📖 קראתי: <strong id="flash-count">${flashCount}</strong></div>
          <button type="button" id="flash-next-btn" class="pill-btn primary-pill flash-next-btn">קראתי! הבא ←</button>
        </div>
        <p class="flash-tip">הילד/ה קורא/ת בקול, ההורה לוחץ ״קראתי!״ (או על הכרטיס / מקש רווח) — ומיד קופצת הבאה.</p>
      </div>
    `);
    showFlashCard(false);

    stage.querySelectorAll("[data-flash-vowel]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.flashVowel;
        const on = flashSettings.vowels.includes(id);
        if (on && flashSettings.vowels.length === 1) {
          showToast("צריך להשאיר לפחות ניקוד אחד");
          return;
        }
        flashSettings.vowels = on ? flashSettings.vowels.filter((v) => v !== id) : [...flashSettings.vowels, id];
        saveFlashSettings();
        renderFlashGame(stage);
      });
    });
    stage.querySelectorAll("[data-flash-length]").forEach((btn) => {
      btn.addEventListener("click", () => {
        flashSettings.length = btn.dataset.flashLength;
        saveFlashSettings();
        renderFlashGame(stage);
      });
    });
    document.getElementById("flash-stage").addEventListener("click", flashAdvance);
    document.getElementById("flash-next-btn").addEventListener("click", flashAdvance);
  }

  document.addEventListener("keydown", (e) => {
    if (app.activeGameMode !== "flash" || getCurrentTab() !== "games") return;
    if (e.key !== " " && e.key !== "ArrowLeft" && e.key !== "Enter") return;
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    if (t && t.tagName === "BUTTON") return; // a focused button already reacts to space/enter by itself
    if (document.querySelector(".modal-backdrop:not([hidden])")) return;
    e.preventDefault();
    flashAdvance();
  });

  return { renderFlashGame };
}
