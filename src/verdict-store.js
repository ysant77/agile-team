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

// Older records drop their checks and their review advice, so the property stays small.
export function stripChecks(record) {
  if (!record || typeof record !== 'object' || !('checks' in record || 'advice' in record)) return record;
  const { checks: _, advice: __, ...rest } = record;
  return rest;
}

export const RECORD_PREFIX = 'verdict-record:';
// The same bound as the list: the newest 50 records of a work item are read.
export const RECORDS_READ = 50;
const FAR = 9e15; // larger than any time in milliseconds that a record can have

// The helpers below are shared by every list of one work item that more than one writer extends
// (verdicts, reviews, not-checked outcomes; review of 7 Dec, shared values). Each record has its
// own key: <prefix><work item key>:<time in reverse order>:<id>. A prefix query in key order gives
// the newest records first.
const itemPrefix = (prefix, issueKey) => `${prefix}${issueKey}:`;
export function itemRecordKey(prefix, issueKey, id, at) {
  const ms = Date.parse(at);
  if (!Number.isFinite(ms) || ms < 0) throw new Error('a stored record must have a time (at)');
  if (typeof id !== 'string' || !id) throw new Error('a stored record must have an id');
  return `${itemPrefix(prefix, issueKey)}${String(FAR - ms).padStart(16, '0')}:${id}`;
}

// Writes one record once (FAIL_IF_EXISTS). { written: false } when the key was written before:
// the first write wins. Any other storage error is thrown.
export async function writeItemRecord(prefix, issueKey, id, at, value, store = kvs) {
  const key = itemRecordKey(prefix, issueKey, id, at);
  try {
    await store.set(key, value, { keyPolicy: 'FAIL_IF_EXISTS' });
    return { written: true, key };
  } catch (error) {
    if (await store.get(key)) return { written: false, key };
    throw error;
  }
}

