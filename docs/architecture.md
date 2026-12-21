# Architecture

Status: **phase 1, design only.** No application code has moved yet.
Written on 2026-12-20 against `app.js` as it was **before** the Firestore data-model change
(3,921 lines). Line numbers below refer to that version and are only a guide: the data-model
work changes `app.js` next.

The storage design (§3.5, §3.6) and the security invariants (§7) were checked against
`docs/data-model.md` (schema version 3) and the new `firestore.rules`, as written on 2026-12-20 at
23:54. The data-model work's own `app.js` changes were not on disk yet.

Related: `docs/data-model.md` (Firestore layout, owned by the data-model work),
`.claude/security-review.md` (local only, not in git).

---

## 1. Summary

- **Today:** one 3,900-line IIFE. One mutable `family` object is changed in place from about 56
  places. Every change calls `saveFamily()`, which writes localStorage, re-renders all 11 screen
  regions and pushes the whole family document to Firestore.
- **Target:** native ES modules with no build step, in five layers. Dependencies point inwards only:
  - **domain**: pure rules and data shapes, unit-tested with Node
  - **state**: a small store with named commands, replacing mutate-then-`saveFamily()`
  - **storage**: one repository interface, with a local and a Firestore implementation
  - **features**: one UI module per screen area
  - **ui**: shared helpers for modals and history, toasts, and HTML that is escaped by default

  `src/main.js` wires them together.
- **Storage** follows the data-model work's schema v3, with these pieces:
  - documents for the family, its children and its missions
  - `familyToDocs`, `diffDocs` and `familyFromDocs`
  - targeted batched writes
  - membership written only by explicit operations

  Those functions become one pure, tested mapping module. The listener and migration code moves
  behind a repository interface (§3.6).
- **Path:** ten steps (S0–S9), each shippable on its own. They start after the data-model change has
  landed. The first steps only move pure code into modules and add tests, so they carry little risk.
  The sync and auth code moves in one dedicated step (S4), with a two-account test on the live site.
- **Already in place:** `npm test` runs a zero-dependency suite that guards the parts a refactor
  could break silently: the content and config contracts, the CSP, the DOM-id lookups and the
  layering rules (§5).

---

## 2. The current code

### 2.1 What `app.js` contains

| Lines | Responsibility | Target home |
| --- | --- | --- |
| 1–72 | Storage keys, `APP_CONFIG`, `MISSION_TYPES` | `src/config.js`, `domain/mission-types.js`, `storage/device.js` |
| 74–395 | Sticker shapes and 16-sticker catalog (SVG art as data) | `stickers/catalog.js` |
| 397–412 | Quick feedback tags, reading `window.APP_CONTENT` | `domain/mission-types.js`, `src/content.js` |
| 414–481 | Local date, step progression (difficulty, units, rarity), labels, default tiers | `domain/progression.js`, `domain/mission.js` |
| 483–495, 573–587 | Firestore page conversion (`{lines: [...]}` ⇄ `[...]`) | `storage/firestore-mapping.js` |
| 497–571 | Sanitizers and normalizers for tiers, redemptions, words and stories | `domain/sanitize.js`, `domain/*.js` |
| 589–820 | Built-in story merge, `createMission`, `normalizeItem`, legacy v1 import, `createDefaultFamily`, `normalizeFamily` | `domain/family.js`, `domain/mission.js`, `domain/stories.js` |
| 822–849 | Device UI selection, local family load | `storage/device.js`, `storage/local.js` |
| 851–898 | **35 module-level `let`s** (14 declared here), active child and mission selectors, `saveFamily` | `state/store.js`, `state/selectors.js` |
| 900–965, 1217–1253 | Firebase init, auth state, login and logout, clearing device data | `storage/auth.js`, `features/auth-screen/` |
| 967–1215 | Invite URL parsing, joining, membership query, choosing a family, creating one, snapshot listener, removal detection, whole-doc push | `domain/invite.js`, `storage/membership.js`, `storage/firestore.js`, `features/family/join-flow.js` |
| 1255–1330 | Hand-drawn sticker SVG renderer | `stickers/render.js` (pure) |
| 1332–1365 | Metrics: tokens and the daily cap | `domain/rewards.js` |
| 1367–1385 | `escapeHtml`, `formatDateHe`, `cleanWordToken` | `ui/dom.js`, `ui/format.js`, `domain/words.js` |
| 1387–1829 | `renderAll` plus shell, album, rewards, hard-words and feedback renderers (with their click handlers that mutate data) | `features/shell`, `album`, `rewards`, `words`, `feedback` |
| 1831–2024 | Invite card, members, family switcher, sync dot | `features/family/`, `features/shell/` |
| 2026–2144 | Tabs, history and back-button state machine, open/close modal, injected back buttons | `ui/nav.js`, `ui/modal.js` |
| 2146–2298 | Item editor modal: sticker picker, effort counter, daily-limit warning | `features/album/editor.js` |
| 2300–2381 | Settings modal, confetti, toast | `features/settings/`, `ui/confetti.js`, `ui/toast.js` |
| 2383–2727 | Event wiring and form handlers: add child or mission, save item, hard word, settings, delete, redeem, export and import | the owning features + `state/commands.js` |
| 2729–3024 | Story library, reader, story editor (including the story-finish award) | `features/stories/`, `features/reader/` |
| 3026–3105 | Reading mini-games | `features/games/` |
| 3107–3158 | Clear all data, `closeAllModals` | `features/family/`, `ui/modal.js` |
| 3160–3390 | Flash-letter game ("אות קופצת") | `domain/flash.js` (generator), `features/flash/` |
| 3392–3788 | English lessons: lesson plan, speech, 7 stage types, award | `domain/english.js`, `features/english/` |
| 3790–3915 | Site QR, PWA install, share, service-worker registration | `features/install/` |
| 3917–3920 | Boot | `src/main.js` |

By size, about 400 lines are pure domain logic, 400 are pure data or SVG, 350 are storage and
sync, and about 2,700 are UI with domain mutations and persistence mixed in.

### 2.2 Hidden coupling

1. **One global mutable `family`.** It is mutated in place about 56 times, and reassigned in five places:
   the snapshot handler, new family, sign-out, import and clear. Click handlers capture `mission` or `child`
   objects at render time. A snapshot that arrives between render and click leaves them pointing at a
   replaced object.
2. **`saveFamily()` does four jobs.** It stamps the time, writes localStorage, re-renders everything and
   pushes to the cloud. It is called from 24 places. Every edit renders twice: once locally, and once when
   the latency-compensated snapshot echoes back. The push is a whole-document `set()`, so the last
   parent to save overwrites the other's concurrent change. Data-model v3 replaces the push with
   targeted per-entry writes, but `saveFamily()` keeps its other three jobs.
