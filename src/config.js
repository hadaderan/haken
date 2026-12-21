// Per-site settings, read once from window.APP_CONFIG (config.js, not in git; see config.example.js).
// Contract: docs/architecture.md §6.2.

export const APP_CONFIG = window.APP_CONFIG || {};

export const SITE_URL = String(APP_CONFIG.siteUrl || location.origin).replace(/\/+$/, "");
