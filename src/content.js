// The learning content, read once from window.APP_CONTENT, which the classic script content/lessons.js
// (private) or content.example/lessons.js (public sample) sets before the modules run.
// Contract: docs/architecture.md §6.1 and tests/contracts/content.test.js.

export const APP_CONTENT = window.APP_CONTENT || {};

export const DEFAULT_STORIES = Array.isArray(APP_CONTENT.DEFAULT_STORIES) ? APP_CONTENT.DEFAULT_STORIES : [];

export const READING_GAMES = APP_CONTENT.READING_GAMES && typeof APP_CONTENT.READING_GAMES === "object" ? APP_CONTENT.READING_GAMES : {};

export const EN_LETTERS = APP_CONTENT.EN_LETTERS || {};

export const EN_WORDS = APP_CONTENT.EN_WORDS || {};

export const EN_LESSONS = Array.isArray(APP_CONTENT.EN_LESSONS) ? APP_CONTENT.EN_LESSONS : [];

// What the domain functions receive as ctx.content
export const CONTENT = Object.freeze({ DEFAULT_STORIES, READING_GAMES, EN_LETTERS, EN_WORDS, EN_LESSONS });
