// Parent invites: the one-time code, its expiry, the link, and the ?join= parameter. Pure: the random
// values and the time are passed in (security invariant 5 in docs/architecture.md).

// 18 characters from a 57-letter alphabet without look-alikes (0/O, 1/l/I): about 105 bits
export const INVITE_CODE_LENGTH = 18;
const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
// firestore.rules accept at most 8 days; the app uses 7
export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
// An invite link opened before signing in is remembered this long (it has to survive the sign-in redirect)
export const PENDING_JOIN_TTL_MS = 24 * 60 * 60 * 1000;

// randomValues: integers from crypto.getRandomValues (one per character)
export function newInvite(randomValues, now) {
  const code = Array.from(randomValues, (n) => INVITE_ALPHABET[n % INVITE_ALPHABET.length]).join("");
  return { code, expiresAt: Math.floor(now + INVITE_TTL_MS) };
}

export function isInviteLive(invite, now) {
  return Boolean(invite) && invite.expiresAt > now;
}

export function inviteLink(siteUrl, familyId, code) {
  return `${siteUrl}/?join=${encodeURIComponent(familyId)}~${code}`;
}

// "<familyId>~<code>" from the URL → { familyId, code }, or null when it doesn't look exactly right
export function parseJoinParam(raw) {
  const [familyId, code] = String(raw ?? "").split("~");
  if (familyId && code && /^[\w-]{4,64}$/.test(familyId) && /^[A-Za-z0-9]{12,64}$/.test(code)) {
    return { familyId, code };
  }
  return null;
}

export function isPendingJoinFresh(pending, now) {
  return now - pending.at < PENDING_JOIN_TTL_MS;
}