3. **`renderAll()` re-renders 11 regions on every change.** It also navigates (it calls `switchTab` when
   a mission has no story tabs) and regenerates the invite QR.
4. **Render, domain and persistence share one closure.** Render functions set `innerHTML` (36 places), then
   re-bind listeners (97 `addEventListener` calls). The listeners mutate the family and call `saveFamily`.
5. **DOM ids are the real interface between `index.html` and `app.js`.** There are 214 `getElementById` calls
   on 156 ids. Some ids exist only inside generated HTML, such as `create-invite-btn`, `game-next-btn` and
   `flash-card`. A missing id fails only when someone clicks. `tests/invariants/dom-ids.test.js` now
   checks this statically.
6. **The sync layer calls the UI.** `connectUserFamilyWorkspace` shows `confirm()` for joining and toasts.
   It renders the sync dot and toggles the auth screens. It cannot be tested or reused without a DOM.
7. **Domain normalization reads globals.** `normalizeFamily` reads `DEFAULT_STORIES` (content) and
   `STICKER_CATALOG.length`. As a side effect, the full text of every built-in story is copied into the
   stored family on every save.
8. **Selection has two sources of truth.** One is per device (`uiSelection`). The other is shared
   (`family.activeChildId`, `child.activeMissionId`). Delete-mission writes both. Data-model v3 makes
   selection device-only, which resolves this.
9. **Declaration order matters.** `SITE_URL` is a `const` declared at line 3791 but read by
   `renderInviteCard`. This works only because the first render happens after the whole IIFE has run.
   Moving code around without knowing this throws a TDZ error.
10. **Global keyboard handlers read the DOM to decide what to do.** Escape and the flash game's Space key
    check `.modal-backdrop:not([hidden])` and `currentTab`. Tabs and modals share one history state
    machine with an `ignorePops` counter.
11. **The clock and randomness are called directly inside rules.** Examples are `getTodayLocalIso()`,
    `Date.now()` and `Math.random()`, so the daily limit and the generators cannot be tested deterministically.
12. **Hard words point to a story by its title** (`w.source === story.title`), not by id. Renaming a
    story detaches its words.
13. **Mission-type behavior is spread out.** `MISSION_TYPES[...]` lookups and checks like
    `mission.type === "english"` or `"reading"` appear in render code, click routing and the reader. The
    reader even renames placeholder titles that start with `"ספרון "`.

### 2.3 Duplicated logic

| What | Where | Note |
| --- | --- | --- |
| Award a unit and apply the daily limit | book form (~2506), story finish (~2919), English (~3717) | Three different rules; see §2.4, item 1 |
| Celebration toast for gold, silver or a new token | the same three places | |
| Sticker index fallback `typeof stickerIndex === "number" ? … : id - 1` | album grid, feedback feed, English finish, book modal | |
| `MISSION_TYPES[type] \|\| MISSION_TYPES.custom` | 6 places | |
| Mission field limits | `createMission` (item count 4–24), `normalizeFamily` (no bound), settings submit | Bounds disagree; the daily limit has no upper bound |
| Rarity recompute | settings submit, `createMission`, `normalizeItem` | |
| Hard-word add or update | manual form, reader toggle | Different id schemes; `hw_${Date.now()}` can collide |
| Difficulty labels | `getDifficultyLabel`, the story editor's `levelMap` | Two tables |
| "Has feedback" check | album card, feedback feed, `isFamilyUntouched` | |
| Replace content but keep membership and invite | import, clear all | One security invariant written twice |
| `${prefix}_${Date.now()}` ids | 6 places | |
| Copy with a `prompt()` fallback, share sheet, blob download | 2 each | |
| Item lookup by id, story lookup by id | 5 and 4 places | |

### 2.4 Findings to fix during phase 2

Found while mapping. None of these is fixed in phase 1.

1. **The award rule differs across the three paths.** The user decided the single rule on 2026-12-21
   (§9, item 1); step S6 implements it.
   - Marking a card by hand counts the limit on the chosen date and has a parent-override checkbox. Only
     completing the sticker is blocked.
   - Finishing a story checks *today* via `isDailyCapped`. When capped, it records no partial progress at
     all, and there is no override.
   - An English lesson records partial progress even when capped. Only completion is blocked, and an
     override button is offered.
2. **The English "which letter does it start with?" stage accepts a wrong answer.** It shows the example
   word without its first letter. In the private content, X's example word is "box", so it shows "_ox" and
   accepts X. The content contract test reports this as a known issue (TODO). Fix: skip letters whose
   example word does not start with them in that stage.
3. **An English "words" lesson with no word of 4 letters or fewer crashes the build stage**
   (`[...undefined]`). The current content is fine; the contract test now guards it.
4. **Ids from `Date.now()` alone can collide** when two things are created in the same millisecond, for
   example the manual hard word. Use one `newId(prefix)` with a random suffix.
5. **The `SITE_URL` declaration-order hazard** (§2.2, item 9).
6. **Built-in story text is stored in every family** (§2.2, item 7). **Resolved by data-model v3:**
   missions store `storyProgress` by story id, plus `customStories`.

---

## 3. Target architecture

### 3.1 Layers and folders

