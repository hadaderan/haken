// Google sign-in through Firebase Auth (compat SDK from /__/firebase/, loaded only on Hosting).

const auth = () => window.firebase.auth();

// Locally (python http.server) the /__/firebase/ scripts don't exist: the app runs in local mode
export function isFirebaseAvailable() {
  return typeof window.firebase !== "undefined" && window.firebase.apps && window.firebase.apps.length > 0;
}

export function onAuthChange(callback) {
  return auth().onAuthStateChanged(callback);
}

// The result of a sign-in that went through a full-page redirect (rejects if it failed)
export function redirectResult() {
  return auth().getRedirectResult();
}

// A popup first; where popups can't work (blocked, or an iOS home-screen app), a full-page redirect.
// Throws when sign-in did not complete.
export async function signInWithGoogle() {
  const provider = new window.firebase.auth.GoogleAuthProvider();
  try {
    await auth().signInWithPopup(provider);
  } catch (err) {
    if (err && (err.code === "auth/popup-blocked" || err.code === "auth/operation-not-supported-in-this-environment")) {
      await auth().signInWithRedirect(provider);
    } else {
      throw err;
    }
  }
}

export function signOut() {
  return auth().signOut();
}
