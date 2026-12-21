# הקן · Haken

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
| `content.example/` | yes | A small public sample: `index.js` lists `stories/` (one file per story), `games/`, `english/`; `config.js` holds the site settings |
| `content/` | **no** | Your own content and settings, same layout as the sample, kept in its own private git repository. When it exists the site uses it instead of the sample |
| `hosting-redirect/` | yes | The old address's placeholder page; that site forwards every address to the app's (`firebase.json`) |
| `firestore.rules`, `firebase.json` | yes | Security rules and hosting settings |
| `docs/` | yes | Design documents (`architecture.md`: structure and refactor plan; `data-model.md`: Firestore data model and migration). Not deployed |
| `package.json`, `tests/` | yes | Zero-dependency test suite (`npm test`). Not needed by the site |
| `.firebaserc` | **no** | Your Firebase project id (template: `.firebaserc.example`) |

Family data (children, stickers, prizes, notes) is never in the repository: it lives in Firestore,
and in the browser's localStorage in local mode.

## Run locally

```bash
cp -R content.example content
python3 -m http.server 5178
```

Open http://localhost:5178. Without Firebase it runs in local mode and keeps data in the browser.
Edit `content/`: one file per story under `stories/`, then list it in `content/index.js` (`npm test` reports a
file that is not listed). Set `siteUrl` in `content/config.js`.

## Tests

```bash
npm test
```

Needs Node 20 or later and installs nothing (it uses `node:test`). It checks the content and config
contracts (including your private `content/` when present), the domain rules and commands, the
Firestore mapping, the CSP and other security invariants (only `src/ui/dom.js` writes markup, only
`src/storage/` uses Firebase), the module layering, that the offline worker lists every module, and that
every element id the code looks up exists in the page.

## Deploy to your own Firebase project

1. Create a Firebase project and enable **Authentication → Google** and **Firestore**.
2. `cp .firebaserc.example .firebaserc` and put your project id in it; set `siteUrl` in `content/config.js`.
3. Tell the CLI which Hosting site serves the app (`firebase.json` names it by the target `app`):
   `npx firebase-tools target:apply hosting app YOUR-SITE-ID`. The `old-address` target only forwards an
   earlier address to the app; leave it out unless you have one.
4. Deploy:

```bash
npx firebase-tools deploy --only hosting:app,firestore:rules
```

## Security model

Each family is a Firestore document `families/{id}` (parents, invite, child list) with a document per
child and per mission under it; see [`docs/data-model.md`](docs/data-model.md). Only signed-in parents
whose e-mail is in the family's `memberEmails` can read or change any of it. A new parent joins with a time-limited invite code (QR or link);
the rules let a joining parent add only their own e-mail, only with the current, unexpired code.
