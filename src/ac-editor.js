// The panel's AC editor (fresh-site path, option 1a, docs/DESIGN-FRESH-SITE.md). A person who can
// edit the work item types the AC lines ("AC1 | statement | check") and saves them. The app
// checks the lines with the create-ticket rules, writes the ticket spec (aat.ticket) as the user,
// keeping its other fields, and records the ACs with an audit event (recordAcsAction), so a judge
// on a fresh site needs no REST console. Pure logic with injected dependencies; src/resolvers.js
// wires it to Forge. The test names are kept as typed: no {TOKEN} rename.

import { recordAcsAction } from './approval-actions.js';
import { acLineErrors, parseAcLines } from './ticket-spec.js';
import { changedSince, withSpecLock } from './spec-lock.js';
import { adoptFromReviews } from './review.js';

const MAX_TEXT = 20000;

// deps: { canEdit(key), readSpec(key), writeSpec(key, spec) -> { ok, status }, readAcs(key),
// appendAudit(event), store }.
export async function saveAcsAction({ key, accountId, payload }, deps) {
  if (!accountId) return { ok: false, error: 'the person is not known' };
  const text = String(payload?.text ?? '');
  if (text.length > MAX_TEXT) return { ok: false, error: `the AC text is longer than ${MAX_TEXT} characters` };
  if (!(await deps.canEdit(key))) return { ok: false, error: 'only a person who can edit this work item can save its ACs' };
  const lineError = acLineErrors(text);
  if (lineError) return { ok: false, error: lineError };
  const acs = parseAcLines(text);
  if (!acs.length) return { ok: false, error: 'write at least one AC line, for example "AC1 | statement | test_passes(test_name)"' };
  // The read, the write and the record run under the lock of the work item (src/spec-lock.js), so
  // two saves or a save and an adoption run one after the other.
  return withSpecLock(key, deps.store, async () => {
    const current = await deps.readSpec(key);
    const changed = changedSince(payload, current);
    if (changed) return changed;
    const spec = current ?? {};
    const next = { ...spec, version: spec.version ?? 1, acceptanceCriteria: acs };
    const put = await deps.writeSpec(key, next);
    if (!put?.ok) return { ok: false, error: `Jira refused the ACs (HTTP ${put?.status ?? 'unknown'}).` };
    // The saved ACs are recorded by the person who saved them (audit event acs.recorded).
    const recorded = await recordAcsAction({ key, accountId }, deps);
    if (!recorded.ok) return { ok: false, error: `The ACs were saved, but not recorded: ${recorded.error}` };
    return { ok: true, count: acs.length, acsAuditSeq: recorded.auditSeq };
  });
}

// A human adopts a proposed check from a review (DESIGN 14a), from the panel. The read of the spec,
// the write as the user, the audit event and the record of the new ACs run under the lock of the
// work item (src/spec-lock.js; review of 7 Dec, site c). deps: { readSpec(key), readReviews(key),
// writeSpec(key, spec) -> { ok, status }, appendAudit(event), recordAcs({ key, accountId }), store }.
export async function adoptCheckAction({ key, accountId, payload }, deps) {
  return withSpecLock(key, deps.store, async () => {
    const [current, reviews] = await Promise.all([deps.readSpec(key), deps.readReviews(key)]);
    const changed = changedSince(payload, current);
    if (changed) return changed;
    const result = adoptFromReviews({ key, ...(current ?? {}) }, reviews, {
      prNumber: Number(payload?.prNumber), testName: String(payload?.testName ?? ''), reason: payload?.reason,
    });
    if (!result.ok) return result;
    const { key: _, ...next } = result.spec;
    const put = await deps.writeSpec(key, next);
    if (!put?.ok) return { ok: false, error: `Jira refused the change (HTTP ${put?.status ?? 'unknown'}).` };
    const audit = await deps.appendAudit({ actor: accountId, event: 'check.adopted', data: {
      key, ac: result.proposal.ac, testName: result.proposal.testName, prNumber: Number(payload?.prNumber), reason: String(payload.reason).trim() } });
    // The adoption changes the ACs on purpose, so the person's action also records the new ACs.
    const recorded = await deps.recordAcs({ key, accountId });
    return { ok: true, auditSeq: audit.seq, acsAuditSeq: recorded.ok ? recorded.auditSeq : null };
  });
}
