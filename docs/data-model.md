# Firestore data model (schema version 3)

Until now every family was one big document, `families/{id}`. It held the parents, the invite, every
child, every mission, 16–24 album items per mission, a full copy of the built-in stories in every
reading mission, prizes, redemptions and difficult words. The app rewrote the whole document with
`set()` after every tap. That made it hard to read in the console and wasteful to sync. It also caused
lost updates: two parents editing at the same time overwrote each other.

Version 3 splits the family into three levels of documents. Each document has one job.

```
families/{familyId}                                   membership, invite, list of children
families/{familyId}/children/{childId}                one child: name, avatar, list of missions
families/{familyId}/children/{childId}/missions/{missionId}   one album: settings + progress
families/{familyId}/legacy/v2                         read-only archive of the old single document (migration only)
```

## What lives where

### `families/{familyId}`: who belongs to the family

| Field | Type | Notes |
| --- | --- | --- |
| `schemaVersion` | int | `3`. See [Versioning](#versioning). |
| `memberEmails` | string[] (1–10) | Lower-case e-mails of the parents. The rules check every access against it. |
| `ownerUid` | string | The creator. On a new device the app opens the family whose `ownerUid` is the user's own uid. |
| `childIds` | string[] (≤ 20) | The children that exist, **in display order**. It also limits a family to 20 children (see the rules). |
| `invite` | `{code, expiresAt}` | Optional. Single-use parent invite (QR / link). |
| `joinCode` | string | Optional. Written by the last parent who joined, because the rules compare it with the invite code. |
| `createdAt`, `lastUpdated` | ISO string | `lastUpdated` changes only when this document changes. |
| `migration` | map | Optional. `{from: 2, state: "copied" \| "verified", at, by, verifiedAt}`. Written by the migration. |

Membership and invite fields are written **only** by explicit, targeted operations: create invite,
cancel invite, join, remove a parent, leave. Content sync never touches them, so editing a sticker
can never change who belongs to the family.

### `families/{familyId}/children/{childId}`: one child

| Field | Type | Notes |
| --- | --- | --- |
| `name` | string (1–60) | The app keeps names to 60 characters; the rules allow up to 100 (room for nikud and emoji). |
| `avatar` | string | An emoji. |
| `missionIds` | string[] (1–20) | The child's missions, **in display order**. It also limits each child to 20 missions. |
| `createdAt`, `updatedAt` | ISO string | |

### `families/{familyId}/children/{childId}/missions/{missionId}`: one album

| Field | Type | Notes |
| --- | --- | --- |
| `type` | string | `reading` \| `math` \| `english` \| `sport` \| `habit` \| `custom` |
| `title`, `icon` | string | |
| `stickersPerToken`, `dailyStickerLimit` | int | |
| `albumArtStyle` | string | `mixed` \| `watercolor` \| `pencil` |
| `prizeTiers` | list of 3 maps | `{id, cost, title, description}` |
| `items` | map, key = step number (`"1"`…`"24"`) | One album card each: `{title, read, readDate, difficulty, requiredUnits, completedUnits, rarity, stickerIndex, stickerMedium, feedbackAuthor, feedbackText, feedbackTags, updatedAt}` |
| `redemptions` | map, key = redemption id | `{title, cost, date, order}`. Prizes redeemed. |
| `words` | map, key = word id | `{word, source, count, mastered, date, order}`. Difficult words. |
| `storyProgress` | map, key = story id | `{readCount, lastReadDate}`. Covers built-in **and** family-written stories. |
| `customStories` | map, key = story id | Stories the parents wrote: `{title, emoji, difficulty, level, order, pages: [{lines: [...]}]}` |
| `createdAt`, `updatedAt` | ISO string | |

`order` keeps a stable display order for map entries, because Firestore maps have no order. It is set
once when an entry is created, so deleting one entry never rewrites the others.

Story pages are lists of lines, and Firestore cannot store a list inside a list. So in the cloud each
page is `{lines: [...]}`, and in the app it is a plain list again. This conversion now happens in one
place: the custom-story fields of the mission document.

### What is NOT stored

- **Built-in learning content.** The default stories, reading games and English lessons live in
  `content/lessons.js` (private, not in git) or `content.example/lessons.js`. A mission stores only
  **progress keyed by id**: `storyProgress["story_sea"] = {readCount: 2, …}`. English cards reach their
  lesson from the card's step number. Version 2 copied about 4 KB of stories into every reading
  mission and refreshed the copies on every load. Now a fix to a story's nikud reaches every family
  immediately, and nothing is duplicated.
- **Device-only UI state.** Which child or mission is open (`activeChildId`, `activeMissionId`) stays in
  the browser's localStorage. One parent switching children no longer changes the other parent's screen.
- **Values that can be derived.** The list of a child's missions is not repeated in the family document.
  Totals (stickers earned, tokens saved) are computed from `items` and `redemptions`.

## Why this split, and not more (or fewer) collections

| Option | Verdict |
| --- | --- |
| One document per family (v2) | Rewrites everything on each change, so two parents overwrite each other. It hit the nested-array limit and is unreadable in the console. |
| family → children → missions (v3) | **Chosen.** Each document is one thing you would point at: "the family", "Noa", "Noa's reading album". |
| One more level: a document per item / word / redemption | Rejected. A mission's items, words and prizes are always shown together, are small (an album with 24 items and 100 words is about 25 KB), and are bounded. As subcollections they would need 3–4 extra listeners per mission and many more reads, and the security rules would need more document lookups per write (see below). Map fields with field-path updates give the same per-entry writes without these costs. |
| Custom stories as their own subcollection | Considered. Parents add a handful of short stories (the editor has two pages). A capped map (≤ 30) inside the mission is enough. Note the trade-off: story text shares the mission document's 1 MiB limit. |

## Writes: small and targeted

The app still keeps the whole family in memory, so the screens did not have to change. The ~25 places
that change data still call `saveFamily()`. What changed is what `saveFamily()` sends:

1. It turns the family in memory into the documents above (`familyToDocs`).
2. It compares them with the last state received from the server (the "shadow") (`diffDocs`).
3. It sends only the differences, as one batch:
   - a new child or mission: `set()` of that document, plus `childIds` / `missionIds` with `arrayUnion`
   - one sticker marked: `update(items.7, {...})` on one mission document: **one map entry**
   - a word marked mastered: `update(words.hw_123, {...})`
   - a mission deleted: `delete()` of the mission document + `missionIds` `arrayRemove`
   - a child deleted: the child document and its missions deleted + `childIds` `arrayRemove`
   - import of a backup, or clear all data: the same diff, so it can contain many operations. Batches
     are cut at 450 operations and 8 children, because a batch's security rules may look up at most
     20 documents.

Two parents can now edit different stickers, words or children at the same moment without
overwriting each other. Field paths are built with `FieldPath`, so an unusual id can never be read
as a nested path.

## Reads and size

- A family is read with `2 + number of children` listeners: the family document, the `children`
  collection, and one `missions` collection per child. A family with 2 children and 4 missions costs
  about 7 document reads on open. After that, a change costs one read per listening device, for the
  changed document only.
- A mission document is about 6–12 KB (24 items, a few words and prizes, no copied stories), which is
  far below the 1 MiB limit. The rules cap the maps (≤ 24 items, ≤ 500 words, ≤ 200 redemptions,
  ≤ 200 story-progress entries, ≤ 30 custom stories).
- The old single document grew with every mission, because each reading mission added its own copy of
  every story.

## Real-time sync across the pieces

`connectFamilyListeners()`:

1. `onSnapshot(families/{id})`. Membership, invite and `childIds`. It also decides the mode:
   `schemaVersion` < 3 means an upgrade is needed, 3 is normal, and > 3 means "a newer version of the
   site exists" (see below).
2. `onSnapshot(families/{id}/children)`. For every child, the app starts (or stops) a listener on
   `children/{childId}/missions`.
3. Every snapshot updates a small cache and schedules one rebuild (`familyFromDocs`). The rebuild waits
   until the pieces agree: every id in `childIds` has its child document, and every id in each
   child's `missionIds` has its mission document. Another parent's batch can arrive through different
   listeners in a different order, so the screen never shows a child without its missions, even for a
   moment. If a piece is still missing after 4 seconds (for example, data broken by hand), the app
   continues without it.
4. The rebuild runs everything through `normalizeFamily` (the same sanitizing as before), renders,
   and updates the shadow. Firestore applies the app's own writes locally right away, so the screen
   updates immediately, and it updates again only if the server refuses a write.

## Versioning

`families/{id}.schemaVersion` is the version of the whole family's structure.

| Value | Meaning | What the app does |
| --- | --- | --- |
| missing or 2 | old single document | Shows the data read-only and offers the one-time upgrade (below) |
| 3 | this model | Normal |
| > 3 | written by a newer app | Read-only, and asks to reload the page |

The security rules make the version **one-way**:

- An old family may be updated as version 2 (old app versions keep working until the family is upgraded).
- It may be changed from 2 to 3, but only by a member.
- A version-3 family accepts only version-3 writes. It rejects the old `children` field unless that
  field is unchanged, so the old copy can be removed but never written again.
- A new family must start at version 3.

So an old, cached copy of the app on another parent's phone **cannot corrupt** an upgraded family.
Its `set()` writes `schemaVersion: 2` and `children`, and the rules refuse it. Its join (`arrayUnion`
of its own e-mail with a valid code) still works, because the join touches only membership fields.

A future version 4 follows the same pattern: rules that allow 3 → 4, and an app that migrates on open.

## Migration from version 2

Done by the new app itself, by a signed-in parent, after a confirmation (`runMigration()`):

1. **Backup first.** The app downloads the raw old document (without the invite code, like the regular
   export) as `family-backup-before-upgrade-YYYY-MM-DD.json`. The file can be loaded back with
   "ייבוא קובץ גיבוי".
2. **One transaction** (atomic: all or nothing):
   - It re-reads `families/{id}` inside the transaction. If it is already version 3, it stops: another
     parent's device upgraded it first.
   - It converts the old document with the same `normalizeFamily` the app uses. A reading mission's old
     story copies are split. A built-in story id keeps only its `storyProgress`. A family-written story
     (id `story_<timestamp>`) becomes a `customStories` entry with its progress.
   - It writes `families/{id}/legacy/v2`, an exact copy of the old document.
   - It writes every child and mission document, with deterministic ids taken from the old data. A
     re-run writes the same documents.
   - It updates the family document: `schemaVersion: 3`, `childIds`, `migration.state: "copied"`. **The
     old `children` field is kept.**

   If an old app writes to the family document while this runs, Firestore retries the transaction with
   the new data, so no write is lost. If two parents upgrade at once, one wins and the other sees
   version 3 and stops.
3. **Verify.** The app reads the new documents and the archive back from the server, rebuilds the
   family from each, and compares them. If they are equal, it removes the old `children` /
   `activeChildId` fields from the family document and sets `migration.state: "verified"`. If not, it
   keeps them, warns, and logs the difference. The archive and the backup file are still there.
   If the check itself can't run (the device went offline right after the transaction), the data is
   already in version 3; any device that opens the family while `migration.state` is `"copied"` and
   `children` is still there runs the check again, once per page load.
   After a reported difference, compare the backup file with what the app shows. If all is well, delete
   the `children` and `activeChildId` fields of `families/{id}` in the Firebase console (the rules let
   members only remove them, never write them).
4. **Cleanup (manual, later).** `families/{id}/legacy/v2` stays until a parent deletes it in the
   Firebase console, after both parents have checked that everything looks right.

Running it again is safe: a version-3 family is never migrated again, and the transaction itself is
all-or-nothing.

## Local mode

Without Firebase, the family is kept as one JSON value in `localStorage["family_missions_hub_v2"]`, in the
same shape the app keeps in memory (now with `customStories` / `storyProgress` instead of story copies).
`normalizeFamily` still reads the old shape there, in old backup files, and in the legacy
`reading_dashboard_v1` key.

## Security rules summary

See `firestore.rules`. The guarantees of `.claude/security-review.md` are kept, and extended to the
subcollections:

- Everything under `families/{id}` (children, missions, the legacy archive) can be read only by a
  signed-in parent with a verified e-mail listed in `memberEmails`. It can be written only by such a
  parent, and only when the family is on version 3. Writes use `getAfter()`, so a new family and its
  first child can be created in one batch.
- Members can only remove e-mails, never add them.
- Joining needs the current, unexpired, single-use invite, and adds only the joiner's own e-mail.
- A new family starts with only the creator's e-mail.
- Size limits: 1–10 parents, ≤ 20 children (`childIds`), ≤ 20 missions per child (`missionIds`). A child
  or mission document can only be written if its id is listed in its parent document, so these lists
  really bound how many documents exist. There are also caps on strings and maps, and the strict
  invite shape.
- The family document can be deleted only by its last member. The app first deletes the child and
  mission documents in the same batch, so nothing is left behind.
