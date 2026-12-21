// The app's entry point (index.html loads it as a module): creates the store and the cloud sync,
// wires the features in src/features/ together, and boots. No feature logic lives here.
import { APP_CONFIG } from "./config.js";
import { CONTENT, CONTENT_ERROR } from "./content.js";
import { localIsoDate } from "./domain/dates.js";
import { normalizeFamily, schemaVersionOf } from "./domain/family.js";
import { DATA_SCHEMA_VERSION } from "./domain/limits.js";
import { createAlbum } from "./features/album.js";
import { createAuthScreen } from "./features/auth-screen.js";
import { createEnglish } from "./features/english.js";
import { getPendingJoin, readInviteFromUrl } from "./features/family/join-flow.js";
import { createSharing } from "./features/family/sharing.js";
import { createUpgradeFlow } from "./features/family/upgrade-flow.js";
import { createWorkspace } from "./features/family/workspace.js";
import { createFeedback } from "./features/feedback.js";
import { createGames } from "./features/games.js";
import { createInstall } from "./features/install.js";
import { createMath } from "./features/math.js";
import { createRewards } from "./features/rewards.js";
import { createSettings } from "./features/settings.js";
import { createShell } from "./features/shell.js";
import { createStories } from "./features/stories.js";
import { createToday } from "./features/today.js";
import { createWords } from "./features/words.js";
import { createStore } from "./state/store.js";
import { loadUiSelection, PREFERRED_FAMILY_KEY, removeKey, saveUiSelection } from "./storage/device.js";
import { createCloudSync } from "./storage/firestore.js";
import { loadLocalFamily, persistLocalFamily } from "./storage/local.js";
import { initModals } from "./ui/modal.js";
import { initNav, onTabShown, switchTab } from "./ui/nav.js";
import { showToast } from "./ui/toast.js";
import * as commands from "./state/commands.js";

// The clock and the learning content, as the domain functions (src/domain/*) receive them
function domainCtx() {
  return { now: Date.now(), content: CONTENT };
}

// Today in the device's local time zone (see localIsoDate)
function getTodayLocalIso() {
  return localIsoDate(new Date());
}

// Runtime state
// The app's state lives in the store (src/state/store.js); every content change is a named command
// (src/state/commands.js). `family` and `uiSelection` are read-only mirrors for the render code.
const commandCtx = () => {
  const now = Date.now();
  return { now, today: localIsoDate(new Date(now)), rng: Math.random, content: CONTENT };
};
const store = createStore(
  { family: loadLocalFamily(domainCtx()), ui: { selection: loadUiSelection() } },
  { ctx: commandCtx, canEdit: () => !sync.isReadOnly() }
);
let family = store.getState().family;
let uiSelection = store.getState().ui.selection;
let currentUser = null;
// "local" | "syncing" | "connected" | "error" | "upgrade" (old structure, read-only) | "newer"
let firebaseMode = "local";
// Created first: the features below receive renderAll, getMetrics and renderSyncStatus
const { getMetrics, renderAll, renderSyncStatus } = createShell({
  getActiveChild,
  getActiveMission,
  getTodayLocalIso,
  run,
  setLocalActiveChild,
  setLocalActiveMission,
  get family() {
    return family;
  },
  get firebaseMode() {
    return firebaseMode;
  },
  get renderBooksGrid() {
    return renderBooksGrid;
  },
  get renderDailyPacingBanner() {
    return renderDailyPacingBanner;
  },
  get renderFamilyMembers() {
    return renderFamilyMembers;
  },
  get renderFeedbackFeed() {
    return renderFeedbackFeed;
  },
  get renderHardWordsPanel() {
    return renderHardWordsPanel;
  },
  get renderRewardsTab() {
    return renderRewardsTab;
  },
  get renderStats() {
    return renderStats;
  },
  get renderStoriesTab() {
    return renderStoriesTab;
  },
  get renderToday() {
    return renderToday;
  },
  get sync() {
    return sync;
  },
});
const { openBookModal, renderBooksGrid, renderDailyPacingBanner, renderStats } = createAlbum({
  // created further down (src/features/english.js): read when used
  get getEnglishLesson() {
    return getEnglishLesson;
  },
  get openEnglishLesson() {
    return openEnglishLesson;
  },
  getActiveChild,
  getActiveMission,
  getMetrics,
  getTodayLocalIso,
  here,
  run,
});

const { renderToday } = createToday({
  getActiveChild,
  getActiveMission,
  getTodayLocalIso,
  setLocalActiveMission,
});

const { renderFeedbackFeed } = createFeedback({
  getActiveMission,
  openBookModal,
});

