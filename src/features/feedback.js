// The parents' feedback feed: every comment and quick tag written on the album cards, by parent.

import { STICKER_CATALOG } from "../stickers/catalog.js";
import { formatDateHe } from "../ui/format.js";
import { html, setHtml } from "../ui/dom.js";

export function createFeedback(app) {
  const { getActiveMission, openBookModal } = app;

  let currentParentFilter = "all";

  function renderFeedbackFeed() {
    const mission = getActiveMission();
    const feed = document.getElementById("feedback-feed");
    const items = mission.items.filter((b) => {
      const hasContent = b.feedbackText.trim() || (b.feedbackTags && b.feedbackTags.length > 0);
      if (!hasContent) return false;
      if (currentParentFilter === "all") return true;
      return b.feedbackAuthor === currentParentFilter || b.feedbackAuthor === "אבא ואמא";
    });

    if (items.length === 0) {
      setHtml(feed, html`<div class="empty-state" style="grid-column: 1 / -1;">עדיין אין משובים של אבא או אמא בסינון הזה. לחצו על כרטיס כדי להוסיף עידוד וטיפ לפעם הבאה!</div>`);
      return;
    }

    setHtml(feed, html`${items
      .map((book) => {
        const stIdx = typeof book.stickerIndex === "number" ? book.stickerIndex : book.id - 1;
        const sticker = STICKER_CATALOG[stIdx % STICKER_CATALOG.length];
        const badgeClass =
          book.feedbackAuthor === "אמא" ? "mom" : book.feedbackAuthor === "אבא" ? "dad" : "both";
        return html`
          <article class="feedback-card">
            <div class="feedback-card-head">
              <div>
                <strong>${book.title}</strong>
                <div class="book-sticker-name">${sticker.name}${book.readDate ? html` • ${formatDateHe(book.readDate)}` : ""}</div>
              </div>
              <span class="author-badge ${badgeClass}">${book.feedbackAuthor}</span>
            </div>
            ${
              book.feedbackTags && book.feedbackTags.length
                ? html`<div class="feedback-tags">${book.feedbackTags.map((t) => html`<span class="feedback-tag">${t}</span>`)}</div>`
                : ""
            }
            ${book.feedbackText.trim() ? html`<p class="feedback-note">${book.feedbackText}</p>` : ""}
            <div>
              <button type="button" class="text-btn" data-edit-feedback-book="${book.id}">עריכת משוב</button>
            </div>
          </article>
        `;
      })}`);

    feed.querySelectorAll("[data-edit-feedback-book]").forEach((btn) => {
      btn.addEventListener("click", () => openBookModal(Number(btn.dataset.editFeedbackBook)));
    });
  }

  document.querySelectorAll(".parent-filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".parent-filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentParentFilter = btn.dataset.parent;
      renderFeedbackFeed();
    });
  });

  return { renderFeedbackFeed };
}
