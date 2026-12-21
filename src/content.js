// The learning content: content/index.js (private) or content.example/index.js (public sample), each a
// folder of small modules (stories/, games/, english/) listed by its index.js.
// Contract: tests/contracts/content.test.js.
import { loadSiteFile } from "./load-site-files.js";

const loaded = await loadSiteFile("index.js");

// Set when content/index.js exists but has an error: the app says so instead of hiding the stories
export const CONTENT_ERROR = loaded.error;

export const APP_CONTENT = loaded.value && typeof loaded.value === "object" ? loaded.value : {};

export const DEFAULT_STORIES = Array.isArray(APP_CONTENT.DEFAULT_STORIES) ? APP_CONTENT.DEFAULT_STORIES : [];

export const READING_GAMES = APP_CONTENT.READING_GAMES && typeof APP_CONTENT.READING_GAMES === "object" ? APP_CONTENT.READING_GAMES : {};

export const EN_LETTERS = APP_CONTENT.EN_LETTERS || {};

export const EN_WORDS = APP_CONTENT.EN_WORDS || {};

export const EN_LESSONS = Array.isArray(APP_CONTENT.EN_LESSONS) ? APP_CONTENT.EN_LESSONS : [];

// What the domain functions receive as ctx.content
export const CONTENT = Object.freeze({ DEFAULT_STORIES, READING_GAMES, EN_LETTERS, EN_WORDS, EN_LESSONS });