```
index.html              markup only; classic globals first, then ONE module script
src/
  main.js               composition root: config, content, storage, store, features, boot
  config.js             window.APP_CONFIG → validated, frozen AppConfig
  content.js            window.APP_CONTENT → validated, frozen Content (bad entries dropped + warned)
  domain/               PURE. No window/document/localStorage/firebase. Unit-tested in Node.
    limits.js           every number firestore.rules enforces (members, children, missions, map sizes, string lengths, invite)
    mission-types.js    MISSION_TYPES, missionMeta(type) with the custom fallback, QUICK_TAGS, AUTHORS
    sanitize.js         clampInt, cleanStr, asObj
    progression.js      stepProgression(step, total, perToken), difficultyLabel(level)
    family.js           createFamily, normalizeFamily, fromLegacyV1, isUntouched, replaceContentKeepMembership
    mission.js          createMission, normalizeMission, normalizeItem, recomputeRarity, stickerIndexOf
    rewards.js          missionMetrics, stickersOnDate, isDailyCapped, canRedeem
    awards.js           the ONE rule for "a unit of work was done" (card, story, English)
    words.js            cleanWordToken, hard words: add / toggle / master / remove
    stories.js          storyLibrary(mission, content) = built-in + customStories joined with storyProgress; recordRead
    invite.js           newInviteCode(rng), inviteExpiry(now), parseJoinParam, inviteLink, member guards
    english.js          lessonFor(itemId, content), stagesFor(lesson), entry(key, kind)
    flash.js            syllables(settings, rng), wordBank(texts, settings)
    random.js           shuffle(arr, rng), pick(arr, rng), seeded(n)
    ids.js              newId(prefix, ctx)
  stickers/
    catalog.js          STICKER_SHAPES, STICKER_CATALOG (data)
    render.js           stickerSvg(index, medium, rarity, locked) → string (pure)
  state/
    store.js            createStore(): getState, subscribe, dispatch, replaceFamily
    commands.js         named commands: (draft, payload, ctx) → result
    selectors.js        activeChild, activeMission, metrics
  storage/
    repository.js       interfaces (JSDoc) + factory: local or cloud
    local.js            LocalFamilyRepository (localStorage, legacy v1 import)
    firestore.js        FirestoreFamilyRepository (compat SDK: 2 + N listeners, rebuild gating, shadow, batches)
    firestore-mapping.js  PURE: familyToDocs, familyFromDocs, diffDocs (schema v3, docs/data-model.md)
    migration.js        schema v2 → v3 upgrade: backup, transaction, verify (runMigration)
    membership.js       my families, create, join with invite, leave, remove, invite create/cancel, delete own untouched
    auth.js             Google sign-in (popup → redirect fallback), sign-out, onChange
    device.js           EVERY localStorage key in one list, clearDevice(), small prefs (flash settings, install banner)
  ui/
    dom.js              byId (throws if missing), html`` (escapes by default), raw(), delegate()
    nav.js              tabs + history state (phone back gesture)
    modal.js            open / close / closeAll, Escape, injected back buttons
    toast.js  confetti.js  dialogs.js (confirm/prompt)  share.js (clipboard, share sheet, download)  format.js
  features/             one folder per screen area; each exports create(ctx) → { render(state) }
    auth-screen/  shell/  album/  rewards/  feedback/  words/  stories/  reader/  games/
    flash/  english/  settings/  family/  install/
    celebrate.js        domain events → toast + confetti (one place for the gold/silver/token messages)
qr.js                   stays a classic global (QRMini) for now
content/, content.example/, config.js   unchanged contracts (§6)
tests/                  §5
```

### 3.2 Dependency rules

```
            features/*  ──►  ui/*
               │   │
               │   └──────►  state/*  ──►  domain/*  ◄──  stickers/*
               │                 │            ▲
               ▼                 ▼            │
          (services passed   storage/*  ──────┘   (mapping and normalizing use domain)
           in through ctx)
main.js wires everything; it is the only file that knows every layer.
```

- `domain/` and `stickers/` import only from `domain/` and `stickers/`. They touch no browser global, no
  clock and no randomness: `today`, `now`, `rng` and `content` are passed in. The same applies to
  `storage/*-mapping.js`. `tests/invariants/layering.test.js` enforces this once `src/` exists.
- Features never import `storage/`. They dispatch commands, or call the services they are given:
  `membership`, `auth` and `prefs`.
- Only `storage/*` touches `window.firebase`. Only `storage/device.js` and `storage/local.js` touch
  `localStorage`.
- Only `ui/dom.js` turns strings into markup (§7, invariant 2).

### 3.3 Domain model (in-memory aggregate)

The app keeps working on **one tree per family**, while storage splits it into the schema-v3 documents.
Data-model v3 works the same way ("the app still keeps the whole family in memory"). Stored field names
stay as they are for compatibility. Domain functions use clearer names, for example `isDone(item)` for
the legacy `read` flag, and `item` instead of `book`.

```
Family    { id, schemaVersion: 3, ownerUid, memberEmails[1..10], invite?{code, expiresAt}, joinCode?,
            children: Child[≤20] (order = childIds), createdAt, lastUpdated, migration? }
Child     { id, name, avatar, missions: Mission[1..20] (order = missionIds) }
Mission   { id, type: reading|math|english|sport|habit|custom, title, icon, stickersPerToken 1–24,
            dailyStickerLimit 0–50 (0 = none), albumArtStyle: mixed|watercolor|pencil,
            prizeTiers: Tier[3], items: AlbumItem[4..24] (rules allow 1–24),
            redeemedHistory: Redemption[≤200], difficultWords: HardWord[≤500],
            storyProgress: { [storyId]: { readCount, lastReadDate } } (≤200), customStories: Story[≤30] }
AlbumItem { id = step 1..N, title, read (= done), readDate (local YYYY-MM-DD), difficulty 1–3,
            requiredUnits, completedUnits, rarity: normal|silver|gold, stickerIndex, stickerMedium,
            feedbackAuthor, feedbackText, feedbackTags[], updatedAt }
Device    { activeChildId, missionsByChild }   never stored in Firestore (v3: selection is per device)
```

A mission's story library is not stored as such. `domain/stories.js` builds it as the built-in stories
(from content) plus `customStories`, each joined with its `storyProgress` entry. The exact in-memory
names of the v3 fields are taken from the data-model work's `app.js` change when it lands. The names
above follow `docs/data-model.md`.

Each rule lives in exactly one function:

- **Progression** (`stepProgression`). With `ratio = step / N`: above 0.68 the step is difficulty 3 and needs
  2 units; above 0.32 it is difficulty 2. The last step is gold, and every `perToken`-th step is silver.
- **Tokens** (`missionMetrics`). Earned = ⌊done ÷ perToken⌋, spent = the sum of redemption costs, and
  saved = earned − spent (never below 0). A prize can be redeemed only if its cost ≤ saved.
- **Daily limit** (`stickersOnDate`, `isDailyCapped`). The stickers on date D are the items with
  `readDate == D`. A mission is capped when its limit is above 0 and that count ≥ the limit. A parent
  override bypasses this.
- **Awards** (`awards.js`). One function takes the item, the source (card, story or English), the
  date and the override flag. It returns `{status: earned | progress | limit | again, events}`. The status
  set is the one `awardEnglishLesson` already returns; it is the model to follow. The rule is the
  user's decision of 2026-12-21:
  - Every unit of work counts as progress, even after the daily limit is reached.
  - The limit holds back only the unit that would **complete** a sticker. That case returns
    `limit`, with an encouraging "the sticker waits for tomorrow" message.
  - A parent override completes it today, on the card, the story and the English lesson alike.
  - The limit is counted for the date the work was done: today for a story or an English lesson, and the
    chosen date for a card marked by hand.
- **Structure.** A family always has at least one child, and a child at least one mission (the rules require
  `missionIds` to have 1–20 entries). Limits come from `domain/limits.js`, the same numbers the rules
  enforce.