async function kvsQuery(prefix, limit) {
  const page = await kvs.query().where('key', WhereConditions.beginsWith(prefix)).limit(limit).getMany();
  return (page?.results ?? []).map((r) => r.value);
}
const byAt = (a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
// The newest `limit` records of one work item, oldest first. `query` is injected in tests; it
// gets the prefix and the limit and returns the values in key order.
export async function readItemRecords(prefix, issueKey, limit, { query = kvsQuery } = {}) {
  const values = await query(itemPrefix(prefix, issueKey), limit);
  return (Array.isArray(values) ? values : []).filter((r) => r && typeof r === 'object' && typeof r.at === 'string').sort(byAt);
}

export const recordKey = (issueKey, record) => {
  if (typeof record?.claimId !== 'string' || !record.claimId) throw new Error('a verdict record must have a claim id');
  try {
    return itemRecordKey(RECORD_PREFIX, issueKey, record.claimId, record?.at);
  } catch {
    throw new Error('a verdict record must have a time (at)');
  }
};

// Writes the record of one claim. The key comes from the stored decision, so every delivery of
// one claim writes the same key; a second delivery does not write (first write wins).
export async function writeVerdictRecord(issueKey, record, store = kvs) {
  recordKey(issueKey, record); // checks the claim id and the time
  return writeItemRecord(RECORD_PREFIX, issueKey, record.claimId, record.at, record, store);
}

export async function readVerdictRecords(issueKey, { query } = {}) {
  const records = await readItemRecords(RECORD_PREFIX, issueKey, RECORDS_READ, query ? { query } : {});
  return records.filter((r) => typeof r.claimId === 'string');
}

// A list joined with the records of the store, by id (idOf). An entry shows one time. Old data (a
// list and no records) gives the list unchanged. The list keeps its order; an entry that is only in
// the store goes in by its time. At most `max` entries are kept; `finish` maps the result.
export function mergeItems(list, records, { idOf, max, finish = (out) => out }) {
  const base = Array.isArray(list) ? list : [];
  const extra = (Array.isArray(records) ? records : []).filter((r) => r && typeof r === 'object' && typeof idOf(r) === 'string');
  const idIn = (v) => (v && typeof v === 'object' ? idOf(v) : undefined);
  const lastIndex = new Map();
  base.forEach((v, i) => { if (typeof idIn(v) === 'string') lastIndex.set(idIn(v), i); });
  const missing = extra.filter((r) => !lastIndex.has(idOf(r)));
  const hasDuplicate = base.some((v, i) => typeof idIn(v) === 'string' && lastIndex.get(idIn(v)) !== i);
  if (!missing.length && !hasDuplicate) return base;
  // An entry that is in the list two times (R5) keeps its last place.
  const out = base.filter((v, i) => typeof idIn(v) !== 'string' || lastIndex.get(idIn(v)) === i);
  const seen = new Set();
  // Newest first, so that of two records with one id the newest is kept.
  for (const r of [...missing].sort(byAt).reverse()) {
    if (seen.has(idOf(r))) continue;
    seen.add(idOf(r));
    const at = typeof r.at === 'string' ? r.at : '';
    const after = out.findIndex((v) => typeof v?.at === 'string' && v.at > at);
    out.splice(after < 0 ? out.length : after, 0, r);
  }
  return finish(out.slice(-max));
}

// The verdicts: by claim id, at most 50, and only the newest entry keeps its checks and advice, as
// in the list.
export const mergeVerdicts = (list, records) => mergeItems(list, records, {
  idOf: (r) => r.claimId, max: 50, finish: (kept) => kept.map((v, i) => (i === kept.length - 1 ? v : stripChecks(v))),
});

// A list that a reader shows, joined with the records of the store. Call it only after the caller
// passed the same browse check as today (the list was read as the user, or the work item was read
// as the user). A store error gives the list alone: the reader still works, and a record that is
// only in the store is not shown until the next read.
async function joinForReader(issueKey, list, readRecords, merge) {
  let records = [];
  try {
    records = await readRecords(issueKey);
  } catch (error) {
    console.log('stored records not read', issueKey, error?.message);
  }
  return merge(list, records);
}

export async function verdictsForReader(issueKey, list, { readRecords = readVerdictRecords } = {}) {
  return joinForReader(issueKey, list, readRecords, mergeVerdicts);
}

// The reviews of a work item (aat.reviews, written by record-review; review of 7 Dec, site a):
// the same cure as the verdicts. Each saved review is also one record under its own key; the list
// is a cache; readers join both. A review is known by its pull request, its time and the hash of
// the reply.
export const REVIEW_PREFIX = 'review-record:';
export const REVIEWS_KEPT = 20;
export const reviewId = (r) => (Number.isInteger(r?.prNumber) && typeof r?.at === 'string' ? `${r.prNumber}|${r.at}|${r.raw?.hash ?? ''}` : undefined);
export async function writeReviewRecord(issueKey, record, store = kvs) {
  if (!Number.isInteger(record?.prNumber)) throw new Error('a review record must have a pull request number');
  const id = `${record.prNumber}-${String(record.raw?.hash ?? 'none').replace(/[^A-Za-z0-9]/g, '').slice(0, 16)}`;
  return writeItemRecord(REVIEW_PREFIX, issueKey, id, record.at, record, store);
}
export async function readReviewRecords(issueKey, { query } = {}) {
  const records = await readItemRecords(REVIEW_PREFIX, issueKey, REVIEWS_KEPT, query ? { query } : {});
  return records.filter((r) => reviewId(r) !== undefined);
}
export const mergeReviews = (list, records) => mergeItems(list, records, { idOf: reviewId, max: REVIEWS_KEPT });
export async function reviewsForReader(issueKey, list, { readRecords = readReviewRecords } = {}) {
  return joinForReader(issueKey, list, readRecords, mergeReviews);
}

// The not-checked outcomes of a work item (a claim that GitHub could not answer; src/verify-claim.js;
// review of 7 Dec, site b): the same cure. Each outcome is also one record under its own key; the
// list not-checked:<work item key> is a cache; the panel joins both. Two outcomes of one claim (a
// retry after a failed save) show one time: the newest.
export const NOT_CHECKED_PREFIX = 'not-checked-record:';
export const NOT_CHECKED_KEPT = 5;
export async function writeNotCheckedRecord(issueKey, entry, store = kvs) {
  return writeItemRecord(NOT_CHECKED_PREFIX, issueKey, entry?.claimId, entry?.at, entry, store);
}
export async function readNotCheckedRecords(issueKey, { query } = {}) {
  const records = await readItemRecords(NOT_CHECKED_PREFIX, issueKey, NOT_CHECKED_KEPT, query ? { query } : {});
  return records.filter((r) => typeof r.claimId === 'string');
}
export const mergeNotChecked = (list, records) => mergeItems(list, records, { idOf: (r) => r.claimId, max: NOT_CHECKED_KEPT });
export async function notCheckedForReader(issueKey, list, { readRecords = readNotCheckedRecords } = {}) {
  return joinForReader(issueKey, list, readRecords, mergeNotChecked);
}
