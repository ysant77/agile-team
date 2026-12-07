import api, { route } from '@forge/api';
import { reviewsForReader, stripChecks } from './verdict-store.js';

const asApp = (path, options) => api.asApp().requestJira(path, options);

// A field value as the verifier compares it: an option's value or name, or the plain value.
function plainValue(v) {
  if (v === null || v === undefined) return v;
  if (typeof v === 'object') return v.value ?? v.name ?? v.key ?? JSON.stringify(v);
  return v;
}

// Ticket data for the verifier, read as the app. requestJira is injected in tests.
export async function collectJira(issueKey, requestJira = asApp) {
  const response = await requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=issuetype,status,subtasks,issuelinks,labels&properties=aat.ticket,aat.signoff`,
  );
  if (!response.ok) throw new Error(`Jira issue ${issueKey}: HTTP ${response.status}`);
  const issue = await response.json();
  const spec = issue.properties?.['aat.ticket'] ?? {};
  const links = (issue.fields?.issuelinks ?? []).flatMap((l) => {
    if (l.inwardIssue) {
      return [{ type: l.type?.inward, key: l.inwardIssue.key, statusCategory: l.inwardIssue.fields?.status?.statusCategory?.key }];
    }
    if (l.outwardIssue) {
      return [{ type: l.type?.outward, key: l.outwardIssue.key, statusCategory: l.outwardIssue.fields?.status?.statusCategory?.key }];
    }
    return [];
  });
  // field_equals compares Jira fields by id; read only the fields the ACs name.
  const names = [...new Set((spec.acceptanceCriteria ?? [])
    .filter((a) => a.check?.type === 'field_equals' && a.check.args?.[0])
    .map((a) => String(a.check.args[0])))];
  let fields = {};
  if (names.length) {
    const read = await requestJira(route`/rest/api/3/issue/${issueKey}?fields=${names.join(',')}`);
    if (!read.ok) throw new Error(`Jira fields of ${issueKey}: HTTP ${read.status}`);
    const got = (await read.json()).fields ?? {};
    fields = Object.fromEntries(names.filter((n) => n in got).map((n) => [n, plainValue(got[n])]));
  }
  return {
    key: issue.key,
    type: issue.fields?.issuetype?.name,
    labels: issue.fields?.labels ?? [],
    fields,
    status: issue.fields?.status?.name,
    subtasks: (issue.fields?.subtasks ?? []).map((s) => ({
      key: s.key,
      statusCategory: s.fields?.status?.statusCategory?.key,
    })),
    links,
    acceptanceCriteria: spec.acceptanceCriteria ?? [],
    preRegistered: spec.preRegistered,
    domain: spec.domain,
    // A person's sign-off of the merged change, for high-stake domains (aat.signoff).
    signoff: issue.properties?.['aat.signoff'] ?? null,
    approvedTestRemovals: spec.approvedTestRemovals ?? [],
  };
}

// Stored reviews (aat.reviews, written by record-review), joined with the review records of the
// app's store (review of 7 Dec, site a). No property and no record means no review. Read as the
// app: the verifier reads them for the advice of a verdict.
export async function collectReviews(issueKey, requestJira = asApp, { readRecords } = {}) {
  const response = await requestJira(route`/rest/api/3/issue/${issueKey}/properties/aat.reviews`);
  if (response.status !== 404 && !response.ok) throw new Error(`Jira reviews of ${issueKey}: HTTP ${response.status}`);
  const value = response.status === 404 ? [] : (await response.json()).value;
  return reviewsForReader(issueKey, Array.isArray(value) ? value : [], readRecords ? { readRecords } : {});
}

// Older records drop their checks and their review advice (src/verdict-store.js).
export { stripChecks };

// The list is read and written back, so a write must come soon after its read: beforeWrite (the
// lease fence of src/verify-claim.js) runs between the two and can stop the write. A delivery that
// lost its lease while it read the list then does not write an old list over newer entries
// (review of 4 Dec, R6). The fence and the PUT are still two steps: the window is smaller, not zero.
// Two different claims can still overlap here and lose one record (R7). Since 7 Dec the list is a
// cache: each claim also writes its own record (src/verdict-store.js), and the readers join both.
export async function addVerdictProperty(issueKey, verdict, { beforeWrite } = {}) {
  const path = route`/rest/api/3/issue/${issueKey}/properties/aat.verdicts`;
  const current = await api.asApp().requestJira(path);
  const list = current.ok ? ((await current.json()).value ?? []) : [];
  // Only the newest verdict keeps its checks and advice, so 50 records stay inside the size limit.
  const next = [...list.map(stripChecks), verdict].slice(-50);
  if (beforeWrite) await beforeWrite();
  const put = await api.asApp().requestJira(path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(next),
  });
  return put.ok;
}

// Set 8 Y08: the last removal of a high-stake mark from the labels, from the issue changelog (read
// as the app; read:jira-work). Returns { mark, by, at } or null (no removal found, or not readable).
// The verifier reads it only when a mark kept with the AC record is gone at the claim.
export async function readMarkRemoval(issueKey, marks, requestJira = asApp) {
  const wanted = new Set((marks ?? []).map((m) => String(m).toLowerCase()));
  let found = null;
  for (let startAt = 0; startAt < 1000; startAt += 100) {
    let response;
    try {
      response = await requestJira(route`/rest/api/3/issue/${issueKey}/changelog?startAt=${startAt}&maxResults=100`);
    } catch {
      return null;
    }
    if (!response.ok) return null;
    const body = await response.json();
    for (const h of body.values ?? []) {
      for (const item of h.items ?? []) {
        if (item.field !== 'labels') continue;
        const before = String(item.fromString ?? '').toLowerCase().split(/\s+/).filter(Boolean);
        const after = new Set(String(item.toString ?? '').toLowerCase().split(/\s+/).filter(Boolean));
        for (const mark of before) {
          if (wanted.has(mark) && !after.has(mark)) found = { mark, by: h.author?.accountId ?? null, at: h.created ?? null };
        }
      }
    }
    if (body.isLast !== false || !(body.values ?? []).length) break;
  }
  return found;
}

