# Family Missions Hub · המרחב המשפחתי למבצעי הילדים

A sticker-album web app for kids: reading stories with nikud, Hebrew letter games, beginner English lessons,
habit and custom missions. Parents sign in with Google and share one family space in real time.

It is a static site (`index.html`, `src/` as plain ES modules, `styles.css`, `qr.js`, `sw.js`) on Firebase
Hosting with Firestore and Google sign-in. There is no build step: the browser loads `src/main.js` and its
imports as they are.

## What lives where

| Path | In git? | What it is |
| --- | --- | --- |
| `index.html`, `styles.css`, `qr.js`, `sw.js`, `manifest.json`, `icons/` | yes | The page, styles, QR code maker, offline worker (its `CORE` list names every module of `src/`) |
| `src/main.js` | yes | Entry point: creates the store and the cloud sync, wires the features together, boots |
| `src/domain/` | yes | Pure rules: family and mission shape, stickers and limits, awards, rewards, words, invites. No browser, no Firebase |
| `src/stickers/` | yes | The sticker catalog and the hand-drawn SVG renderer (pure) |
| `src/state/` | yes | The store (`store.js`) and every change to family data as a command (`commands.js`) |
| `src/storage/` | yes | The only code that talks to Firebase (sign-in, live sync, membership, migration) or to localStorage (`device.js`) |
| `src/ui/` | yes | Shared screen helpers: `dom.js` (the one place markup is written: `setHtml` with ``html`…` ``), windows, navigation, toast, confetti |
| `src/features/` | yes | One module per part of the app: album and card editor, stories and reader, games, English, words, rewards, feedback, settings, shell, sign-in screen, `family/` (sharing, joining, upgrade, workspace) |
| `content.example/lessons.js` | yes | A small public sample of stories, reading games and English lessons |
| `content/lessons.js` | **no** | Your own learning content (same shape as the sample). Loaded after the sample and replaces it |
| `config.example.js` | yes | Template for per-site settings |
| `config.js` | **no** | Your settings (site address used in the QR code and invite links) |
| `firestore.rules`, `firebase.json` | yes | Security rules and hosting settings |
| `docs/` | yes | Design documents (`architecture.md`: structure and refactor plan; `data-model.md`: Firestore data model and migration). Not deployed |
| `package.json`, `tests/` | yes | Zero-dependency test suite (`npm test`). Not needed by the site |
| `.firebaserc` | **no** | Your Firebase project id (template: `.firebaserc.example`) |

Family data (children, stickers, prizes, notes) is never in the repository: it lives in Firestore,
and in the browser's localStorage in local mode.

## Run locally

```bash
cp config.example.js config.js
python3 -m http.server 5178
```

Open http://localhost:5178. Without Firebase it runs in local mode and keeps data in the browser.
To use your own content, copy `content.example/` to `content/` and edit `content/lessons.js`.

## Tests

```bash
npm test
```

Needs Node 20 or later and installs nothing (it uses `node:test`). It checks the content and config
contracts (including your private `content/lessons.js` when present), the domain rules and commands, the
Firestore mapping, the CSP and other security invariants (only `src/ui/dom.js` writes markup, only
`src/storage/` uses Firebase), the module layering, that the offline worker lists every module, and that
every element id the code looks up exists in the page.

## Deploy to your own Firebase project

1. Create a Firebase project and enable **Authentication → Google** and **Firestore**.
2. `cp .firebaserc.example .firebaserc` and put your project id in it; set `siteUrl` in `config.js`.
3. Deploy:

```bash
npx firebase-tools deploy --only hosting,firestore:rules
```

## Security model

Each family is a Firestore document `families/{id}` (parents, invite, child list) with a document per
child and per mission under it; see [`docs/data-model.md`](docs/data-model.md). Only signed-in parents
whose e-mail is in the family's `memberEmails` can read or change any of it. A new parent joins with a time-limited invite code (QR or link);
the rules let a joining parent add only their own e-mail, only with the current, unexpired code.