// Signed in: the live Firestore sync of the open family (src/storage/firestore.js). It reports what
// happens through these hooks; the screen reacts here.
const normalizeCloud = (raw) => normalizeFamily(raw, domainCtx());
const sync = createCloudSync({
  normalize: normalizeCloud,
  onFamily(next, { mode, synced }) {
    if (mode === "needs-upgrade") firebaseMode = "upgrade";
    else if (synced) firebaseMode = "connected";
    store.replaceFamily(next, { source: "remote" });
  },
  // Still the old single document: shown read-only, with the one-time upgrade offer
  onNeedsUpgrade: () => offerMigration(),
  // Upgraded by a newer version of the site: read-only until the page is reloaded
  onNewerVersion() {
    firebaseMode = "newer";
    renderAll();
    showToast("יש גרסה חדשה של האתר — רעננו את הדף כדי להמשיך");
  },
  onStatus(status) {
    firebaseMode = status;
    renderSyncStatus();
  },
  // Another parent removed this account from the family: move to this parent's other
  // family (or a fresh one) instead of staying stuck on a family that can't be read.
  onRemoved() {
    if (!currentUser || reconnectingAfterRemoval) return;
    reconnectingAfterRemoval = true;
    removeKey(PREFERRED_FAMILY_KEY);
    showToast("החשבון הוסר מהמשפחה הזו");
    connectUserFamilyWorkspace(currentUser).finally(() => {
      reconnectingAfterRemoval = false;
    });
  },
  onWriteError(err) {
    showToast(
      err && err.code === "permission-denied"
        ? "אין הרשאה לשמור בענן — בדקו שהחשבון ברשימת ההורים"
        : "נשמר מקומית — שגיאה בסנכרון מול Firebase"
    );
  },
});

store.subscribe((state) => {
  family = state.family;
  uiSelection = state.ui.selection;
});
// A change made here, or one from the server: kept on this device and shown. Ours also goes to
// Firestore (only what changed: src/storage/firestore.js).
store.subscribe((state, change) => {
  if (change.type === "selection") {
    if (change.save) saveUiSelection(state.ui.selection);
    return;
  }
  if (change.source === "load") return;
  persistLocalFamily(state.family);
  renderAll();
  if (change.source === "local" && sync.ref) sync.save(state.family);
});

// Runs a content command. A read-only family (still loading, old structure, newer version) refuses it.
function run(command, payload) {
  const result = store.dispatch(command, payload);
  if (result.rejected === "read-only") refuseCloudEdit();
  return result;
}

// The child and mission on screen, as a command payload
function here() {
  return { childId: getActiveChild().id, missionId: getActiveMission().id };
}

function getActiveChild() {
  const preferredId = uiSelection.activeChildId || family.activeChildId;
  return family.children.find((c) => c.id === preferredId) || family.children[0];
}

function getActiveMission() {
  const child = getActiveChild();
  const preferredMissionId = uiSelection.missionsByChild?.[child.id] || child.activeMissionId;
  return child.missions.find((m) => m.id === preferredMissionId) || child.missions[0];
}

// Which child and mission this device shows: saved on the device only, never synced
function setLocalActiveChild(childId) {
  store.setSelection({ ...uiSelection, activeChildId: childId });
  renderAll();
}

function setLocalActiveMission(childId, missionId) {
  store.setSelection({ ...uiSelection, missionsByChild: { ...(uiSelection.missionsByChild || {}), [childId]: missionId } });
  renderAll();
}

const { initFirebaseApp } = createAuthScreen({
  domainCtx,
  renderAll,
  get connectUserFamilyWorkspace() {
    return connectUserFamilyWorkspace;
  },
  get currentUser() {
    return currentUser;
  },
  set currentUser(v) {
    currentUser = v;
  },
  get family() {
    return family;
  },
  get firebaseMode() {
    return firebaseMode;
  },
  set firebaseMode(v) {
    firebaseMode = v;
  },
  get myFamilies() {
    return myFamilies;
  },
  set myFamilies(v) {
    myFamilies = v;
  },
  get store() {
    return store;
  },
  get sync() {
    return sync;
  },
});

// ---------- Joining a family from a parent's invite QR / link ----------
// The link looks like  https://…/?join=<familyId>~<code>.  We remember it (it has to survive the
// Google sign-in redirect), and after sign-in add this parent's e-mail to that family. Firestore
// rules only allow that when the code matches the family's current, unexpired invite.

// Families this parent belongs to (for the "switch family" list in the sharing window)
let myFamilies = [];
let reconnectingAfterRemoval = false;

