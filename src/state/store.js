// The one place the app's state changes (docs/architecture.md §3.4).
//   family  the shared content (synced)
//   ui      { selection: { activeChildId, missionsByChild } }: this device only, never synced
// dispatch(command, payload) runs a command on a copy of the family; subscribers then render and save.
// PURE apart from structuredClone: no DOM, no storage.

/**
 * @param {{ family: object, ui?: { selection?: object } }} initial
 * @param {object} options
 * @param {() => object} options.ctx        a fresh { now, today, rng, content } for each command
 * @param {() => boolean} [options.canEdit] false while the family is read-only (loading, old structure,
 *                                         newer version, upgrading): every command is then rejected
 */
export function createStore(initial, { ctx, canEdit = () => true }) {
  let state = { family: initial.family, ui: { selection: initial.ui?.selection || {} } };
  const subscribers = new Set();

  // change: { type: "family", source: "local" | "remote" | "load" } or { type: "selection", save }
  function notify(change) {
    subscribers.forEach((fn) => fn(state, change));
  }

  return {
    getState: () => state,

    // fn(state, change); returns the unsubscribe function. Subscribers run in the order they subscribed.
    subscribe(fn) {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    },

    dispatch(command, payload = {}) {
      if (!canEdit()) return { rejected: "read-only" };
      const c = ctx();
      const draft = structuredClone(state.family);
      const result = command(draft, payload, c) || {};
      if (result.rejected) return result;
      draft.lastUpdated = new Date(c.now).toISOString();
      state = { ...state, family: draft };
      notify({ type: "family", source: "local" });
      return result;
    },

    // A family from elsewhere: the server ("remote"), or this device's copy, a sign-out or another
    // family ("load"). Not saved back.
    replaceFamily(family, { source = "remote" } = {}) {
      state = { ...state, family };
      notify({ type: "family", source });
    },

    // save: false when the device copy was just cleared (signing out)
    setSelection(selection, { save = true } = {}) {
      state = { ...state, ui: { ...state.ui, selection } };
      notify({ type: "selection", save });
    },
  };
}
