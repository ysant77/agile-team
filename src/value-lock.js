// A short lock for one value of the app's store (review of 7 Dec, shared values). Forge KVS has no
// compare-and-set for a plain key, so a read, a change and a write of one value by two writers at
// the same time can lose one change. Every writer of these values is the app, so a lock that every
// writer takes makes the writers run one after the other.
//
// The lock key is lock:<name>, written with FAIL_IF_EXISTS. A writer that finds the lock held
// waits a short time and tries again; after `tries` tries it stops with ValueBusyError, and
// nothing is written. A lock older than LOCK_MS is stale (a Forge function runs for at most 25 s;
// the lock covers only the read, the change and the write) and is taken over with one swap.
//
// What is left: a writer that holds the lock for longer than LOCK_MS can overlap with the writer
// that took the lock over. The delete of the lock is a read and then a delete (KVS has no
// conditional delete of a plain key). The lock does not make the read and the write one step.

import { randomUUID } from 'node:crypto';

export const LOCK_MS = 30 * 1000;
export const lockKey = (name) => `lock:${name}`;

export class ValueBusyError extends Error {
  constructor(name) {
    super(`another change to ${name} is being saved now; try again in a few seconds`);
    this.name = 'ValueBusyError';
  }
}

const pause = (ms) => new Promise((r) => { setTimeout(r, ms); });

async function take(store, key, now) {
  const mine = { at: now(), token: randomUUID() };
  try {
    await store.set(key, mine, { keyPolicy: 'FAIL_IF_EXISTS' });
    return mine;
  } catch (error) {
    const held = await store.get(key);
    if (!held) throw error;
    if (now() - held.at < LOCK_MS) return null;
    const prev = await store.set(key, mine, { keyPolicy: 'OVERRIDE', returnValue: 'PREVIOUS' });
    if ((prev?.value?.token ?? null) !== (held.token ?? null)) {
      if (prev?.value) await store.set(key, prev.value, { keyPolicy: 'OVERRIDE' });
      return null;
    }
    return mine;
  }
}

// Runs fn while this writer holds the lock `name`. Throws ValueBusyError when the lock stays held.
export async function withValueLock(store, name, fn, { now = Date.now, tries = 10, waitMs = 200, sleep = pause } = {}) {
  const key = lockKey(name);
  let mine = null;
  for (let i = 0; i < tries && !mine; i += 1) {
    if (i > 0) await sleep(waitMs);
    mine = await take(store, key, now);
  }
  if (!mine) throw new ValueBusyError(name);
  try {
    return await fn();
  } finally {
    if ((await store.get(key))?.token === mine.token) await store.delete?.(key);
  }
}

// Reads the value at `key`, gives it to change(current), and writes what change returns, all under
// the lock of that key. change returns undefined to write nothing. Returns what change returned.
export async function updateValue(store, key, change, options) {
  return withValueLock(store, key, async () => {
    const next = await change(await store.get(key));
    if (next !== undefined) await store.set(key, next);
    return next;
  }, options);
}
