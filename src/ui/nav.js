// ---------- Back navigation ----------
// The album is "home". Opening another tab or any window (modal) adds one step to the browser
// history, so the phone's back gesture / browser back button — and the on-screen "חזרה" buttons —
// step back to where you were instead of leaving the site.

import { html, setHtml } from "./dom.js";
let currentTab = "stickers";
let ignorePops = 0;
const tabShownHooks = new Map(); // tab → [fn]

export const navState = () => (history.state && history.state.app ? history.state : null);

export function getCurrentTab() {
  return currentTab;
}

// fn runs each time `tab` is shown
export function onTabShown(tab, fn) {
  if (!tabShownHooks.has(tab)) tabShownHooks.set(tab, []);
  tabShownHooks.get(tab).push(fn);
}

export function stepBack() {
  ignorePops += 1;
  history.back();
}

export function goBackToAlbum() {
  if (currentTab !== "stickers") switchTab("stickers");
}

export function switchTab(target, opts = {}) {
  const prevTab = currentTab;
  currentTab = target;
  if (!opts.fromHistory && target !== prevTab) {
    const st = navState();
    if (target === "stickers") {
      if (st && st.tab && st.tab !== "stickers" && !st.modal) stepBack();
      else history.replaceState({ app: 1, tab: "stickers" }, "");
    } else if (prevTab === "stickers" || !st || st.tab === "stickers") {
      history.pushState({ app: 1, tab: target }, "");
    } else {
      history.replaceState({ app: 1, tab: target }, "");
    }
  }
  document.querySelectorAll(".tab-btn").forEach((b) => {
    const active = b.dataset.tab === target;
    b.classList.toggle("active", active);
    b.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    const show = panel.id === `tab-${target}`;
    panel.hidden = !show;
    panel.classList.toggle("active", show);
  });
  (tabShownHooks.get(target) || []).forEach((fn) => fn());

  // Phone: the tab bar is pinned (sticky). Keep the chosen tab visible in the swipeable strip,
  // and if we're scrolled down, jump to the top of the new panel instead of mid-page.
  const tabBar = document.querySelector(".tab-bar");
  const activeBtn = document.querySelector(`.tab-btn[data-tab="${target}"]`);
  if (tabBar && activeBtn && window.matchMedia("(max-width: 680px)").matches) {
    const barRect = tabBar.getBoundingClientRect();
    // Measure from <main> (panels animate in with a transform, which would skew their own rect)
    const main = document.querySelector("main");
    if (main && barRect.top <= 1) {
      const y = main.getBoundingClientRect().top + window.scrollY - tabBar.offsetHeight - 10;
      window.scrollTo({ top: Math.max(0, y) });
    }
    const btnRect = activeBtn.getBoundingClientRect();
    if (btnRect.left < barRect.left || btnRect.right > barRect.right) {
      tabBar.scrollBy({ left: btnRect.left - barRect.left - (barRect.width - btnRect.width) / 2, behavior: "smooth" });
    }
  }
}

// Once, at start-up: the first history entry, the back button / gesture, and a "חזרה לאלבום" button at
// the top of every tab that isn't the album
export function initNav() {
  if (!navState()) history.replaceState({ app: 1, tab: "stickers" }, "");

  window.addEventListener("popstate", (e) => {
    if (ignorePops > 0) {
      ignorePops -= 1;
      return;
    }
    const st = e.state && e.state.app ? e.state : { tab: "stickers" };
    // Back from a window: close whatever is open (same as pressing its ✕)
    document.querySelectorAll(".modal-backdrop:not([hidden])").forEach((m) => {
      if (m.id !== st.modal) m.hidden = true;
    });
    if (st.tab && st.tab !== currentTab) switchTab(st.tab, { fromHistory: true });
  });

  document.querySelectorAll(".tab-panel:not(#tab-stickers)").forEach((panel) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "back-btn panel-back-btn";
    setHtml(btn, html`<span class="back-arrow" aria-hidden="true">→</span><span>חזרה לאלבום</span>`);
    btn.addEventListener("click", goBackToAlbum);
    panel.prepend(btn);
  });
}
