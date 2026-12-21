// Joining a family from an invite link (?join=familyId~code): the link is read and removed from the
// address at once (security invariant 5), kept for 24 hours, and joining needs the parent's yes.

import { isPendingJoinFresh, parseJoinParam } from "../../domain/invite.js";
import { PENDING_JOIN_KEY, readKey, removeKey, writeKey } from "../../storage/device.js";
import { confirmAction } from "../../ui/dialogs.js";

export function readInviteFromUrl() {
  const params = new URLSearchParams(location.search);
  const raw = params.get("join");
  if (!raw) return;
  const join = parseJoinParam(raw);
  if (join) {
    writeKey(PENDING_JOIN_KEY, JSON.stringify({ ...join, at: Date.now() }));
  }
  params.delete("join");
  const clean = location.pathname + (params.toString() ? `?${params}` : "") + location.hash;
  history.replaceState(history.state, "", clean);
}

export function getPendingJoin() {
  try {
    const p = JSON.parse(readKey(PENDING_JOIN_KEY) || "null");
    if (p && isPendingJoinFresh(p, Date.now())) return p;
  } catch {
    /* ignore */
  }
  removeKey(PENDING_JOIN_KEY);
  return null;
}

export function confirmJoinFamily() {
  return confirmAction(
    "להצטרף למשפחה שהזמינה אתכם?\n" +
      "אחרי ההצטרפות תראו ותעדכנו יחד עם ההורים במשפחה את הילדים, המבצעים והמדבקות.\n\n" +
      "הצטרפו רק אם ההורה השני שלח לכם את הקישור או הברקוד בעצמו."
  );
}
