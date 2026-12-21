// The sticker album: the stats, the daily pacing banner, the cards grid with its filters and art style,
// and the card editor (sticker, effort units, feedback, the daily limit with a parent override).

import { MISSION_TYPES, QUICK_TAGS } from "../domain/mission-types.js";
import { getDifficultyLabel } from "../domain/progression.js";
import { countStickersEarnedOnDate } from "../domain/rewards.js";
import { STICKER_CATALOG } from "../stickers/catalog.js";
import { renderHandDrawnStickerSvg, resolveMedium } from "../stickers/render.js";
import { launchConfetti } from "../ui/confetti.js";
import { formatDateHe } from "../ui/format.js";
import { closeModal, openModal } from "../ui/modal.js";
import { showToast } from "../ui/toast.js";
import { awardFeedback } from "./celebrate.js";
import * as commands from "../state/commands.js";
import { html, raw, setHtml } from "../ui/dom.js";

export function createAlbum(app) {
  const { getActiveChild, getActiveMission, getMetrics, getTodayLocalIso, here, run } = app;

  let currentBookFilter = "all";

  let selectedAuthor = "אבא";

  let selectedTags = new Set();

  let modalStickerIndex = 0;

  let modalStickerMedium = "watercolor";

  let modalCompletedUnits = 0;
  let modalRequiredUnits = 1;

  function renderStats() {
    const m = getMetrics();
    const mission = getActiveMission();
    const meta = MISSION_TYPES[mission.type] || MISSION_TYPES.custom;
    document.getElementById("stat-read-count").textContent = m.readCount;
    document.getElementById("stat-total-books").textContent = m.totalBooks;
    document.getElementById("overall-progress-fill").style.width = `${Math.round((m.readCount / m.totalBooks) * 100)}%`;

    document.getElementById("stat-remaining-hint").textContent =
      m.remainingBooks === 0
        ? `כל ${m.totalBooks} המדבקות באלבום!`
        : `נשארו עוד ${m.remainingBooks} ${meta.unitPlural} להשלמת האלבום`;

    document.getElementById("stat-next-token-count").textContent = `${m.progressInCurrentToken} / ${m.perToken}`;
    document.getElementById("next-token-fill").style.width = `${Math.round((m.progressInCurrentToken / m.perToken) * 100)}%`;
    document.getElementById("stat-next-token-hint").textContent =
      m.remainingBooks === 0
        ? "האלבום הושלם! כל זכויות הפרס נאספו"
        : `עוד ${m.neededForNextToken} מדבקות לזכות פרס חדשה`;

    document.getElementById("stat-saved-tokens").textContent = m.savedTokens;
    document.getElementById("stat-total-tokens").textContent = m.totalTokensEarned;
    document.getElementById("stat-spent-tokens").textContent = m.totalTokensSpent;

    const coinsRow = document.getElementById("token-coins-row");
    if (m.savedTokens === 0) {
      setHtml(coinsRow, html`<span class="coin-empty">עוד אין זכויות שמורות בקופה</span>`);
    } else {
      setHtml(coinsRow, html`${Array.from({ length: Math.min(m.savedTokens, 12) })
        .map(() => html`<span class="coin-badge" title="זכות פרס">★</span>`)}`);
    }
  }

  function renderDailyPacingBanner() {
    const m = getMetrics();
    const mission = getActiveMission();
    const banner = document.getElementById("daily-pacing-banner");
    const iconEl = document.getElementById("daily-pacing-icon");
    const titleEl = document.getElementById("daily-pacing-title");
    const subEl = document.getElementById("daily-pacing-sub");
    const rareEl = document.getElementById("rare-milestone-pill");

    const silvers = mission.items.filter((i) => i.rarity === "silver").map((i) => i.id);
    const golds = mission.items.filter((i) => i.rarity === "gold").map((i) => i.id);
    rareEl.textContent = `${silvers.length ? `🥈 כסף: ${silvers.join(", ")} • ` : ""}🥇 זהב: ${golds.join(", ")}`;

    if (m.dailyLimit === 0) {
      banner.classList.remove("is-capped");
      iconEl.textContent = "🚀";
      titleEl.textContent = `היום נאספו ${m.earnedToday} מדבקות (ללא מגבלה יומית)`;
      subEl.textContent = "אפשר להגדיר מגבלה יומית תחת 'הגדרות ופרסים' לעידוד תרגול יומיומי.";
    } else if (m.isDailyCapped) {
      banner.classList.add("is-capped");
      iconEl.textContent = "🏆";
      titleEl.textContent = `היעד היומי הושלם! (${m.earnedToday} / ${m.dailyLimit} מדבקות היום)`;
      subEl.textContent = "כל הכבוד! שמרו כוח למחר למדבקה הבאה — בינתיים אפשר לשחק בטאב 'משחקי קריאה'.";
    } else {
      banner.classList.remove("is-capped");
      iconEl.textContent = "🌟";
      titleEl.textContent = `היעד היומי: ${m.earnedToday} / ${m.dailyLimit} מדבקות היום`;
      subEl.textContent = "תרגול קטן כל יום שומר על ההתלהבות ובונה הרגל חזק!";
    }
  }

  function renderBooksGrid() {
    const mission = getActiveMission();
    const meta = MISSION_TYPES[mission.type] || MISSION_TYPES.custom;
    const grid = document.getElementById("sticker-album-grid");
    const filtered = mission.items.filter((b) => {
      if (currentBookFilter === "read") return b.read;
      if (currentBookFilter === "unread") return !b.read;
      return true;
    });

    if (filtered.length === 0) {
      setHtml(grid, html`<div class="empty-state" style="grid-column: 1 / -1;">אין פריטים בסינון הזה כרגע.</div>`);
      return;
    }

    setHtml(grid, html`${filtered
      .map((book) => {
        const stIdx = typeof book.stickerIndex === "number" ? book.stickerIndex : book.id - 1;
        const sticker = STICKER_CATALOG[stIdx % STICKER_CATALOG.length];
        const medium = resolveMedium(book, mission);
        const mediumLabel = medium === "pencil" ? "צבעי עיפרון" : "צבעי מים";
        const styleVars = html`--sticker-ring:${sticker.ring};--sticker-tint:${sticker.tint};`;
        const hasFeedback = book.feedbackText.trim() || (book.feedbackTags && book.feedbackTags.length > 0);
        const feedbackSnippet = book.feedbackText.trim() || (book.feedbackTags || []).join(" • ");
        const rarity = book.rarity || "normal";
        const reqUnits = Number(book.requiredUnits) || 1;
        const doneUnits = Number(book.completedUnits) || 0;
        const inProgress = !book.read && reqUnits > 1 && doneUnits > 0;

        const statusClass = book.read ? "read" : inProgress ? "in-progress" : "unread";
        const statusLabel = book.read
          ? mission.type === "reading"
            ? "נקרא!"
            : "הושלם!"
          : inProgress
          ? html`${doneUnits}/${reqUnits} בדרך`
          : "מחכה";

        const rarityRibbon =
          rarity === "gold"
            ? html`<span class="rarity-ribbon gold">🥇 מדבקת זהב נדירה</span>`
            : rarity === "silver"
            ? html`<span class="rarity-ribbon silver">🥈 מדבקת כסף</span>`
            : "";

        return html`
          <article class="book-card ${book.read ? "is-read" : ""} rarity-${rarity}" style="${styleVars}" data-book-id="${book.id}" tabindex="0" role="button" aria-label="עריכת ${book.title}">
            <span class="book-number">#${book.id}</span>
            <span class="book-status-badge ${statusClass}">${statusLabel}</span>
            ${rarityRibbon}

            <div class="sticker-art-wrap ${book.read ? "earned" : "locked"}">
              ${raw(renderHandDrawnStickerSvg(stIdx, medium, rarity, !book.read))}
            </div>

            <h3 class="book-title">${book.title}</h3>
            ${
              mission.type === "english"
                ? html`<div class="en-card-topic">🔤 ${app.getEnglishLesson(book.id).title}</div>
                   <span class="en-play-pill">${book.read ? "🔁 לתרגל שוב" : "▶ להתחיל שיעור"}</span>`
                : html`<div class="book-sticker-name">${sticker.name}</div>`
            }

            <div class="card-meta-badges">
              <span class="difficulty-pill lvl-${book.difficulty || 1}">${getDifficultyLabel(book.difficulty || 1)}</span>
              ${reqUnits > 1 ? html`<span class="effort-pill">${doneUnits}/${reqUnits} ${meta.unitPlural}</span>` : ""}
              <span class="sticker-medium-tag ${medium}" style="margin-top:0;">${mediumLabel}</span>
            </div>

            ${
              book.read && book.readDate
                ? html`<div class="book-date">ב־${formatDateHe(book.readDate)}</div>`
                : ""
            }

            ${
              hasFeedback
                ? html`<div class="book-feedback-preview"><strong>${book.feedbackAuthor}:</strong> ${feedbackSnippet}</div>`
                : ""
            }
          </article>
        `;
      })}`);

    grid.querySelectorAll(".book-card").forEach((card) => {
      const open = () =>
        mission.type === "english" ? app.openEnglishLesson(Number(card.dataset.bookId)) : openBookModal(Number(card.dataset.bookId));
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });
  }

  function updateModalStickerPreview(rarity = "normal") {
    const sticker = STICKER_CATALOG[modalStickerIndex % STICKER_CATALOG.length];
    document.getElementById("modal-sticker-name").textContent = `מדבקה: ${sticker.name}`;
    setHtml(document.getElementById("modal-sticker-preview"), html`${raw(renderHandDrawnStickerSvg(
      modalStickerIndex,
      modalStickerMedium,
      rarity
    ))}`);
    document.querySelectorAll(".medium-chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.medium === modalStickerMedium);
    });
    document.querySelectorAll(".sticker-pick-btn").forEach((b) => {
      b.classList.toggle("active", Number(b.dataset.pickIdx) === modalStickerIndex);
    });
  }

  function renderStickerPicker() {
    const grid = document.getElementById("sticker-picker-grid");
    setHtml(grid, html`${STICKER_CATALOG.map(
      (st, idx) => html`
        <button type="button" class="sticker-pick-btn ${idx === modalStickerIndex ? "active" : ""}" data-pick-idx="${idx}" title="${st.name}">
          ${raw(renderHandDrawnStickerSvg(idx, modalStickerMedium))}
        </button>
      `
    )}`);
    grid.querySelectorAll(".sticker-pick-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        modalStickerIndex = Number(btn.dataset.pickIdx);
        updateModalStickerPreview();
      });
    });
  }

  function updateModalEffortDisplay() {
    const mission = getActiveMission();
    const meta = MISSION_TYPES[mission.type] || MISSION_TYPES.custom;
    document.getElementById("effort-count-display").textContent = `${modalCompletedUnits} / ${modalRequiredUnits}`;
    document.getElementById("modal-effort-sub").textContent = `התקדמות נוכחית: ${modalCompletedUnits} מתוך ${modalRequiredUnits} ${meta.unitPlural}`;
  }

  function refreshDailyLimitWarning() {
    const mission = getActiveMission();
    const id = Number(document.getElementById("edit-book-id").value);
    const willBeRead = document.getElementById("edit-book-read").checked;
    const chosenDate = document.getElementById("edit-book-date").value || getTodayLocalIso();
    const dailyLimit = Number(mission.dailyStickerLimit || 0);
    const warnBox = document.getElementById("daily-limit-warning");
    const warnText = document.getElementById("daily-limit-warning-text");

    if (!willBeRead || dailyLimit <= 0) {
      warnBox.hidden = true;
      return;
    }

    const otherCountOnDate = countStickersEarnedOnDate(mission, chosenDate, id);
    if (otherCountOnDate >= dailyLimit) {
      warnText.textContent = `המגבלה היומית (${dailyLimit} מדבקות ליום) כבר הושלמה בתאריך ${formatDateHe(chosenDate)}. אפשר לשמור את המדבקה הזו למחר!`;
      warnBox.hidden = false;
    } else {
      warnBox.hidden = true;
    }
  }

  function openBookModal(bookId) {
    const mission = getActiveMission();
    const meta = MISSION_TYPES[mission.type] || MISSION_TYPES.custom;
    const book = mission.items.find((b) => b.id === bookId);
    if (!book) return;
    modalStickerIndex = typeof book.stickerIndex === "number" ? book.stickerIndex : (book.id - 1) % STICKER_CATALOG.length;
    modalStickerMedium = book.stickerMedium || STICKER_CATALOG[modalStickerIndex].defaultMedium;
    modalRequiredUnits = Number(book.requiredUnits) || 1;
    modalCompletedUnits = book.read ? modalRequiredUnits : Number(book.completedUnits) || 0;

    document.getElementById("edit-book-id").value = book.id;
    document.getElementById("book-modal-title").textContent = `${meta.itemPrefix} #${book.id} • ${getDifficultyLabel(book.difficulty || 1)}`;
    document.getElementById("edit-done-label").textContent = meta.doneLabel;
    document.getElementById("edit-item-title-label").textContent = meta.itemFieldLabel;

    const effortBox = document.getElementById("modal-effort-box");
    if (modalRequiredUnits > 1) {
      effortBox.hidden = false;
      document.getElementById("modal-effort-title").textContent = `אתגר מתקדם: נדרשים ${modalRequiredUnits} ${meta.unitPlural} למדבקה זו`;
      updateModalEffortDisplay();
    } else {
      effortBox.hidden = true;
    }

    renderStickerPicker();
    updateModalStickerPreview(book.rarity || "normal");

    document.getElementById("edit-book-read").checked = book.read;
    document.getElementById("edit-book-title").value = book.title;
    document.getElementById("edit-book-date").value = book.readDate || getTodayLocalIso();
    document.getElementById("edit-book-feedback").value = book.feedbackText || "";
    document.getElementById("parent-override-limit").checked = false;
    refreshDailyLimitWarning();

    selectedAuthor = book.feedbackAuthor || "אבא";
    document.querySelectorAll(".choice-chip").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.author === selectedAuthor);
    });

    selectedTags = new Set(book.feedbackTags || []);
    const tagsWrap = document.getElementById("quick-tags-list");
    setHtml(tagsWrap, html`${QUICK_TAGS.map(
      (tag) =>
        html`<button type="button" class="quick-tag-chip ${selectedTags.has(tag) ? "active" : ""}" data-tag="${tag}">${tag}</button>`
    )}`);
    tagsWrap.querySelectorAll(".quick-tag-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tag = btn.dataset.tag;
        if (selectedTags.has(tag)) {
          selectedTags.delete(tag);
          btn.classList.remove("active");
        } else {
          selectedTags.add(tag);
          btn.classList.add("active");
        }
      });
    });

    openModal("book-modal");
  }

  document.getElementById("effort-inc-btn").addEventListener("click", () => {
    modalCompletedUnits = Math.min(modalRequiredUnits, modalCompletedUnits + 1);
    updateModalEffortDisplay();
    if (modalCompletedUnits >= modalRequiredUnits) {
      document.getElementById("edit-book-read").checked = true;
      refreshDailyLimitWarning();
    }
  });

  document.getElementById("effort-dec-btn").addEventListener("click", () => {
    modalCompletedUnits = Math.max(0, modalCompletedUnits - 1);
    updateModalEffortDisplay();
    if (modalCompletedUnits < modalRequiredUnits) {
      document.getElementById("edit-book-read").checked = false;
      refreshDailyLimitWarning();
    }
  });

  document.getElementById("edit-book-read").addEventListener("change", (e) => {
    if (e.target.checked) {
      modalCompletedUnits = modalRequiredUnits;
    } else if (modalCompletedUnits >= modalRequiredUnits) {
      modalCompletedUnits = Math.max(0, modalRequiredUnits - 1);
    }
    updateModalEffortDisplay();
    refreshDailyLimitWarning();
  });

  document.getElementById("edit-book-date").addEventListener("change", refreshDailyLimitWarning);

  document.querySelectorAll(".art-style-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      run(commands.setArtStyle, { ...here(), style: btn.dataset.artStyle });
    });
  });

  document.querySelectorAll(".medium-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      modalStickerMedium = chip.dataset.medium;
      renderStickerPicker();
      updateModalStickerPreview();
    });
  });

  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentBookFilter = btn.dataset.filter;
      renderBooksGrid();
    });
  });

  document.querySelectorAll(".choice-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      selectedAuthor = chip.dataset.author;
      document.querySelectorAll(".choice-chip").forEach((c) => c.classList.toggle("active", c === chip));
    });
  });

  // Save item/sticker (with daily cap enforcement & parent override)
  document.getElementById("book-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const child = getActiveChild();
    const mission = getActiveMission();
    const id = Number(document.getElementById("edit-book-id").value);
    const book = mission.items.find((b) => b.id === id);
    if (!book) return;

    const willBeRead = document.getElementById("edit-book-read").checked;
    const result = run(commands.saveItem, {
      childId: child.id,
      missionId: mission.id,
      itemId: id,
      read: willBeRead,
      completedUnits: willBeRead ? modalRequiredUnits : modalCompletedUnits,
      title: document.getElementById("edit-book-title").value.trim(),
      date: document.getElementById("edit-book-date").value || getTodayLocalIso(),
      stickerIndex: modalStickerIndex,
      stickerMedium: modalStickerMedium,
      feedbackAuthor: selectedAuthor,
      feedbackText: document.getElementById("edit-book-feedback").value.trim(),
      feedbackTags: Array.from(selectedTags),
      parentOverride: document.getElementById("parent-override-limit").checked,
    });
    if (result.rejected === "limit") {
      refreshDailyLimitWarning();
      showToast("היעד היומי כבר הושלם היום! סמנו אישור הורה או שמרו למחר 🌟");
      return;
    }
    if (result.rejected) return;
    closeModal("book-modal");
    const feedback = awardFeedback(result, { source: "card", childName: child.name });
    if (feedback.confetti) launchConfetti();
    showToast(feedback.message);
  });

  return { openBookModal, renderBooksGrid, renderDailyPacingBanner, renderStats };
}
