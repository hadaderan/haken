// The story library tab and the reader: reading a story page by page, marking hard words in it,
// and finishing it (one unit of the next sticker, src/domain/awards.js). Parents can add their own stories.

import { MAX_CUSTOM_STORIES } from "../domain/limits.js";
import { getDifficultyLabel } from "../domain/progression.js";
import { getMissionStories } from "../domain/stories.js";
import { cleanWordToken } from "../domain/words.js";
import { launchConfetti } from "../ui/confetti.js";
import { closeModal, openModal } from "../ui/modal.js";
import { showToast } from "../ui/toast.js";
import { awardFeedback } from "./celebrate.js";
import * as commands from "../state/commands.js";
import { html, setHtml } from "../ui/dom.js";

export function createStories(app) {
  const { domainCtx, getActiveChild, getActiveMission, here, run } = app;

  // Story Library & Reader (with automatic sticker progression + daily cap respect)
  let activeReaderStoryId = null;

  // The story was read, but its sticker waits for tomorrow (daily limit): { itemId, storyTitle } until
  // a parent gives it today or the reader closes
  let readerAwardWaiting = null;

  let activeReaderPage = 0;

  let activeReaderLine = 0;

  let readerFocusMode = false;

  let readerMarkHardMode = false;

  let readerFontRem = 2.05;

  let activeStoryTrack = "all";

  document.querySelectorAll(".story-track-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeStoryTrack = btn.dataset.storyTrack || "all";
      document.querySelectorAll(".story-track-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderStoriesTab();
    });
  });

  function isWordMarkedHard(cleanWord) {
    const mission = getActiveMission();
    return (mission.difficultWords || []).some((w) => w.word === cleanWord && !w.mastered);
  }

  function toggleDifficultWord(cleanWord, storyTitle) {
    if (!cleanWord) return;
    const result = run(commands.toggleStoryWord, { ...here(), word: cleanWord, storyTitle });
    if (result.rejected === "limit") {
      showToast("רשימת המילים מלאה — מחקו מילים שכבר נלמדו");
      return;
    }
    if (result.rejected) return;
    renderReaderPage();
    if (result.outcome === "removed") showToast(`הוסרה מילה מהרשימה: ${cleanWord}`);
    else if (result.outcome === "restored") showToast(`המילה "${cleanWord}" חזרה לתרגול`);
    else showToast(`סומנה מילה לתרגול: ${cleanWord}`);
  }

  function renderStoriesTab() {
    const mission = getActiveMission();
    const grid = document.getElementById("stories-grid");
    if (!grid) return;
    const stories = getMissionStories(mission, domainCtx());
    if (stories.length === 0) {
      setHtml(grid, html`<div class="empty-state" style="grid-column: 1 / -1;">עדיין אין סיפורים בספרייה.</div>`);
      return;
    }

    const filtered = stories.filter((s) => {
      const isHiriq = Boolean(s.level && s.level.includes("חיריק"));
      if (activeStoryTrack === "hiriq") return isHiriq;
      if (activeStoryTrack === "kps") return !isHiriq;
      return true;
    });
    if (filtered.length === 0) {
      setHtml(grid, html`<div class="empty-state" style="grid-column: 1 / -1;">אין עדיין סיפורים במסלול הזה.</div>`);
      return;
    }

    const sortedStories = filtered.slice().sort((a, b) => (a.difficulty || 1) - (b.difficulty || 1));

    setHtml(grid, html`${sortedStories
      .map((story) => {
        const previewLine = story.pages?.[0]?.[0] || "";
        const count = Number(story.readCount) || 0;
        const diff = Number(story.difficulty) || 1;
        const hardInStory = (mission.difficultWords || []).filter(
          (w) => !w.mastered && w.source === story.title
        ).length;
        return html`
          <article class="story-card ${count > 0 ? "story-completed" : ""}">
            <div>
              <div class="story-card-head">
                <div class="story-emoji-badge">${story.emoji || "📖"}</div>
                <div>
                  <h3 class="story-card-title">${story.title}</h3>
                  <div class="story-card-meta">
                    <span class="difficulty-pill lvl-${diff}">${story.level || getDifficultyLabel(diff)}</span>
                    <span>• ${Number(story.pages?.length) || 0} עמודים</span>
                    ${hardInStory > 0 ? html`<span>• ${hardInStory} מילים לתרגול</span>` : ""}
                  </div>
                </div>
              </div>
              ${previewLine ? html`<p class="story-preview-line">${previewLine}</p>` : ""}
            </div>
            <div class="story-card-actions">
              <span class="story-read-count">${count > 0 ? html`נקרא ${count === 1 ? "פעם אחת" : html`${count} פעמים`} ✓` : "חדש לקריאה"}</span>
              <button type="button" class="pill-btn primary-pill" data-open-story="${story.id}">לקרוא עכשיו</button>
            </div>
          </article>
        `;
      })}`);

    grid.querySelectorAll("[data-open-story]").forEach((btn) => {
      btn.addEventListener("click", () => openStoryReader(btn.dataset.openStory));
    });
  }

  function openStoryReader(storyId) {
    const mission = getActiveMission();
    const story = getMissionStories(mission, domainCtx()).find((s) => s.id === storyId);
    if (!story) return;
    activeReaderStoryId = storyId;
    activeReaderPage = 0;
    activeReaderLine = 0;
    readerAwardWaiting = null;
    document.getElementById("reader-limit-note").hidden = true;
    renderReaderPage();
    openModal("reader-modal");
  }

  function renderReaderPage() {
    const mission = getActiveMission();
    const story = getMissionStories(mission, domainCtx()).find((s) => s.id === activeReaderStoryId);
    if (!story) return;
    const totalPages = story.pages.length;
    const lines = story.pages[activeReaderPage] || [];

    document.getElementById("reader-story-title").textContent = `${story.emoji || "📖"} ${story.title}`;
    document.getElementById("reader-badge").textContent = story.level || "קמץ • פתח • שווא";
    document.getElementById("reader-page-indicator").textContent = `עמוד ${activeReaderPage + 1} מתוך ${totalPages}`;
    document.getElementById("reader-tap-hint").textContent = readerMarkHardMode
      ? "מצב סימון פעיל: לחצו על כל מילה שהייתה קשה כדי לשמור אותה לתרגול"
      : "לחצו על שורה כדי להדגיש אותה";

    const container = document.getElementById("reader-lines-container");
    container.style.setProperty("--reader-font-size", `${readerFontRem}rem`);
    container.classList.toggle("focus-mode", readerFocusMode);
    container.classList.toggle("marking-mode", readerMarkHardMode);

    setHtml(container, html`${lines
      .map((line, idx) => {
        const tokens = line.split(/\s+/).filter(Boolean);
        // words separated by one space, as html (a .join(" ") would turn the markup back into text)
        const wordsHtml = tokens.map((tok, i) => {
          const cleaned = cleanWordToken(tok);
          const hard = cleaned && isWordMarkedHard(cleaned);
          return html`${i ? " " : ""}<span class="reader-word ${hard ? "is-hard" : ""}" data-word="${cleaned}">${tok}</span>`;
        });
        return html`<div class="reader-line ${idx === activeReaderLine ? "is-active" : ""}" data-line-idx="${idx}">${wordsHtml}</div>`;
      })}`);

    container.querySelectorAll(".reader-line").forEach((el) => {
      el.addEventListener("click", (e) => {
        const wordEl = e.target.closest(".reader-word");
        if (readerMarkHardMode && wordEl && wordEl.dataset.word) {
          e.stopPropagation();
          toggleDifficultWord(wordEl.dataset.word, story.title);
          return;
        }
        activeReaderLine = Number(el.dataset.lineIdx);
        container.querySelectorAll(".reader-line").forEach((row, idx) => {
          row.classList.toggle("is-active", idx === activeReaderLine);
        });
      });
    });

    setHtml(document.getElementById("reader-page-dots"), html`${story.pages
      .map((_, idx) => html`<span class="reader-dot ${idx === activeReaderPage ? "active" : ""}"></span>`)}`);

    const prevBtn = document.getElementById("reader-prev-btn");
    const nextBtn = document.getElementById("reader-next-btn");
    const finishBtn = document.getElementById("reader-finish-btn");

    prevBtn.disabled = activeReaderPage === 0;
    prevBtn.style.opacity = activeReaderPage === 0 ? "0.45" : "1";
    const isLast = activeReaderPage >= totalPages - 1;
    nextBtn.hidden = isLast;
    finishBtn.hidden = !isLast || Boolean(readerAwardWaiting);
  }

  document.getElementById("reader-mark-hard-toggle").addEventListener("click", (e) => {
    readerMarkHardMode = !readerMarkHardMode;
    e.currentTarget.classList.toggle("active", readerMarkHardMode);
    renderReaderPage();
  });

  document.getElementById("reader-prev-btn").addEventListener("click", () => {
    if (activeReaderPage > 0) {
      activeReaderPage -= 1;
      activeReaderLine = 0;
      renderReaderPage();
    }
  });

  document.getElementById("reader-next-btn").addEventListener("click", () => {
    const story = getMissionStories(getActiveMission(), domainCtx()).find((s) => s.id === activeReaderStoryId);
    if (story && activeReaderPage < story.pages.length - 1) {
      activeReaderPage += 1;
      activeReaderLine = 0;
      renderReaderPage();
    }
  });

  document.getElementById("reader-finish-btn").addEventListener("click", () => {
    const child = getActiveChild();
    const mission = getActiveMission();
    const story = getMissionStories(mission, domainCtx()).find((s) => s.id === activeReaderStoryId);
    if (!story) return;

    const result = run(commands.recordStoryRead, { childId: child.id, missionId: mission.id, storyId: story.id });
    if (result.rejected) return;
    const feedback = awardFeedback(result, { source: "story", childName: child.name, storyTitle: story.title });
    if (result.status === "limit") {
      // The reading counted; the sticker waits for tomorrow unless a parent gives it now
      readerAwardWaiting = { itemId: result.itemId, storyTitle: story.title };
      document.getElementById("reader-finish-btn").hidden = true;
      document.getElementById("reader-limit-note").hidden = false;
    } else {
      closeModal("reader-modal");
    }
    if (feedback.confetti) launchConfetti();
    showToast(feedback.message);
  });

  document.getElementById("reader-override-btn").addEventListener("click", () => {
    if (!readerAwardWaiting) return;
    const { itemId, storyTitle } = readerAwardWaiting;
    const child = getActiveChild();
    const result = run(commands.completeUnit, { ...here(), itemId, override: true, title: storyTitle });
    if (result.rejected === "read-only") return;
    readerAwardWaiting = null;
    closeModal("reader-modal");
    const feedback = awardFeedback(result, { source: "story", childName: child.name, storyTitle });
    if (feedback.confetti) launchConfetti();
    showToast(feedback.message);
  });

  document.getElementById("reader-focus-toggle").addEventListener("click", (e) => {
    readerFocusMode = !readerFocusMode;
    e.currentTarget.classList.toggle("active", readerFocusMode);
    renderReaderPage();
  });

  document.getElementById("reader-font-inc").addEventListener("click", () => {
    readerFontRem = Math.min(3.1, +(readerFontRem + 0.2).toFixed(2));
    renderReaderPage();
  });

  document.getElementById("reader-font-dec").addEventListener("click", () => {
    readerFontRem = Math.max(1.2, +(readerFontRem - 0.2).toFixed(2));
    renderReaderPage();
  });

  document.getElementById("add-story-btn").addEventListener("click", () => {
    document.getElementById("story-editor-form").reset();
    document.getElementById("new-story-emoji").value = "📖";
    openModal("story-editor-modal");
  });

  document.getElementById("story-editor-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const mission = getActiveMission();
    const title = document.getElementById("new-story-title").value.trim();
    const emoji = document.getElementById("new-story-emoji").value.trim() || "📖";
    const difficulty = Number(document.getElementById("new-story-difficulty").value) || 1;
    const levelMap = {
      1: "רמה 1 • קמץ-פתח פשוט",
      2: "רמה 2 • מילים ארוכות יותר",
      3: "רמה 3 • אתגר אלופים",
    };
    const page1 = document
      .getElementById("new-story-page1")
      .value.split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const page2 = document
      .getElementById("new-story-page2")
      .value.split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!title || page1.length === 0) return;
    const result = run(commands.addStory, {
      ...here(),
      title,
      emoji,
      difficulty,
      level: levelMap[difficulty] || levelMap[1],
      pages: page2.length > 0 ? [page1, page2] : [page1],
    });
    if (result.rejected === "limit") {
      showToast(`אפשר להוסיף עד ${MAX_CUSTOM_STORIES} סיפורים למבצע`);
      return;
    }
    if (result.rejected) return;
    closeModal("story-editor-modal");
    showToast(`הסיפור "${title}" נוסף לספרייה!`);
  });

  return { renderStoriesTab };
}
