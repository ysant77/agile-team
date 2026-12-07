// The ticket spec (issue property aat.ticket) is read, changed and written back by two actions of
// the app: saving the ACs (src/ac-editor.js) and adopting a proposed check (src/resolvers.js). A
// Jira property has no conditional write, so two of these writes that overlap can lose one change
// (review of 7 Dec, shared values, site c). Two steps narrow this:
//
// 1. A short lock for each work item in the app's store. The key lock:spec:<work item key> is
//    written with FAIL_IF_EXISTS before the read and deleted after the write, so two actions of the
//    app on one work item run one after the other. A second action while the lock is held is
//    refused with SPEC_BUSY: nothing is written, and the person keeps their text. A lock older than
//    SPEC_LOCK_MS (30 s) is stale (a resolver runs for at most 25 s) and is taken over with one swap.
// 2. The panel sends the hash of the spec that it showed (specHash). Inside the lock the action
//    reads the spec again; when the hash is different, the criteria changed after the person
//    loaded them, and the action is refused with SPEC_CHANGED. A caller that sends no hash (an
//    older panel) is not checked.
//
// What is left: a write to aat.ticket by any person who can edit the work item, through the REST
// API and not through the app, takes no lock and cannot be stopped. An action that holds the lock
// for longer than SPEC_LOCK_MS can still overlap with the action that took the lock over. The
// delete of the lock is a read and then a delete (KVS has no conditional delete of a plain key).

import { ValueBusyError, lockKey, withValueLock } from './value-lock.js';
import { canonical, sha256 } from './audit.js';

export { LOCK_MS as SPEC_LOCK_MS } from './value-lock.js';
const specLockName = (key) => `spec:${key}`;
export const specLockKey = (key) => lockKey(specLockName(key));
export const SPEC_BUSY = 'Another change to the criteria of this work item is being saved now. Nothing was changed, and your text is kept. Save again in a few seconds.';
export const SPEC_CHANGED = 'The criteria of this work item changed after you loaded them. Nothing was saved, and your text is kept in the box. Load the panel again, check the criteria, and save again.';

// The hash of the spec as the panel read it (the property value, or null when there is none).
export const specHash = (spec) => sha256(canonical(spec ?? null));

// Runs fn while this action holds the lock of the work item (src/value-lock.js, one try: a
// person is told at once). Returns fn's answer, or the SPEC_BUSY refusal when another action holds
// the lock.
export async function withSpecLock(key, store, fn, { now = Date.now } = {}) {
  try {
    return await withValueLock(store, specLockName(key), fn, { now, tries: 1 });
  } catch (error) {
    if (error instanceof ValueBusyError) return { ok: false, error: SPEC_BUSY };
    throw error;
  }
}

// The SPEC_CHANGED refusal when the panel sent a hash and the spec read now has another hash.
export function changedSince(payload, current) {
  const sent = payload?.specHash;
  if (sent === undefined || sent === null) return null;
  return String(sent) === specHash(current) ? null : { ok: false, error: SPEC_CHANGED };
}