- **Membership.** Members can only remove e-mails. Joining adds only one's own e-mail, with a valid
  invite. At least one member always remains.

This section is aligned with `docs/data-model.md` (schema v3). The in-memory field names are confirmed
against the data-model work's `app.js` change when it lands (§3.6).

### 3.4 State: a store with explicit commands

```js
const store = createStore({
  family,                                                    // the aggregate above
  session: { user: null, familyId: null, sync: "local", myFamilies: [],
             mode: "normal" },                               // "normal" | "needs-upgrade" | "newer-version" (schemaVersion 2 / >3)
  ui: { selection: { activeChildId, missionsByChild } },     // per device, never synced
});

const result = store.dispatch(commands.completeUnit, { childId, missionId, itemId, source: "story" });
// result: { status: "earned", events: [{ type: "sticker-earned", rarity: "silver", newToken: true }] }
```

`dispatch(command, payload)`:
1. `draft = structuredClone(state.family)`. Commands mutate the draft, so today's code moves into
   commands almost unchanged.
2. `result = command(draft, payload, ctx)`, with `ctx = { today, now, newId, rng, content }` injected.
   In tests, `ctx` is fixed.
3. If the command rejected (`result.rejected`, for example over the daily limit), nothing changes.
   When `session.mode` is not `"normal"`, every command is rejected: the family is read-only until it
   is upgraded, or until the page reloads.
4. Otherwise `state.family = draft`, subscribers render, and the persistence subscriber calls
   `repository.save(draft)`. The cloud repository diffs against its own server shadow (§3.5). Sync status
   flows back into `session.sync`.
5. `result.events` go to `features/celebrate.js`, which shows the toast and confetti.

There are about 20 **content** commands, which replace most of today's 24 `saveFamily()` call sites:
- children and missions: `addChild`, `updateChild`, `deleteChild`, `addMission`, `updateMissionSettings`, `deleteMission`, `setArtStyle`
- items and awards: `saveItem`, `completeUnit`
- rewards: `redeemPrize`, `undoRedeem`
- hard words: `addHardWord`, `toggleHardWord`, `setWordMastered`, `removeHardWord`
- stories: `addStory`, `recordStoryRead`
- whole family: `importBackup`, `clearAll`

**Membership is not a command.** Creating or cancelling an invite, joining, removing a parent and
leaving are explicit, targeted writes through `MembershipService` (§3.5). They follow data-model v3's
rule that "content sync never touches" membership fields. The changed root document then arrives back
through the snapshot like any remote change.

Selecting a child or a mission is a **UI action**. It is saved to the device and never pushed.

Remote updates arrive through `store.replaceFamily(family, { source: "remote" })`. When the new family
equals the current one, which is the echo of our own write, nothing re-renders.

Feature-local transient state stays inside its feature module, not in the store. Examples are the reader
page, the game index, English lesson progress and the editor draft.

### 3.5 Storage and sync

```js
/** @typedef {Object} FamilyRepository
 * @property {"local"|"cloud"} kind
 * @property {(familyId?: string) => Promise<void>} open
 * @property {(onFamily: (f: Family, info: { mode: "normal"|"needs-upgrade"|"newer-version" }) => void,
 *             onError: (e: StorageError) => void) => () => void} subscribe
 * @property {(next: Family) => Promise<void>} save   // writes only what changed (cloud: diff against the server shadow)
 * @property {() => void} close
 */
/** @typedef {{ code: "permission-denied"|"unavailable"|"removed"|"unknown", cause?: unknown }} StorageError */
```

- **LocalFamilyRepository.** `save` writes the whole family to `family_missions_hub_v2`. `subscribe` emits
  once on open, always with `mode: "normal"`. The legacy v1 import lives here.
- **FirestoreFamilyRepository.** This is the data-model work's sync code behind the interface (§3.6):
  - `open` runs `connectFamilyListeners`: **2 + N listeners**, one for the family document, one for
    `children`, and one for each child's `missions`.
  - It rebuilds through `familyFromDocs` only once the pieces agree, with a 4 s fallback. It normalizes
    the result and emits it, together with the `schemaVersion` mode.
  - The first emit waits for the first consistent rebuild. The loading screen depends on this
    (security invariant 7).
  - `save(next)` calls `familyToDocs(next)` and `diffDocs(shadow, docs)`. It sends only the
    differences, using `FieldPath` updates of map entries, and cuts batches at 450 operations or
    8 children.
  - It also mirrors the family to localStorage, as today.
- **MigrationService** (cloud only): `upgrade(familyId)` is `runMigration`:
  1. Download the backup file.
  2. Run one transaction that writes the `legacy/v2` archive, every child and mission document, and
     `schemaVersion: 3`.
  3. Verify by reading back and comparing, then remove the old fields.

  The "upgrade now?" confirmation and the backup download belong to the UI
  (`features/family/upgrade-flow.js`), not to the service.
- **MembershipService** (cloud only; `null` in local mode, so features show the "sign in" note instead of
  `if (!currentUser || !familyDocRef)`). These are the **only** writes to membership fields
  (`memberEmails`, `invite`, `joinCode`), and they target exactly those fields:
  - `listMyFamilies(email)`
  - `ensureFamily(user, seed)`: creates a v3 family document with only `[own e-mail]`, plus its first
    child and mission in the same batch. It tries `doc(uid)` first, then falls back to an auto id.
  - `join(familyId, code, email)`: `arrayUnion` of one's own e-mail, plus `joinCode`, plus deleting the invite
  - `leave(familyId, email)`, `removeMember(familyId, email)`
  - `createInvite` / `cancelInvite`
  - `deleteIfUntouched(familyId, uid)`: deletes child and mission documents in the same batch as the
    family document
- **AuthService:** `onChange(cb)`, `signIn()` (a popup, falling back to a redirect), `signOut()`,
  `redirectError()`.
- **device.js:** every localStorage key in one list:
  - `family_missions_hub_v2`, `family_missions_ui_sel_v1`
  - `family_preferred_id`, `family_pending_join`
  - `flash_letters_settings`, `install_banner_dismissed`
  - the legacy key

  `clearDevice()` cannot forget a key that is added later.
- **Errors and status are data, not UI.** The repository reports `StorageError`s and the mode. The store
  sets `session.sync` and `session.mode`. The family feature reacts:
  - `removed`: reconnect and show a toast
  - `needs-upgrade`: offer the upgrade
  - `newer-version`: ask to reload

  The "join this family?" confirmation moves out of the sync code into `features/family/join-flow.js`.

