// Per-site settings: content/config.js (private) or content.example/config.js. A test page may also set
// window.APP_CONFIG before the modules run (the live site never does).
import { loadSiteFile } from "./load-site-files.js";

const loaded = await loadSiteFile("config.js");

export const APP_CONFIG = { ...(loaded.value || {}), ...(globalThis.APP_CONFIG || {}) };

export const SITE_URL = String(APP_CONFIG.siteUrl || location.origin).replace(/\/+$/, "");
