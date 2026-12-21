// Service worker: lets the site be installed as a home-screen app and open even without internet.
// Always tries the network first, so a new version shows up right away; falls back to the last
// saved copy only when offline. Firebase's own /__/ URLs (sign-in, SDK) and other sites
// (Google sign-in, Firestore, fonts) are never touched.
const CACHE = "haken-v10";
// Every module of src/ is listed (tests/invariants/site-files.test.js checks it): an installed app
// must open offline with all of them.
const CORE = [
  "/",
  "/index.html",
  "/styles.css",
  "/qr.js",
  "/src/config.js",
  "/src/content.js",
  "/src/domain/awards.js",
  "/src/domain/dates.js",
  "/src/domain/english.js",
  "/src/domain/family.js",
  "/src/domain/invite.js",
  "/src/domain/limits.js",
  "/src/domain/mission-types.js",
  "/src/domain/mission.js",
  "/src/domain/progression.js",
  "/src/domain/random.js",
  "/src/domain/rewards.js",
  "/src/domain/sanitize.js",
  "/src/domain/stories.js",
  "/src/domain/today.js",
  "/src/domain/words.js",
  "/src/features/album.js",
  "/src/features/auth-screen.js",
  "/src/features/celebrate.js",
  "/src/features/english.js",
  "/src/features/family/join-flow.js",
  "/src/features/family/sharing.js",
  "/src/features/family/upgrade-flow.js",
  "/src/features/family/workspace.js",
  "/src/features/feedback.js",
  "/src/features/flash.js",
  "/src/features/games.js",
  "/src/features/install.js",
  "/src/features/math.js",
  "/src/features/rewards.js",
  "/src/features/settings.js",
  "/src/features/shell.js",
  "/src/features/stories.js",
  "/src/features/today.js",
  "/src/features/words.js",
  "/src/main.js",
  "/src/load-site-files.js",
  "/src/state/commands.js",
  "/src/state/store.js",
  "/src/stickers/catalog.js",
  "/src/stickers/render.js",
  "/src/storage/auth.js",
  "/src/storage/device.js",
  "/src/storage/family-tree.js",
  "/src/storage/firestore-mapping.js",
  "/src/storage/firestore.js",
  "/src/storage/local.js",
  "/src/storage/membership.js",
  "/src/storage/migration.js",
  "/src/ui/confetti.js",
  "/src/ui/dialogs.js",
  "/src/ui/dom.js",
  "/src/ui/format.js",
  "/src/ui/modal.js",
  "/src/ui/nav.js",
  "/src/ui/share.js",
  "/src/ui/toast.js",
  "/content.example/config.js",
  "/content.example/english/lessons.js",
  "/content.example/english/letters.js",
  "/content.example/english/words.js",
  "/content.example/games/gender.js",
  "/content.example/games/opposites.js",
  "/content.example/games/wordpic.js",
  "/content.example/index.js",
  "/content.example/stories/sample-cat.js",
  // The private content/ files are saved when first loaded; its index and settings right away
  "/content/index.js",
  "/content/config.js",
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => Promise.all(CORE.map((url) => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/__/")) return;

  event.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        // Saved under the address without its query, so an invite link's code (?join=…) is never stored
        if (res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(new Request(url.origin + url.pathname), copy));
        }
        return res;
      })
      .catch(() =>
        caches
          .match(req, { ignoreSearch: true })
          .then((hit) => hit || (req.mode === "navigate" ? caches.match("/index.html") : null))
          .then((hit) => hit || Response.error())
      )
  );
});