### 3.6 How this fits the data-model work

The data-model work owns the **stored layout**: Firestore paths, which fields live in which document,
`firestore.rules`, versioning, and the v2 → v3 migration. This architecture owns the **in-memory
aggregate**, the **store**, and the **repository interface**. The two fit because data-model v3
already keeps the whole family in memory and turns it into documents in a few named functions. Phase 2
lifts those functions into modules **verbatim first** (step S4), then puts them behind the interface:

| Data-model v3 piece (in `app.js` after that change) | Target module | Pure? |
| --- | --- | --- |
| `familyToDocs`, `familyFromDocs`, `diffDocs`, the `{lines}` page conversion, map ⇄ list with `order` | `storage/firestore-mapping.js` | yes, unit-tested |
| `connectFamilyListeners`, rebuild gating, the shadow, batching (450 ops, 8 children), `FieldPath` | `storage/firestore.js` | no |
| `runMigration` (backup, transaction, verify) | `storage/migration.js` + `features/family/upgrade-flow.js` | no |
| Invite, join, leave, remove: targeted writes | `storage/membership.js` | no |
| `schemaVersion` modes (2, 3, >3) | `session.mode` in the store; banners in `features/family/` | n/a |
| Device-only selection (`activeChildId`, `activeMissionId`) | `storage/device.js` + `ui.selection` | n/a |
| `normalizeFamily`, which still reads the v2, v1 and backup shapes | `domain/family.js` | yes |

Paths and the entities they hold:

| Path | In memory |
| --- | --- |
| `families/{id}` | the Family root: `memberEmails`, `ownerUid`, `invite`, `joinCode`, `childIds` (the order of `children`), `schemaVersion`, `migration`, timestamps |
| `families/{id}/children/{childId}` | a Child: `name`, `avatar`, `missionIds` (the order of `missions`) |
| `families/{id}/children/{childId}/missions/{missionId}` | a Mission: settings, `items` (a map keyed by step → `AlbumItem[]`), `redemptions` and `words` (maps with `order` → lists), `storyProgress`, `customStories` (pages stored as `{lines}`) |
| `families/{id}/legacy/v2` | not loaded in normal use: the migration archive, read only to verify |

Store, domain and features do not know the layout. A future schema v4 changes only the mapping, the
listener wiring and the migration, following the same one-way version pattern.

Checked against `docs/data-model.md`:
- **Bounded writes.** Every content command touches a bounded set of documents: one mission, one child,
  or the root's `childIds` / `missionIds` via `arrayUnion` / `arrayRemove`.
- **Import and clear-all** can produce many operations. They go through the same diff, split into batches.
- **Membership is never part of a content diff.** The S4 mapping tests assert that `diffDocs` never
  emits `memberEmails`, `invite`, `joinCode` or `ownerUid`.

Suggestions to the data-model work (also in the shared session notes):
- Storing built-in story text per family: **done in v3**.
- Keeping the mapping pure and separate from the Firebase calls: **done in v3**, by the named functions.
- Linking hard words to a story **id** rather than its title (`words[].source`): still open, and small.
- The child-name limit is 1–60 in `docs/data-model.md` but 1–100 in `firestore.rules`. `domain/limits.js`
  will use the stricter value unless told otherwise.

Still to check when the data-model work's `app.js` change lands:
- the exact in-memory field names (§3.3)
- where the shadow lives
- that the S4 move is verbatim

### 3.7 UI: features and shared helpers

```js
// features/rewards/index.js: ids this feature owns: tab-rewards, prize-tiers-grid, redeemed-history-list, …
export function createRewards({ store, ui, nav }) {
  const root = ui.byId("tab-rewards");                    // throws at boot if missing, not at click time
  ui.delegate(root, "click", "[data-undo-redeem]", (btn) =>
    store.dispatch(commands.undoRedeem, { id: btn.dataset.undoRedeem }));
  return {
    render(state) {
      const m = selectors.metrics(state);
      ui.byId("prize-tiers-grid").innerHTML = ui.html`${selectors.activeMission(state).prizeTiers.map(
        (t) => ui.html`<h3 class="tier-title">${t.title}</h3>`)}`;          // escaped automatically
    },
  };
}
```

- **`html` tagged template.** Every `${}` is escaped unless it is a nested `html` result or wrapped in
  `raw()`. `raw()` is reserved for markup our own code builds from constants: the sticker SVG and the QR SVG.
  Escaping becomes the default, instead of today's 55 manual `escapeHtml` calls, where one forgotten call
  is an XSS.
- **Event delegation, bound once at mount.** There is no re-binding after each `innerHTML`.
- **Rendering.** The store subscription calls every feature's `render(state)`, the same total work as
  today's `renderAll`. Skipping unchanged features can come later and is not needed now.
- **Navigation** belongs to `ui/nav.js`. Hiding the story tabs for non-reading missions becomes a nav
  rule, not a side effect of rendering.
- **`ui/dialogs.js`** wraps `confirm` and `prompt`. They can later become in-app dialogs without touching
  features.

### 3.8 Boot sequence (in `src/main.js`)

1. Read config and content (validated), and device prefs.
2. Read and strip `?join=`, and store the pending join (security invariant 5).
3. Create the store from the device copy, then mount every feature, binding listeners once.
4. If Firebase is present, `auth.onChange` takes over:
   - **No user:** show the login screen.
   - **User:**
     1. Clear the device copy if it belongs to another account.
     2. Show the loading screen.
     3. `membership.listMyFamilies`, then the join flow (with its confirmation), then choose the family.
     4. `repository.open`, and wait for the first consistent rebuild, with a 12 s fallback.
     5. Show the app. If the mode is `needs-upgrade` or `newer-version`, it is read-only, with the
        upgrade offer or the reload prompt.
5. If Firebase is absent: use the local repository and show the app.
6. Register the service worker and refresh the install UI.

---

## 4. Module system: native ES modules, no build step

**Decision:** browser-native ES modules (`import`/`export`), no bundler, no transpiler, no framework.

Why:
- **It is already a static site** on Firebase Hosting, with no build step. Modules keep it that way: the
  files in the repo are the files served, and debugging shows the real source.
- **Load cost is fine.** A few dozen small files over HTTP/2. `firebase.json` already sends
  `Cache-Control: no-cache` for `*.js`, so updates revalidate by ETag and show up immediately.
- **The CSP needs no change.** `script-src 'self'` already allows same-origin module scripts. No inline
  script or inline import map is needed; an inline one would need a CSP hash.
- **Node runs the same files** (`"type": "module"` in `package.json`), so the pure layers are tested as
  they ship.
