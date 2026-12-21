// Installing the app on a phone or tablet: the banner, the install window with the site's QR code,
// sharing and copying the link.

import { SITE_URL } from "../config.js";
import { INSTALL_BANNER_KEY, readKey, writeKey } from "../storage/device.js";
import { showCopyBox } from "../ui/dialogs.js";
import { closeModal, openModal } from "../ui/modal.js";
import { downloadBlob, shareLink } from "../ui/share.js";
import { showToast } from "../ui/toast.js";
import { raw, setHtml } from "../ui/dom.js";

export function createInstall() {
  let deferredInstallPrompt = null;

  // The site's own QR and address (from config.js, or this page's address)
  (function renderSiteQr() {
    const link = document.getElementById("site-url-link");
    if (link) {
      link.href = SITE_URL;
      link.textContent = SITE_URL.replace(/^https?:\/\//, "");
    }
    const slot = document.getElementById("site-qr");
    try {
      if (slot && window.QRMini) setHtml(slot, raw(window.QRMini.toSvg(SITE_URL, { label: "ברקוד לסריקה שפותח את האתר" })));
    } catch {
      /* the link above still works */
    }
  })();

  const isStandaloneApp = () =>
    window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

  const isIOSDevice = () =>
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    // iPadOS reports itself as a Mac; a touch screen gives it away
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1 && !/android/i.test(navigator.userAgent));

  document.getElementById("install-banner-close").addEventListener("click", () => {
    writeKey(INSTALL_BANNER_KEY, "1");
    document.getElementById("install-banner").hidden = true;
  });

  function refreshInstallUi() {
    let state = "manual";
    if (isStandaloneApp()) state = "installed";
    else if (deferredInstallPrompt) state = "ready";
    else if (isIOSDevice()) state = "ios";
    document.querySelectorAll("[data-install-state]").forEach((el) => {
      el.hidden = el.dataset.installState !== state;
    });
    const label = document.querySelector("#install-app-btn .install-pill-label");
    if (label) label.textContent = state === "installed" ? "ברקוד לשיתוף" : "התקנה למסך הבית";
    const banner = document.getElementById("install-banner");
    const isPhoneLike = window.matchMedia("(pointer: coarse)").matches;
    banner.hidden =
      state === "installed" || readKey(INSTALL_BANNER_KEY) === "1" || !(isPhoneLike || state === "ready");
    document.getElementById("share-link-btn").hidden = typeof navigator.share !== "function";
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    // Keep the browser's prompt for our own "התקנה עכשיו" button
    e.preventDefault();
    deferredInstallPrompt = e;
    refreshInstallUi();
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    refreshInstallUi();
    showToast("🎉 האפליקציה נוספה למסך הבית!");
  });

  document.querySelectorAll("[data-open-install]").forEach((btn) => {
    btn.addEventListener("click", () => {
      refreshInstallUi();
      openModal("install-modal");
    });
  });

  document.getElementById("install-now-btn").addEventListener("click", async () => {
    if (!deferredInstallPrompt) return refreshInstallUi();
    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    promptEvent.prompt();
    try {
      const choice = await promptEvent.userChoice;
      if (choice && choice.outcome === "accepted") closeModal("install-modal");
    } catch {
      /* the browser closed the prompt */
    }
    refreshInstallUi();
  });

  document.getElementById("copy-link-btn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(SITE_URL);
      showToast("🔗 הקישור הועתק");
    } catch {
      showCopyBox("העתיקו את הקישור:", SITE_URL);
    }
  });

  document.getElementById("share-link-btn").addEventListener("click", async () => {
    await shareLink({ title: document.title, text: "האלבום והמבצעים של הילדים", url: SITE_URL });
  });

  document.getElementById("download-qr-btn").addEventListener("click", () => {
    const svg = document.querySelector("#install-modal .qr-svg");
    if (!svg) return;
    const clone = svg.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", "1024");
    clone.setAttribute("height", "1024");
    downloadBlob("qr-family-missions.svg", new Blob([clone.outerHTML], { type: "image/svg+xml" }));
  });

  refreshInstallUi();
}
