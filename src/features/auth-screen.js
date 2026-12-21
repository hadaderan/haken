// The sign-in screen and the account chip: Google sign-in, the loading screen until the family arrives,
// and signing out, which leaves nothing of the family on this device (shared tablets).

import { createDefaultFamily } from "../domain/family.js";
import {
  isFirebaseAvailable,
  onAuthChange,
  redirectResult,
  signInWithGoogle,
  signOut,
} from "../storage/auth.js";
import { clearFamilyData } from "../storage/device.js";

export function createAuthScreen(app) {
  const { domainCtx, renderAll } = app;

  function initFirebaseApp() {
    if (!isFirebaseAvailable()) {
      app.firebaseMode = "local";
      document.getElementById("auth-loading").hidden = true;
      document.getElementById("auth-screen").hidden = true;
      document.getElementById("app-shell").hidden = false;
      renderAll();
      return;
    }

    // Show clean loading state until auth resolves (no jarring login screen flash)
    document.getElementById("auth-loading").hidden = false;
    document.getElementById("auth-screen").hidden = true;
    document.getElementById("app-shell").hidden = true;

    redirectResult().catch((err) => {
      if (err && err.code) {
        const errEl = document.getElementById("auth-error-msg");
        if (errEl) errEl.textContent = "ההתחברות לא הושלמה. נסו שוב או ודאו ש־Google Sign-In פעיל.";
      }
    });

    onAuthChange(async (user) => {
      app.sync.disconnect();

      if (!user) {
        app.currentUser = null;
        app.sync.setRef(null);
        app.firebaseMode = "local";
        document.getElementById("user-account-chip").hidden = true;
        document.getElementById("auth-loading").hidden = true;
        document.getElementById("auth-screen").hidden = false;
        document.getElementById("app-shell").hidden = true;
        return;
      }

      app.currentUser = user;
      // Never show another account's family from this device's copy, not even for a moment
      const email = (user.email || "").toLowerCase();
      if (app.family.memberEmails.length > 0 && !app.family.memberEmails.includes(email)) {
        clearLocalFamilyData();
      }
      // Keep the loading screen until this parent's own family has arrived from the cloud
      document.getElementById("auth-screen").hidden = true;
      document.getElementById("app-shell").hidden = true;
      document.getElementById("auth-loading").hidden = false;
      document.getElementById("user-account-chip").hidden = false;
      document.getElementById("user-display-name").textContent = user.displayName || user.email;

      // (if the network hangs, show the app after a while anyway; the sync dot shows the state)
      await Promise.race([app.connectUserFamilyWorkspace(user), new Promise((r) => setTimeout(r, 12000))]);
      if (app.currentUser !== user) return;
      document.getElementById("auth-loading").hidden = true;
      document.getElementById("app-shell").hidden = false;
      renderAll();
    });
  }

  document.getElementById("google-login-btn").addEventListener("click", async () => {
    const errEl = document.getElementById("auth-error-msg");
    errEl.textContent = "";
    if (!isFirebaseAvailable()) return;
    try {
      await signInWithGoogle();
    } catch {
      errEl.textContent = "ההתחברות לא הושלמה. ודאו ש־Google Sign-In מופעל ב־Firebase Console.";
    }
  });

  // Signing out leaves nothing of the family on this device (shared tablets)
  function clearLocalFamilyData() {
    clearFamilyData();
    app.store.replaceFamily(createDefaultFamily(null, null, domainCtx()), { source: "load" });
    app.store.setSelection({}, { save: false });
    app.myFamilies = [];
  }

  document.getElementById("logout-btn").addEventListener("click", async () => {
    if (isFirebaseAvailable()) {
      app.sync.disconnect();
      app.sync.setRef(null);
      clearLocalFamilyData();
      await signOut();
    }
  });

  return { initFirebaseApp };
}