- **Browser support:** module support is older than features the code already depends on (`?.`, `??`,
  `replaceAll`), so no supported device is lost.

Mechanics:
- **Script tag.** `<script type="module" src="/src/main.js"></script>` goes after the classic `defer`
  scripts. Module scripts are deferred too and run in document order after them. So `window.firebase`,
  `APP_CONFIG`, `APP_CONTENT` and `QRMini` exist when `main.js` starts.
- **Imports** are relative, with explicit `.js` extensions. No bare specifiers, no import maps, no
  `eval`-like code.
- **Strict mode.** Modules run in strict mode, and `app.js` was written as sloppy script. Step S1
  verifies it runs unchanged as a module before anything moves.
- **Service worker.** Network-first, with runtime caching of every same-origin GET, so modules are cached
  after one online visit. The step that adds modules also updates `CORE` and bumps `CACHE`.
- **Hosting.** Add `package.json` and `tests/**` to the hosting `ignore` list. `docs/*.md` is already
  covered by `**/*.md`.
- **Firebase SDK.** It stays the compat build from `/__/firebase/10.12.2/`, as classic globals, wrapped by
  `storage/*`. Moving to the modular SDK later is possible but out of scope.
- **Types.** JSDoc typedefs, plus optional `// @ts-check`, give editor type checking with no dependency.

Rejected:
- **A bundler** (Vite, esbuild): it brings a build step, a deploy artifact and `node_modules`. It is only
  worth it if TypeScript or npm UI libraries are added.
- **A framework** (React, Lit, Preact): every renderer would be rewritten. The problem is structure, not
  rendering speed.
- **A global namespace over classic scripts** (`window.App.x`): it stays order-dependent and cannot be
  imported by Node.

---

## 5. Tests

- **Runner:** `node:test` with `node:assert/strict`, Node 20 or later (this machine has 26). **No dependencies.**
  `package.json` exists only for `npm test` and `"type": "module"`.
- **Run:** `npm test`, which is `node --test "tests/**/*.test.js"`.
- **Layout** mirrors `src/`:

```
tests/
  helpers/project.js          paths, file reading, runClassicScript() for config/content files
  contracts/content.test.js   content + config contracts (§6)                         ← exists
  invariants/security.test.js CSP, no inline scripts/handlers/eval, default-deny rules, SW keys  ← exists
  invariants/dom-ids.test.js  every id looked up in code exists; no duplicate ids     ← exists
  invariants/layering.test.js pure layers use no browser globals (skips until src/)   ← exists
  domain/<module>.test.js     phase 2: one file per domain module
  stickers/render.test.js     phase 2: characterization of the SVG output
  state/commands.test.js      phase 2: every command with a fixed ctx
  storage/firestore-mapping.test.js  phase 2: round trip, targeted diffDocs, no membership fields
  fixtures/                   synthetic families only: never real names or e-mails (use example.com)
```

- **Result today:** 22 pass, 1 skipped (layering, since `src/` does not exist yet), 1 TODO (the X/"box"
  issue in §2.4, item 2). The exit code is 0.
- **Rules for domain tests:**
  - Use a fixed `ctx` (`today`, `now`, a seeded `rng`): no real clock or randomness.
  - Before reshaping moved code, pin its current output with characterization tests. Examples:
    `normalizeFamily(fixture)`, `stickerSvg(i, medium, rarity)`.
- **Not covered by Node:**
  - DOM flows: covered by the smoke checklist (Appendix A) in the browser preview.
  - Firestore rules: the emulator needs Java and an npm package, so that stays an optional future item
    owned by the data-model work.
- **Optional:** a hosting `"predeploy": ["npm test"]` in `firebase.json`, so a red suite stops a deploy.

---

## 6. Contracts

### 6.1 `content/lessons.js` (private) and `content.example/lessons.js` (public sample)

**Loading.** These are classic scripts, not modules. Each assigns `window.APP_CONTENT = {…}`; an IIFE
that returns the object is fine.
- `index.html` loads the sample first, then the private file.
- When present, the private file **replaces the sample whole**, with no merging.
- When it is missing (a fresh clone), the 404 is expected and the sample stays.

**Shape:**

| Key | Shape |
| --- | --- |
| `DEFAULT_STORIES` | `[{ id, title, emoji, difficulty: 1\|2\|3, level, readCount: 0, lastReadDate: "", pages: string[][] }]` |
| `READING_GAMES` | `{ opposites?, gender?, wordpic?: { prompt, items: [{ q, a, opts: string[] }] } }` with `a` one of `opts` |
| `EN_LETTERS` | `{ "A": { name, sound, w, e, he } }`: one capital per key; `w` is the example word, `e` an emoji |
| `EN_WORDS` | `{ "cat": [emoji, hebrew] }`: lower-case keys |
| `EN_LESSONS` | `[{ kind: "letters"\|"words", title, items: string[] }]` with items as keys of `EN_LETTERS` or `EN_WORDS` |

**Meaning:**
- **A story `id` is permanent.** Schema v3 stores each mission's progress as `storyProgress[storyId]`.
  Renaming an id loses that progress. Ids use 1–60 characters from `[A-Za-z0-9_-]`.
- **Built-in ids never look like `story_<digits>`.** That pattern belongs to stories a family wrote
  itself (`story_${Date.now()}`). The v3 migration uses it to tell the two apart.
- **At most 170 built-in stories.** The rules cap `storyProgress` at 200 entries per mission, and up to 30
  of those can be the family's own stories.
- **Built-in text is read from this file on every load.** v3 stores no copy, so spelling and nikud fixes
  reach every family at once.
- **Length limits.** A title is at most 200 characters, a level 120 and an emoji 24. Longer values are cut
  by the normalizer.
- **Titles.** Today hard words point to a story by its title, so renaming a title detaches its word count
  (§2.4).
- **Lessons by position.** `EN_LESSONS[i]` is the lesson of card *i + 1* in every English mission. Cards
  past the list get seeded review mixes from the 3-letter `EN_WORDS`. Reordering lessons changes what
  existing cards teach, because progress is kept per card.
- **What each English stage needs:**
  - Every `"words"` lesson needs at least one word of 4 letters or fewer, for the build stage.
  - Each letter's example word should start with that letter, for the "starts" stage (§2.4, item 2).

**Trust and privacy:**
- The content is **code**: it runs with full page rights, so only the site owner edits it.
- It is **deployed publicly**: Hosting serves it. "Private" means *not in git*, not secret.
- The app still escapes content strings when rendering (uniformly via `html` in the target), so a typo
  cannot break the markup.

