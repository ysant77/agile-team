// One verdict record for each claim, in the app's store (review of 7 Dec, R7).
//
// The work item property aat.verdicts is a list that a writer reads, extends and writes back. A
// Jira property has no conditional write, so two claims on one work item whose updates overlap can
// lose one record (docs/CLAIM-LEASE-LIMITS.md, R7). Each claim now also writes its record once,
// under its own key, with FAIL_IF_EXISTS. No writer reads or writes back a value that another
// claim writes, so the write of one claim cannot remove the record of another claim.
//
// The list stays as it is written today (old data, sign-off and every other reader keep working).
// It is a cache that can miss a record. Readers join the list with the records of this store by
// claim id (mergeVerdicts).
//
// The key holds the time of the record in reverse order, so that a prefix query in key order gives
// the newest records first. The time comes from the record, which the progress record of the claim
// keeps, so every delivery of one claim writes the same key. A second delivery finds the key and
// does not write: the first write wins.

import { WhereConditions, kvs } from '@forge/kvs';
import { stripChecks } from './jira-evidence.js';

export const RECORD_PREFIX = 'verdict-record:';
// The same bound as the list: the newest 50 records of a work item are read.
export const RECORDS_READ = 50;
const FAR = 9e15; // larger than any time in milliseconds that a record can have

const prefixOf = (issueKey) => `${RECORD_PREFIX}${issueKey}:`;

export function recordKey(issueKey, record) {
  const ms = Date.parse(record?.at);
  if (!Number.isFinite(ms) || ms < 0) throw new Error('a verdict record must have a time (at)');
  if (typeof record?.claimId !== 'string' || !record.claimId) throw new Error('a verdict record must have a claim id');
  return `${prefixOf(issueKey)}${String(FAR - ms).padStart(16, '0')}:${record.claimId}`;
}

// Writes the record of one claim. Returns { written: true } for a new key and { written: false }
// when a delivery of the same claim wrote it before (first write wins). Any other storage error is
// thrown, so the caller does not report the verdict as stored.
export async function writeVerdictRecord(issueKey, record, store = kvs) {
  const key = recordKey(issueKey, record);
  try {
    await store.set(key, record, { keyPolicy: 'FAIL_IF_EXISTS' });
    return { written: true, key };
  } catch (error) {
    if (await store.get(key)) return { written: false, key };
    throw error;
  }
}

// The newest records of one work item, oldest first. `query` is injected in tests; it gets the
// prefix and the limit and returns the values in key order.
async function kvsQuery(prefix, limit) {
  const page = await kvs.query().where('key', WhereConditions.beginsWith(prefix)).limit(limit).getMany();
  return (page?.results ?? []).map((r) => r.value);
}
export async function readVerdictRecords(issueKey, { query = kvsQuery } = {}) {
  const values = await query(prefixOf(issueKey), RECORDS_READ);
  return (Array.isArray(values) ? values : [])
    .filter((r) => r && typeof r === 'object' && typeof r.claimId === 'string' && typeof r.at === 'string')
    .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
}

// The list joined with the records of the store, by claim id. A claim shows one time. Old data
// (a list and no records) gives the list unchanged. The list keeps its order; a claim that is
// only in the store goes in by its time. Only the newest entry keeps its checks and advice, as in
// the list, and at most 50 entries are kept.
export function mergeVerdicts(list, records) {
  const base = Array.isArray(list) ? list : [];
  const extra = (Array.isArray(records) ? records : []).filter((r) => r && typeof r === 'object');
  const lastIndex = new Map();
  base.forEach((v, i) => { if (typeof v?.claimId === 'string') lastIndex.set(v.claimId, i); });
  const listed = new Set(lastIndex.keys());
  const missing = extra.filter((r) => !listed.has(r.claimId));
  const hasDuplicate = base.some((v, i) => typeof v?.claimId === 'string' && lastIndex.get(v.claimId) !== i);
  if (!missing.length && !hasDuplicate) return base;
  // A claim that is in the list two times (R5) keeps its last place.
  const out = base.filter((v, i) => typeof v?.claimId !== 'string' || lastIndex.get(v.claimId) === i);
  const seen = new Set();
  for (const r of [...missing].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))) {
    if (seen.has(r.claimId)) continue;
    seen.add(r.claimId);
    const at = typeof r.at === 'string' ? r.at : '';
    const after = out.findIndex((v) => typeof v?.at === 'string' && v.at > at);
    out.splice(after < 0 ? out.length : after, 0, r);
  }
  const kept = out.slice(-50);
  return kept.map((v, i) => (i === kept.length - 1 ? v : stripChecks(v)));
}

// The verdicts that a reader shows: the list joined with the records of the store. Call it only
// after the caller passed the same browse check as today (the list was read as the user, or the
// work item was read as the user). A store error gives the list alone: the reader still works, and
// a record that is only in the store is not shown until the next read.
export async function verdictsForReader(issueKey, list, { readRecords = readVerdictRecords } = {}) {
  let records = [];
  try {
    records = await readRecords(issueKey);
  } catch (error) {
    console.log('verdict records not read', issueKey, error?.message);
  }
  return mergeVerdicts(list, records);
}
