// The browser's own question boxes, in one place so they can later become in-app dialogs

export function confirmAction(message) {
  return window.confirm(message);
}

// Shows `text` ready to copy (where sharing and the clipboard are not available)
export function showCopyBox(label, text) {
  window.prompt(label, text);
}
