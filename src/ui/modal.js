// Windows (modals). Each open window is one step in the browser history (src/ui/nav.js), so back
// closes it; windows can open on top of each other.

import { getCurrentTab, navState, stepBack } from "./nav.js";
import { html, setHtml } from "./dom.js";

export function openModal(id) {
  const el = document.getElementById(id);
  const wasHidden = el.hidden;
  el.hidden = false;
  if (wasHidden) history.pushState({ app: 1, tab: getCurrentTab(), modal: id }, "");
}

export function closeModal(id) {
  const el = document.getElementById(id);
  if (!el || el.hidden) return;
  el.hidden = true;
  const st = navState();
  if (st && st.modal === id) stepBack();
}

// Close every open window, top one first (one history step each), then run `done`
export function closeAllModals(done) {
  const open = [...document.querySelectorAll(".modal-backdrop:not([hidden])")];
  if (!open.length) {
    setTimeout(done, 150);
    return;
  }
  const top = open.pop();
  const st = navState();
  closeModal(top.id);
  if (st && st.modal === top.id) window.addEventListener("popstate", () => closeAllModals(done), { once: true });
  else closeAllModals(done);
}

// Once, at start-up: Escape closes the top window; a "חזרה" button in every window header; ✕ buttons
// ([data-close-modal]) and a tap outside the window close it
export function initModals() {
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const open = [...document.querySelectorAll(".modal-backdrop:not([hidden])")].pop();
    if (open) closeModal(open.id);
  });

  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    const header = backdrop.querySelector(".modal-header, .reader-topbar");
    if (!header || header.querySelector(".back-btn")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "back-btn";
    btn.dataset.closeModal = backdrop.id;
    setHtml(btn, html`<span class="back-arrow" aria-hidden="true">→</span><span>חזרה</span>`);
    header.prepend(btn);
  });

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });

  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });
}
