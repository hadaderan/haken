// Files the app hands to the parent: a backup, a QR code; and the phone's share sheet

export function downloadBlob(filename, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function downloadJsonFile(filename, data) {
  downloadBlob(filename, new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
}

// The system share sheet; a dismissed sheet is not an error
export async function shareLink({ title, text, url }) {
  try {
    await navigator.share({ title, text, url });
  } catch {
    /* share sheet dismissed */
  }
}