**Enforcement:**
- `tests/contracts/content.test.js` checks both files; it skips the private one when it is missing.
- At runtime, `src/content.js` validates the content, drops invalid entries with a `console.warn`, and
  never crashes the app.

Not planned: turning content into an ES module (`export default` with a dynamic-import fallback). It would
force a change to the private file and gain nothing.

### 6.2 `config.js` (private) and `config.example.js` (public template)

`window.APP_CONFIG = { siteUrl?: string, legacyLocalKey?: string }`
- The file is a classic script and optional; without it, defaults apply. It is deployed publicly, so
  it holds **no secrets**.
- `siteUrl` is the absolute https address of the live site. The site QR and **invite links** are built on
  it, and an invite link carries the one-time code, so it must be the real site. Trailing slashes are
  stripped. The default is `location.origin`. In the target, `src/config.js` accepts only an http(s) URL
  and falls back to the origin otherwise.
- `legacyLocalKey` is the localStorage key of the old single-child app, imported once. The default is
  `reading_dashboard_v1`.
- **Adding a key:** document it here, add it to `config.example.js`, and add it to the allow-list in the
  contract test.

### 6.3 Firebase Hosting reserved URLs

- `/__/firebase/10.12.2/*-compat.js` and `/__/firebase/init.js` provide an initialized `window.firebase`.
  Locally they are absent, which means local mode.
- The CSP header rule in `firebase.json` deliberately skips `/__/…`, so the auth handler keeps working.

---

## 7. Security invariants to preserve

Each refactor step must keep every one of these. The last column says what checks it.

| # | Invariant | Checked by |
| --- | --- | --- |
| 1 | **CSP:** no inline scripts, no inline `on*=` handlers, no `javascript:` URLs, no `eval`, `new Function` or string timers. `script-src` keeps `'self'` plus the two Google hosts, and never gets `'unsafe-inline'`. | `invariants/security.test.js` |
| 2 | **Escaping:** every string that does not come from our own constants is escaped at the HTML sink. Plain text uses `textContent`. Attributes are always quoted. Numbers go through `Number()` before interpolation. Target: only `ui/dom.js` writes markup; `html` escapes by default; `raw()` only for our own SVG. | Review now. Phase 2 adds a test that `innerHTML` in `src/` is assigned only `html` results |
| 3 | **Normalize at every boundary:** Firestore snapshots, localStorage, backup files and URL parameters pass through the normalizers before reaching the store, and every field is clamped or coerced. | Domain tests (S3), including the SEC-3 payloads |
| 4 | **Membership never comes from client-controlled content:** import and clear keep the current `memberEmails`, `invite` and `ownerUid`, and drop `invite` and `joinCode` from the file. In v3 this also holds by construction: membership fields are written only by `MembershipService`'s targeted writes, never by the content diff. | `replaceContentKeepMembership` tests (S3); a mapping test that `diffDocs` never emits membership fields (S4) |
| 5 | **Invites:** the code comes from `crypto.getRandomValues` and is at least 16 characters (18 today). `expiresAt` is an integer in ms, at most 7 days ahead (the rules allow 8). Each invite works once: the join write deletes it. Joining happens only after an explicit confirmation, only for a non-member, and adds only one's own e-mail. `?join=` is regex-validated, removed from the URL, kept for at most 24 h, cleared after use, never rendered, and never cached by the SW. | `invite.js` tests (S3), `security.test.js` (SW), rules |
| 6 | **Auto-delete:** one's own family is deleted only if its id is the uid, it has one member and it is untouched, and only right after a confirmed join. Its child and mission documents are deleted in the same batch. | `isUntouched` tests, two-account smoke test (S4) |
| 7 | **Device hygiene:** sign-out clears every device key, from the one list in `storage/device.js`. An account mismatch clears the device copy before any render. The loading screen stays until the first full snapshot. | `device.js` test (S4), smoke test B8 |
| 8 | **Client limits mirror the rules** (`domain/limits.js`): the client never sends a write the rules refuse. That covers 1–10 members, ≤20 children, 1–20 missions per child, 1–24 items, stickersPerToken 1–24, a daily limit of 0–50, ≤500 words, ≤200 redemptions, ≤200 story-progress entries, ≤30 own stories, and the string lengths. The rules remain the real boundary. | Domain tests; review alongside `firestore.rules` |
| 9 | **Firestore default deny.** The SW never touches `/__/` or other origins, and caches without the query string. | `security.test.js` |
| 10 | **No secrets or personal data in git.** `config.js` and the content are public on Hosting. | `.gitignore`, review |
| 11 | **Only `storage/*` uses `window.firebase`.** | Layering test (extended in S4) |
| 12 | **The schema version only moves forward** (data-model v3). The client never writes a v2 shape to a v3 family. A v2 family is read-only until a member upgrades it, after a backup download, in one transaction. A family above v3 is read-only. Every child or mission document is written in the same batch as its id in `childIds` / `missionIds`. Map keys are written with `FieldPath`. | Store rejects commands when `session.mode` is not `"normal"`; mapping tests (S4); the rules |

The rules were rewritten for schema v3 (`firestore.rules`, 2026-12-20). Invariants 4–6 and 12 above are
stated for that layout. Under the new rules, every child and mission write also requires
membership of a v3 family (`memberAfterV3`).

---

## 8. Migration plan (phase 2)

**Preconditions:**
- The data-model change (schema v3) is merged, deployed and verified, and the existing family has been
  upgraded and verified (`migration.state: "verified"`).
- No other session is editing `app.js`.
- The user commits each step as its own commit. Move-only steps are reviewed with
  `git diff --color-moved=dimmed-zebra`.

**Done means, for every step:**
1. `npm test` is green, including the new tests for what moved.
2. `node --check` passes on the changed files.
3. In the local preview (`python3 -m http.server 5178`), smoke checklist part A passes, with no
   console errors and no CSP reports.
4. Steps that touch auth, sync or invites also pass part B on the live site after a deploy, with two Google
   accounts in two browsers.
5. `app.js` gets smaller, and there are no new globals.
6. **Rollback:** revert the commit and redeploy, or use Firebase Hosting's release-history rollback.

