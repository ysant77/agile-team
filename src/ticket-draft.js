// Narrow ticket confirmation (owner decision 24 Nov; docs/DESIGN-TICKET-CONFIRMATION.md, middle
// way; narrowed to money by the owner decision of 30 Nov). Rovo does not tell the code that a person
// confirmed a CREATE action. So a draft that states an amount of money, a number in a money context,
// a currency or a money label is stored, not created; the person who drafted it creates
// exactly the stored draft from the panel. Other drafts are created at once, as before. Pure logic
// with injected dependencies: { store, appendAudit, create(draft, by), now() }.

import { updateValue, withValueLock } from './value-lock.js';
import { randomUUID } from 'node:crypto';
import { canonical, sha256 } from './audit.js';

export const DRAFT_TTL_MS = 30 * 60 * 1000;
const MAX_PER_PERSON = 20;
const draftKey = (id) => `ticket-draft:${id}`;
const byKey = (accountId) => `ticket-drafts-by:${accountId}`;
const CODES = 'EUR|USD|GBP|SGD|JPY|KRW|BHD|KWD|CHF|INR|CNY|AUD|CAD';
const SYMBOLS = '[€$£¥₹]';
const CURRENCY = new RegExp(`\\b(?:${CODES})\\b|${SYMBOLS}`);
// An amount of money: a number directly before or after a currency code or symbol, with at most
// one space between them ("10000 EUR", "EUR 2.50", "€5", "5 €", "$1,234.50").
const AMOUNT = new RegExp(`(?:\\b(?:${CODES})|${SYMBOLS})\\s?[-+]?\\d|\\d[\\d,.]*\\s?(?:(?:${CODES})\\b|${SYMBOLS})`);
const MONEY_LABELS = ['money_semantics'];

// Owner request of 30 Nov: a number in a money context, with no currency. This is a WORD LIST and a
// number shape, not a parser: a sentence (or one AC line) with one of these words, as a whole word
// with its plain inflections, and a number of two or more digits (with "," or "." as separators).
const MONEY_WORDS = [
  'transfer', 'transfers', 'transferred', 'transferring', 'payment', 'payments', 'pay', 'pays', 'paid', 'paying',
  'amount', 'amounts', 'balance', 'balances', 'fee', 'fees', 'charge', 'charges', 'charged', 'charging',
  'refund', 'refunds', 'refunded', 'deposit', 'deposits', 'deposited', 'withdraw', 'withdraws', 'withdrawn', 'withdrew',
  'withdrawal', 'withdrawals', 'limit', 'limits', 'overdraft', 'overdrafts', 'interest', 'price', 'prices', 'priced',
  'cost', 'costs', 'salary', 'salaries', 'invoice', 'invoices', 'invoiced', 'credit', 'credits', 'credited',
  'debit', 'debits', 'debited',
];
// A number directly after one of these words is an id, a status or a position, not money.
const NOT_MONEY_BEFORE = ['pr', 'http', 'status', 'version', 'page', 'line', 'port', 'step', 'attempt', 'issue', 'ticket', 'ac', 'row', 'id'];
// A number directly before one of these words is a count or a time, not money ("a limit of 50
// requests", "within 30 seconds", "the balance of the last 20 customers").
const NOT_MONEY_AFTER = ['s', 'ms', 'sec', 'second', 'seconds', 'min', 'minute', 'minutes', 'h', 'hour', 'hours', 'day', 'days',
  'week', 'weeks', 'month', 'months', 'year', 'years', 'time', 'times', 'request', 'requests', 'call', 'calls', 'item', 'items',
  'row', 'rows', 'page', 'pages', 'user', 'users', 'customer', 'customers', 'account', 'accounts', 'attempt', 'attempts',
  'retry', 'retries', 'character', 'characters', 'line', 'lines', 'record', 'records', 'entry', 'entries', 'result', 'results',
  'test', 'tests', 'column', 'columns', 'digit', 'digits', 'word', 'words'];
// "1,250", "10.000", "2.50", "10000": digits with "," or "." between groups; two digits or more.
const NUMBER = /^(?:\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:[.,]\d+)?)$/;

function sentences(text) {
  return String(text ?? '').split(/\n|[.!?;](?=\s|$)/).map((x) => x.trim()).filter(Boolean);
}

