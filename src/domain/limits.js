// Numbers shared with firestore.rules: the client never sends a write the rules would refuse.
// The rules stay the real boundary (docs/architecture.md, security invariant 8).

// Version of the family's structure in Firestore (see docs/data-model.md).
// 2 = the old single document, 3 = family → children → missions.
export const DATA_SCHEMA_VERSION = 3;

// Limits shared with firestore.rules
export const MAX_CHILDREN = 20;

export const MAX_MISSIONS_PER_CHILD = 20;

export const MAX_WORDS = 500;

export const MAX_REDEMPTIONS = 200;

export const MAX_CUSTOM_STORIES = 30;
