// Contract between the app and its learning content (see docs/architecture.md, "Contracts").
// content.example/ (public sample, in git) is always checked.
// content/ (private, its own git repository) is checked when it exists on this machine.
// Each is a folder of ES modules: index.js lists stories/, games/ and english/; config.js holds settings.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { exists, listFiles, path, read } from "../helpers/project.js";
import { startsStageLetters } from "../../src/domain/english.js";

const SOURCES = ["content.example", "content"];
const load = async (rel) => (await import(pathToFileURL(path(rel)).href)).default;

// Game modes the UI offers (index.html data-game-mode). "flash" is generated, not content.
const READING_GAME_MODES = ["opposites", "gender", "wordpic", "hiriq"];

const isStr = (v) => typeof v === "string";
const nonEmptyStr = (v) => isStr(v) && v.trim().length > 0;

for (const source of SOURCES) {
  const present = exists(`${source}/index.js`);

  test(`content contract: ${source}/`, { skip: present ? false : "not on this machine" }, async (t) => {
    const c = await load(`${source}/index.js`);

    await t.test("index.js lists every file of the folder (none forgotten)", () => {
      const imported = new Set([...read(`${source}/index.js`).matchAll(/from\s+"\.\/([^"]+)"/g)].map((m) => `${source}/${m[1]}`));
      const parts = listFiles(source, (n) => n.endsWith(".js")).filter((f) => !/\/(index|config)\.js$/.test(f));
      assert.deepEqual(parts.filter((f) => !imported.has(f)), [], "add these files to index.js (or delete them)");
    });

    await t.test("index.js exports the five parts", () => {
      assert.ok(c && typeof c === "object", "index.js must export an object");
      assert.ok(Array.isArray(c.DEFAULT_STORIES), "DEFAULT_STORIES must be an array");
      assert.ok(c.READING_GAMES && typeof c.READING_GAMES === "object", "READING_GAMES must be an object");
      assert.ok(c.EN_LETTERS && typeof c.EN_LETTERS === "object", "EN_LETTERS must be an object");
      assert.ok(c.EN_WORDS && typeof c.EN_WORDS === "object", "EN_WORDS must be an object");
      assert.ok(Array.isArray(c.EN_LESSONS), "EN_LESSONS must be an array");
    });

    await t.test("stories: stable unique ids, fields within the app's limits, pages are lists of lines", () => {
      // firestore.rules caps storyProgress at 200 entries per mission; up to 30 are the family's own stories
      assert.ok(c.DEFAULT_STORIES.length <= 170, `at most 170 built-in stories (found ${c.DEFAULT_STORIES.length})`);
      const ids = new Set();
      for (const st of c.DEFAULT_STORIES) {
        const where = `story ${JSON.stringify(st && st.id)}`;
        // The id links a family's saved progress to the story: it must never change once published.
        assert.match(String(st.id), /^[\w-]{1,60}$/, `${where}: id must be 1-60 of [A-Za-z0-9_-]`);
        // story_<digits> is the id of a story a family wrote itself; the v3 migration relies on that
        assert.doesNotMatch(String(st.id), /^story_\d+$/, `${where}: story_<digits> ids are reserved for family-written stories`);
        assert.ok(!ids.has(st.id), `${where}: duplicate id`);
        ids.add(st.id);
        // Longer values are cut by normalizeStories, so the text would change after one save.
        assert.ok(nonEmptyStr(st.title) && st.title.length <= 200, `${where}: title must be 1-200 chars`);
        assert.ok(isStr(st.emoji) && st.emoji.length <= 24, `${where}: emoji must be a string of at most 24 chars`);
        assert.ok([1, 2, 3].includes(st.difficulty), `${where}: difficulty must be 1, 2 or 3`);
        assert.ok(isStr(st.level) && st.level.length <= 120, `${where}: level must be at most 120 chars`);
        assert.ok(Array.isArray(st.pages) && st.pages.length > 0, `${where}: needs at least one page`);
        st.pages.forEach((page, i) => {
          assert.ok(Array.isArray(page) && page.length > 0, `${where}: page ${i + 1} must be a non-empty list`);
          page.forEach((line) => assert.ok(nonEmptyStr(line), `${where}: page ${i + 1} has an empty or non-text line`));
        });
      }
    });

    await t.test("reading games: known modes, every answer is one of its options", () => {
      for (const [mode, game] of Object.entries(c.READING_GAMES)) {
        assert.ok(READING_GAME_MODES.includes(mode), `unknown reading game mode "${mode}" (the UI has no button for it)`);
        assert.ok(nonEmptyStr(game.prompt), `${mode}: prompt must be text`);
        assert.ok(Array.isArray(game.items), `${mode}: items must be an array`);
        game.items.forEach((it, i) => {
          const where = `${mode} item ${i + 1} (${it && it.q})`;
          assert.ok(nonEmptyStr(it.q) && nonEmptyStr(it.a), `${where}: q and a must be text`);
          assert.ok(Array.isArray(it.opts) && it.opts.every(nonEmptyStr), `${where}: opts must be a list of text`);
          assert.ok(it.opts.includes(it.a), `${where}: the answer "${it.a}" is not among the options`);
          assert.equal(new Set(it.opts).size, it.opts.length, `${where}: duplicate options`);
        });
      }
    });

    await t.test("English letters and words have every field a lesson shows", () => {
      for (const [key, L] of Object.entries(c.EN_LETTERS)) {
        assert.match(key, /^[A-Z]$/, `letter key "${key}" must be one capital letter`);
        for (const f of ["name", "sound", "w", "e", "he"]) assert.ok(nonEmptyStr(L[f]), `letter ${key}: missing ${f}`);
      }
      for (const [word, v] of Object.entries(c.EN_WORDS)) {
        assert.match(word, /^[a-z]+$/, `word key "${word}" must be lower-case letters`);
        assert.ok(Array.isArray(v) && v.length === 2 && v.every(nonEmptyStr), `word ${word}: must be [emoji, Hebrew]`);
      }
    });

    // The "which letter does it start with?" stage shows the example word without its first letter and
    // expects the letter. Letters whose example word starts differently (X: "box") are left out of it
    // (src/domain/english.js); a lesson with none left skips the stage.
    await t.test("the 'starts' stage never asks a letter whose example word starts differently", (st) => {
      const off = Object.entries(c.EN_LETTERS).filter(([key, L]) => L.w[0].toUpperCase() !== key);
      if (off.length) st.diagnostic(`left out of the 'starts' stage: ${off.map(([key, L]) => `${key} ("${L.w}")`).join(", ")}`);
      assert.deepEqual(startsStageLetters(off.map(([key]) => key), c.EN_LETTERS), []);
      const asked = startsStageLetters(Object.keys(c.EN_LETTERS), c.EN_LETTERS);
      asked.forEach((key) => assert.equal(c.EN_LETTERS[key].w[0].toUpperCase(), key));
    });

    await t.test("English lessons only use letters and words that exist", () => {
      c.EN_LESSONS.forEach((lesson, i) => {
        const where = `lesson ${i + 1} (${lesson && lesson.title})`;
        assert.ok(["letters", "words"].includes(lesson.kind), `${where}: kind must be "letters" or "words"`);
        assert.ok(nonEmptyStr(lesson.title), `${where}: title must be text`);
        assert.ok(Array.isArray(lesson.items) && lesson.items.length > 0, `${where}: needs items`);
        const table = lesson.kind === "letters" ? c.EN_LETTERS : c.EN_WORDS;
        lesson.items.forEach((k) => assert.ok(Object.hasOwn(table, k), `${where}: "${k}" is not in EN_${lesson.kind.toUpperCase()}`));
        if (lesson.kind === "words") {
          // The "build the word" stage only uses words of up to 4 letters; with none it has nothing to show
          assert.ok(lesson.items.some((w) => w.length <= 4), `${where}: needs at least one word of 4 letters or fewer`);
        }
      });
    });
  });
}

for (const source of SOURCES) {
  test(`config contract: ${source}/config.js`, { skip: exists(`${source}/config.js`) ? false : "not on this machine" }, async () => {
    const cfg = await load(`${source}/config.js`);
    assert.ok(cfg && typeof cfg === "object", "config.js must export an object");
    for (const key of Object.keys(cfg)) {
      assert.ok(["siteUrl", "legacyLocalKey"].includes(key), `unknown config key "${key}" (document it in docs/architecture.md first)`);
    }
    if (cfg.siteUrl !== undefined) {
      const url = new URL(cfg.siteUrl); // throws if not an absolute URL
      // Invite links (with their one-time code) are built on this address
      assert.ok(url.protocol === "https:" || url.hostname === "localhost" || url.hostname === "127.0.0.1", "siteUrl must be https");
    }
    if (cfg.legacyLocalKey !== undefined) assert.ok(nonEmptyStr(cfg.legacyLocalKey), "legacyLocalKey must be text");
  });
}
