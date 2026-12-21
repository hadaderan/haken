// The one place strings become markup (security invariant 2, docs/architecture.md §7).
//   html`<b>${name}</b>`   every ${value} is escaped, unless it is itself html`` or raw()
//   raw(svg)               our own markup only (sticker SVG, QR code): never user or server text
// Lists may be interpolated directly: html`${items.map((i) => html`<li>${i}</li>`)}`.

import { escapeHtml } from "./format.js";

class Html {
  constructor(text) {
    this.text = text;
  }
  toString() {
    return this.text;
  }
}

export function raw(markup) {
  return new Html(String(markup));
}

function part(value) {
  if (value instanceof Html) return value.text;
  if (Array.isArray(value)) return value.map(part).join("");
  if (value === null || value === undefined || value === false) return "";
  return escapeHtml(String(value));
}

export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((v, i) => {
    out += part(v) + strings[i + 1];
  });
  return new Html(out);
}

export function isHtml(value) {
  return value instanceof Html;
}

// The only way markup reaches the page: `markup` must come from html`` (or raw()), so every value
// in it was escaped (tests/invariants/markup.test.js forbids innerHTML anywhere else).
export function setHtml(el, markup) {
  if (!(markup instanceof Html)) throw new TypeError("setHtml needs html`` markup");
  el.innerHTML = markup.text;
}

export function byId(id) {
  return document.getElementById(id);
}

// One listener on `root` for every current and future element matching `selector`:
// handler(event, matchedElement)
export function delegate(root, type, selector, handler) {
  root.addEventListener(type, (event) => {
    const el = event.target instanceof Element ? event.target.closest(selector) : null;
    if (el && root.contains(el)) handler(event, el);
  });
}