| Step | What | Value / risk | Verify (beyond the above) |
| --- | --- | --- | --- |
| **S0** | **Guard rails, no app change.** Add `package.json` and `tests/**` to the hosting `ignore`. Optional `predeploy: npm test`. Add a Tests section to README. | Low / none | After the next deploy, list the deployed files: `package.json` and `tests/` are absent |
| **S1** | **Load `app.js` as a module, with no code change:** `type="module"` on its script tag. | Proves CSP, ordering, strict mode and SW with modules / low | Part A; on live, sign-in (B1) and no CSP violations |
| **S2** | **Move the pure leaves, move-only.** `domain/sanitize`, `mission-types`, `limits`, `progression`, `random`, `ids`; `ui/format`, the escape helper; `stickers/catalog` and `render`. `app.js` imports them. About −600 lines. | High (first tests) / low | Tests: progression table, sanitize, escape, sticker SVG characterization |
| **S3** | **Move the domain model:** `family`, `mission`, `rewards`, `stories`, `words`, `invite` and `src/content.js`. Content and clock become parameters. | Highest (core rules testable) / low–medium | Tests: `normalizeFamily` fixtures with SEC-3 payloads, legacy v1, invite shape, metrics, daily cap, `isUntouched`, membership-keeping replace |
| **S4** | **Storage adapters behind the interface.** First move the data-model v3 code verbatim (§3.6 table): `familyToDocs`, `familyFromDocs` and `diffDocs` → `firestore-mapping`; listeners, shadow and batching → `firestore`; `runMigration` → `migration`; targeted membership writes → `membership`. Add `auth`, `device` and `local`. Then remove the UI calls from storage. The join and upgrade confirmations move to `features/family/`. `saveFamily()` keeps its name and calls `repository.save(family)`. Deploy this step on its own. | High (sync correctness) / **high**, eased because v3 already uses named functions | Tests: `familyFromDocs(familyToDocs(f))` round trip; one sticker change → one field-path update; `diffDocs` never emits membership fields; batch splitting; the device key list. Full part B |
| **S5** | **Store and commands**, converting the 24 `saveFamily` call sites in shippable sub-steps: (a) rewards and words, (b) album and editor, (c) settings, children and missions, (d) stories and reader, (e) family, import, clear and invite. `renderAll` subscribes to the store; `uiSelection` moves into the store. | High / medium | Tests: every command with a fixed `ctx`. Part A after each sub-step; part B after (e) |
| **S6** | **One award rule** (`domain/awards.js`) for the card, story and English, as decided in §9, item 1. Events go to `celebrate.js`. Only finishing a story behaves differently afterwards: when capped it still records partial progress, and it gains the parent-override button. | High (one rule) / medium, **behavior change** | A table test: cap, override, multi-unit, chosen date. Part A items 2, 6 and 7 |
| **S7** | **Shared UI helpers:** `ui/dom` (`byId`, `html`, `raw`, `delegate`), `nav`, `modal`, `toast`, `confetti`, `dialogs`, `share`. | Medium / medium (history) | Back gesture and button, Escape, nested modals (A14), on desktop, the browser pane's mobile size and one real phone |
| **S8** | **Features one by one**, isolated first: install → flash → games → English (with the §2.4 item 2 fix as its own commit) → reader and stories → words → rewards → feedback → album and editor → settings → family and sharing → auth screen and shell. | Medium / low each | Tests for the pure parts (flash generator, word bank, English lesson plan). The part A items for that feature |
| **S9** | **Finish.** `app.js` becomes `src/main.js`, wiring only. Update the `index.html` script tag, the SW `CORE` list and the `CACHE` version, and README "What lives where". Turn on the `innerHTML`-only-via-`html` invariant test. | Cleanup / low | Full parts A and B |

The order follows value and then risk. Pure moves come first, because they unlock tests. Storage (S4)
comes right after the data-model change, while that design is fresh, and gets its own deploy. Behavior
changes (S6, the English fix) are separate commits. The UI split comes last, because it is large but each
piece is low risk.

---

## 9. Decisions

1. **Award rule (S6): decided by the user on 2026-12-21.** The English lesson's behavior applies everywhere:
   - Partial progress always counts.
   - The daily limit holds back only the completion of a sticker.
   - A parent override is available on the card, the story and the English lesson.
   - The limit is counted for the date the work was done.

   Rejected:
   - Stopping all progress once capped: it discourages extra practice.
   - Queueing a held sticker to open by itself the next day: that needs a new stored state and a
     rules change.

   Today, finishing a story while capped records no progress and offers no override. That is the only
   behavior that changes.
2. **Starting phase 2:** **approved by the user on 2026-12-21.** It starts once the data-model change
   is merged and deployed and the family has been upgraded (the §8 preconditions). Until step S6, every
   step keeps each path's current award behavior.

---

## Appendix A. Smoke checklist

**A. Local mode** (`python3 -m http.server 5178`, no Firebase):
1. The app opens, and the console is clean (no errors, no CSP reports).
2. Album: open a card and mark it done; confetti and a toast appear. A second card on the same day shows
   the daily-limit warning, and the parent override saves it.
3. A card in the last third needs 2 units: test the +/− counter, and that it becomes done when the units
   are complete.
4. The filters (all, done, waiting) and the art-style buttons work.
5. Switch child and mission. Add a child, add a mission, and use the "English lessons" pill.
6. English lesson: play through every stage to the end. Check the sticker, or the limit message and its override.
7. Stories:
   - the reader's next and previous page, font size ±, focus mode
   - marking a hard word
   - finishing a story, which adds progress
   - adding your own story
8. Hard words: add one by hand, mark it learned, delete it.
9. Reading games: answer in each mode. Flash letters: toggle vowels and lengths, and advance with Space or Enter.
10. Rewards: redeem a tier and a custom prize, then undo.
11. Feedback feed: the filter works, and "edit feedback" opens the editor.
12. Settings:
    - rename the child and the mission
    - change stickers-per-token; silver and gold move
    - change the daily limit
    - delete a mission, then a child
13. Sharing window:
    - export JSON
    - import it back; the parent list is unchanged
    - clear all data by typing "מחיקה"
14. Back navigation:
    - from a tab, back returns to the album
    - from a modal, back closes it
    - Escape closes the top modal
    - nested modals close in order
15. Install window: the QR renders, and "copy link" works.
16. Reload: the data is still there.

**B. Signed in** (live site, after a deploy):
1. Google sign-in works: a popup, with a redirect fallback in an iOS home-screen app. The loading screen
   stays until the data arrives. The sync dot turns green.
2. With two accounts in one family, an edit on one shows on the other within seconds. Concurrent edits to
   different stickers, words or children on the two devices both survive (schema v3).
3. Create an invite; the QR and the link appear. Open the link on another account, signed out, sign in,
   and see the confirmation, then join. The same invite fails a second time.
4. Cancel an invite; its link is refused.
5. Remove a parent: their app moves to their other family or a new one, with a toast.
6. Leave a family.
7. The family switcher works with two families.
8. Sign out: nothing of the family is left. Reload shows the login, and the localStorage keys are gone.
9. There are no CSP violations in the console.
