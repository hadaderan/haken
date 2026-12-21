// Shared test context for the pure domain functions: a fixed clock and a tiny built-in story library.
export const NOW = Date.UTC(2026, 11, 21, 10, 0, 0);

export const BUILT_IN = [
  { id: "story_sea", title: "הים", emoji: "🌊", difficulty: 1, level: "א", pages: [["שורה אחת"], ["שורה שתיים"]] },
  { id: "story_cat", title: "החתול", emoji: "🐱", difficulty: 2, level: "ב", pages: [["מיאו"]] },
];

export function ctx(overrides = {}) {
  return { now: NOW, content: { DEFAULT_STORIES: BUILT_IN }, ...overrides };
}

// A deep copy, so a test can't change a fixture another test uses
export const clone = (v) => JSON.parse(JSON.stringify(v));