const { connectUserFamilyWorkspace } = createWorkspace({
  domainCtx,
  renderSyncStatus,
  get family() {
    return family;
  },
  get firebaseMode() {
    return firebaseMode;
  },
  set firebaseMode(v) {
    firebaseMode = v;
  },
  get myFamilies() {
    return myFamilies;
  },
  set myFamilies(v) {
    myFamilies = v;
  },
  get normalizeCloud() {
    return normalizeCloud;
  },
  get store() {
    return store;
  },
  get sync() {
    return sync;
  },
});

// An edit while the family can't be saved yet (still loading, old structure, newer site version):
// undo it on screen and say why
function refuseCloudEdit() {
  if (sync.familyData && schemaVersionOf(sync.familyData) < DATA_SCHEMA_VERSION) {
    store.replaceFamily(normalizeFamily(sync.familyData, domainCtx()), { source: "load" });
  } else {
    store.replaceFamily(loadLocalFamily(domainCtx()), { source: "load" });
  }
  renderAll();
  if (sync.mode === "v2") offerMigration(true);
  else if (sync.mode === "newer") showToast("יש גרסה חדשה של האתר — רעננו את הדף כדי להמשיך");
  else if (sync.mode === "upgrading") showToast("רגע, משדרגים את שמירת הנתונים…");
  else showToast("עדיין טוענים את המשפחה מהענן — נסו שוב בעוד רגע");
}

const { offerMigration } = createUpgradeFlow({
  getTodayLocalIso,
  renderSyncStatus,
  get currentUser() {
    return currentUser;
  },
  get firebaseMode() {
    return firebaseMode;
  },
  set firebaseMode(v) {
    firebaseMode = v;
  },
  get normalizeCloud() {
    return normalizeCloud;
  },
  get sync() {
    return sync;
  },
});


const { renderRewardsTab } = createRewards({
  getActiveMission,
  getMetrics,
  here,
  run,
});

const { renderHardWordsPanel } = createWords({
  getActiveMission,
  here,
  run,
});

const { renderFamilyMembers } = createSharing({
  connectUserFamilyWorkspace,
  domainCtx,
  getTodayLocalIso,
  offerMigration,
  refuseCloudEdit,
  run,
  get currentUser() {
    return currentUser;
  },
  get family() {
    return family;
  },
  get myFamilies() {
    return myFamilies;
  },
  get store() {
    return store;
  },
  get sync() {
    return sync;
  },
});

// Tabs & windows: history-aware navigation (src/ui/nav.js, src/ui/modal.js)
initNav();
initModals();
onTabShown("games", () => renderReadingGame());
onTabShown("math", () => renderMathPractice());

createSettings({
  getActiveChild,
  getActiveMission,
  run,
  setLocalActiveChild,
  setLocalActiveMission,
  get family() {
    return family;
  },
});

// Confetti celebration

// Event wiring
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

const { renderStoriesTab } = createStories({
  getActiveChild,
  getActiveMission,
  here,
  run,
  domainCtx,
});

const { renderReadingGame } = createGames({
  getActiveMission,
});

const { renderMathPractice } = createMath({
  getActiveChild,
  getActiveMission,
  here,
  run,
});

// ---------- English lessons: letters + very simple words, each lesson = a few small games ----------
// Every album card of an English mission is a lesson. Finishing all the games of the lesson earns
// its sticker (or one step of it, for the later cards that need 2 rounds).

const { getEnglishLesson, openEnglishLesson } = createEnglish({
  getActiveChild,
  getActiveMission,
  here,
  openBookModal,
  run,
});

// ---------- QR code + "install to home screen" (PWA) ----------

createInstall();

if ("serviceWorker" in navigator && window.isSecureContext) {
  const registerWorker = () =>
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* offline support is a bonus; the site works without it */
    });
  if (document.readyState === "complete") registerWorker();
  else window.addEventListener("load", registerWorker, { once: true });
}

// For automated tests only: a test page sets APP_CONFIG.exposeDataModel to read the live state.
// The live site never does. (The data-model functions themselves are importable modules now.)
if (APP_CONFIG.exposeDataModel === true) {
  window.__familyModel = {
    getFamily: () => family,
    familyId: () => (sync.ref ? sync.ref.id : null),
    cloud: sync.debugState(),
  };
}

// Boot app
readInviteFromUrl();
document.getElementById("auth-invite-note").hidden = !getPendingJoin();
initFirebaseApp();
// content/ exists but did not load: say so (the stories and lessons would otherwise just be missing)
if (CONTENT_ERROR) showToast("יש שגיאה בקבצי התוכן (content/) — הסיפורים והשיעורים לא נטענו");