function moneyContext(sentence) {
  const tokens = sentence.split(/\s+/).map((t) => t.replace(/^[("'[]+|[)"'\],:!?]+$/g, ''));
  const words = tokens.map((t) => t.toLowerCase());
  if (!words.some((w) => MONEY_WORDS.includes(w))) return false;
  return tokens.some((t, i) => NUMBER.test(t) && t.replace(/\D/g, '').length >= 2
    && !NOT_MONEY_BEFORE.includes(words[i - 1]) && !NOT_MONEY_AFTER.includes(words[i + 1]));
}

// Why this draft needs a person's confirmation in the app; empty when it does not. Only the text
// that a person or the agent wrote is read (summary, description, AC lines), not the story points
// and not the finding note that the app adds.
export function needsConfirmation(draft) {
  const parts = [draft?.summary, draft?.description, ...(Array.isArray(draft?.acceptanceCriteria) ? draft.acceptanceCriteria.map((a) => a?.text) : [])]
    .map((t) => String(t ?? ''));
  const text = parts.join('\n');
  const why = [];
  // Owner decision 30 Nov: a plain number (a count, a date, a time, a version) does not hold a
  // draft; only an amount of money, a currency or a money label does.
  if (AMOUNT.test(text)) why.push('an amount of money');
  else if (parts.some((p) => sentences(p).some(moneyContext))) why.push('a number in a money context');
  if (CURRENCY.test(text)) why.push('a currency');
  for (const label of MONEY_LABELS) if ((draft?.labels ?? []).includes(label)) why.push(`the label ${label}`);
  return why;
}

const hashOf = (draft) => sha256(canonical(draft));

export async function storeDraft({ by, draft, request, findingId = null }, deps) {
  const draftId = randomUUID();
  const hash = hashOf(draft);
  const at = deps.now();
  const record = { draftId, by, draft, hash, request: String(request ?? ''), findingId, state: 'pending', at, expiresAt: at + DRAFT_TTL_MS };
  await deps.store.set(draftKey(draftId), record);
  // The list of a person's drafts is read and written back under its lock (src/value-lock.js;
  // review of 7 Dec, shared values, site d), so two drafts at the same time both stay listed.
  await updateValue(deps.store, byKey(by), (ids) => [...(Array.isArray(ids) ? ids : []), draftId].slice(-MAX_PER_PERSON));
  const audit = await deps.appendAudit({ actor: by, event: 'ticket.drafted', data: { draftId, hash, projectKey: draft.projectKey, why: needsConfirmation(draft) } });
  return { ok: true, pending: true, draftId, hash, auditSeq: audit.seq };
}

// The person's pending drafts that have not expired, newest last.
export async function listDrafts(accountId, deps) {
  if (!accountId) return [];
  const ids = (await deps.store.get(byKey(accountId))) ?? [];
  const out = [];
  for (const id of Array.isArray(ids) ? ids : []) {
    const r = await deps.store.get(draftKey(id));
    if (r && r.by === accountId && r.state === 'pending' && deps.now() <= r.expiresAt) {
      out.push({ draftId: r.draftId, draft: r.draft, request: r.request, expiresAt: r.expiresAt, why: needsConfirmation(r.draft) });
    }
  }
  return out;
}

// A draft moves out of "pending" one time only: the read of its state and the write of the new
// state run under the lock of the draft (review of 7 Dec, site d), so a Create and a Reject at the
// same time cannot both go on. Returns null when the move was made, else the state found.
async function leavePending(deps, draftId, next) {
  return withValueLock(deps.store, draftKey(draftId), async () => {
    const now = await deps.store.get(draftKey(draftId));
    if (now?.state !== 'pending') return now?.state ?? 'gone';
    await deps.store.set(draftKey(draftId), { ...now, state: next });
    return null;
  });
}

// Common checks of Create and Reject. Returns { record } or { error }.
async function openDraft(draftId, accountId, deps) {
  if (!accountId) return { error: 'the person is not known' };
  const record = typeof draftId === 'string' && draftId ? await deps.store.get(draftKey(draftId)) : null;
  if (!record) return { error: 'there is no draft with this id' };
  if (record.by !== accountId) return { error: 'only the person who drafted it can create or reject this draft' };
  return { record };
}

export async function confirmDraft({ draftId, accountId }, deps) {
  const { record, error } = await openDraft(draftId, accountId, deps);
  if (error) return { ok: false, error };
  if (record.state === 'created') return { ok: true, key: record.key, duplicate: true, note: `This draft was already created as ${record.key}.` };
  if (record.state === 'rejected') return { ok: false, error: 'this draft was rejected; ask the agent for a new draft' };
  if (record.state === 'creating') return { ok: false, error: 'this draft is being created now; check Jira before you try again' };
  if (deps.now() > record.expiresAt) return { ok: false, error: 'this draft has expired; ask the agent for a new draft' };
  if (hashOf(record.draft) !== record.hash) return { ok: false, error: 'the stored draft changed after it was drafted, so it is not created' };
  const found = await leavePending(deps, draftId, 'creating');
  if (found) return { ok: false, error: found === 'created' ? `this draft was already created; check Jira` : `this draft is ${found}; check Jira before you try again` };
  let result;
  try {
    result = await deps.create(record.draft, accountId);
  } catch (e) {
    await deps.store.set(draftKey(draftId), { ...record, state: 'pending' });
    throw e;
  }
  if (!result?.ok) {
    await deps.store.set(draftKey(draftId), { ...record, state: 'pending' });
    return result ?? { ok: false, error: 'the work item was not created' };
  }
  await deps.store.set(draftKey(draftId), { ...record, state: 'created', key: result.key });
  const audit = await deps.appendAudit({ actor: accountId, event: 'ticket.draft_confirmed', data: { draftId, hash: record.hash, key: result.key } });
  return { ...result, draftId, confirmAuditSeq: audit.seq };
}

export async function rejectDraft({ draftId, accountId }, deps) {
  const { record, error } = await openDraft(draftId, accountId, deps);
  if (error) return { ok: false, error };
  if (record.state !== 'pending') return { ok: false, error: `this draft is ${record.state}` };
  const found = await leavePending(deps, draftId, 'rejected');
  if (found) return { ok: false, error: `this draft is ${found}` };
  const audit = await deps.appendAudit({ actor: accountId, event: 'ticket.draft_rejected', data: { draftId, hash: record.hash } });
  return { ok: true, auditSeq: audit.seq };
}
