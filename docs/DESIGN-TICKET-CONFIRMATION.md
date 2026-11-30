# Design note: a person confirms the exact ticket draft (24 Nov 2026; middle way built)

Review of 24 Nov, finding "the human-approved specification and the model-provided request can
diverge" (P1). This note records what the platform guarantees, what the app guarantees today, and
a design that binds a person's approval to the exact draft. The middle way (below) is built; see
"What is built" at the end.

## What the platform states (public Forge docs, read on 24 Nov 2026)

Pages: the `rovo:action` module reference (updated 3 Aug 2026) and the `rovo:agent` module
reference (updated 2 Oct 2026).

- `actionVerb` is one of `GET`, `CREATE`, `UPDATE`, `DELETE`, `TRIGGER`. The only behaviour the
  pages state: an agent started by an automation rule does not invoke an action whose verb is not
  `GET`.
- Neither page says that Rovo asks the user to confirm a `CREATE` action, or that a confirmation
  is enforced. Neither says that the function gets a confirmation flag, the confirmed inputs or the
  person who confirmed.
- The action page says the model extracts the inputs, which "leaves it subject to hallucination",
  and that an app must not use inputs for checks such as authorization. The function's `context`
  holds the user's `accountId`.

So, for the app: a confirmation in the chat, if Rovo shows one, is not visible to the code and is
not a control the code can rely on.

## What the app guarantees today (`src/index.js`, `createTicket`)

- Jira checks the create permission: the call is made as the user (`asUser`).
- Every input is checked before any Jira call; every number in the draft must be in `request`
  (`ticketGrounding`). `request` comes from the model, so a model that adds a number to `request`
  passes (documented limit).
- One work item per draft and person within 24 hours (idempotency key), and an audit event
  `ticket.created`.
- Not guaranteed: that a person saw and accepted this exact draft.

## Design: the person confirms the stored draft in the app, not in the chat

1. The `create-ticket` action no longer creates. It stores the checked draft as
   `ticket-draft:<id>` with the caller from `context.accountId`, the draft's hash (canonical JSON),
   a time limit (for example 30 minutes) and the state `pending`. It returns the draft id and the
   text of the draft. Audit event `ticket.drafted` with the hash.
2. The panel (or a global page) lists the caller's pending drafts. A person presses **Create** on
   one. The resolver checks: the draft exists and is `pending`, it is not expired, the person is
   the one who drafted it (`context.accountId`, never an input), and the stored hash matches the
   stored draft. Then it creates the work item as that person, with exactly the stored fields, and
   writes `ticket.created` with the draft hash (one event per draft: `appendAuditOnce`).
3. A changed draft is a new draft with a new hash; a confirmed draft cannot be changed.
4. **Reject** marks the draft `rejected` with an audit event. Expired drafts are never created.

What it gives: the work item is exactly what a person saw in the app and chose, and the audit
names that person and the hash. What it does not give: that the draft matches what the user said
in the chat. The grounding check stays, and the draft page shows `request` beside the draft so the
person can compare them.

## Cost and choice

- One more click and one more screen for every ticket; this adds setup friction for a judge.
- A middle way: keep direct creation for drafts with no number, threshold or money label, and
  require the app confirmation only for those (the cases the grounding rule exists for).
- No new scope: the panel already writes issue properties as the user; `kvs` holds the drafts.
- Owner decision needed: build it, build the middle way, or keep the documented limit.

## Test plan (when built)

- An action call stores a draft and creates nothing; no Jira POST.
- Create by another account, after expiry, twice, or for a draft whose stored body was changed:
  refused, no Jira POST; the second Create returns the first work item.
- The created issue's fields equal the stored draft; `ticket.created` carries the draft hash.

## What is built (24 Nov 2026, owner decision: the middle way)

- `src/ticket-draft.js`. A draft needs a person's confirmation when its summary, description or
  AC lines have a digit (narrowed to an amount of money on 30 Nov, see below), a currency code
  (EUR, USD, JPY, ...) or a currency symbol, or when it carries the label `money_semantics`. The
  story points and the finding note that the app adds are not read for this.
- `create-ticket` (`src/index.js`): such a draft is stored as `ticket-draft:<id>` with the caller
  (`currentAccountId`), its hash, the request text, a 30-minute limit and the state `pending`, with
  the audit event `ticket.drafted`. Nothing is created; the result says `pending: true` and tells
  the person where to confirm. Any other draft is created at once, as before.
- The issue panel shows "Drafts waiting for you": each pending draft of the viewer, the request
  beside it, why it waits, and **Create** and **Reject**. The resolvers `getTicketDrafts`,
  `confirmTicketDraft` and `rejectTicketDraft` take the person from `context.accountId`, never
  from an input.
- Create checks: the draft exists, the person drafted it, it is `pending` and not expired, and the
  stored draft still has its hash. It then creates exactly the stored fields as that person, with
  the same once-per-draft rule as before; `ticket.created` carries `draftHash`, and
  `ticket.draft_confirmed` names the draft, the hash and the work item. A second Create returns
  the first work item. A failed create leaves the draft `pending`. Reject writes
  `ticket.draft_rejected`.
- No manifest change. Limit: the action's description in `manifest.yml` still says "Creates a Jira
  work item"; the result of a stored draft says that it is not created yet, and the agent passes
  that on. Changing the description is a manifest change.
- Tests: `test/ticket-draft.test.js`, `test/ticket-draft-flow.test.js`, `test/panel-drafts.test.js`.

## Narrowed to money (30 Nov 2026, owner decision)

- A digit alone no longer holds a draft. A plain number (a count, a date, a time, a version) is
  created at once, as any other draft. The grounding check still refuses a number that is not in
  the request.
- A draft waits when its summary, description or AC lines have an amount of money (a number
  directly before or after a currency code or symbol, with at most one space: `10000 EUR`,
  `EUR 2.50`, `€5`, `5 €`, `$1,234.50`), a currency code or symbol, or when it carries the label
  `money_semantics`. The reason that the panel shows is "an amount of money" in place of
  "a number".
- Limit: a money value with no currency and no money label (for example "a transfer above
  10000") does not wait. The grounding check still asks that the number is in the request.
  (Made narrower on 30 Nov; see the next section.)
- No manifest change.

## A number in a money context (30 Nov 2026, owner request)

- A draft also waits when one sentence of its summary or description, or one AC line, has a money
  word and a number of two or more digits (with `,` or `.` as separators: `10000`, `1,250`,
  `10.000`, `2.50`). The reason that the panel shows is "a number in a money context".
- The money words are one constant, `MONEY_WORDS` in `src/ticket-draft.js`: transfer, payment, pay,
  amount, balance, fee, charge, refund, deposit, withdraw and withdrawal, limit, overdraft,
  interest, price, cost, salary, invoice, credit, debit, each as a whole word with its plain
  inflections. It is a word list, not a parser.
- "limit" is kept. A number directly before a count or time word ("50 requests", "30 seconds",
  "20 customers": `NOT_MONEY_AFTER`) is not money, so "a limit of 50 requests per minute" does not
  wait and "the overdraft limit is 2000" waits. A number directly after an id word ("PR 21",
  "HTTP 404", "version 2", "page 2": `NOT_MONEY_BEFORE`) is not money either. A date (`2026-12-01`),
  a time (`02:15`), a version (`2.4.1`), a work item key (`BANK-14`) and `#21` do not have the
  number shape.
- What still does not wait: a money value with no money word in its sentence and no currency (for
  example "a cap of 10000 per day"); a one-digit number ("a fee of 5"); a money word in one sentence
  and the number in the next sentence or AC line; a money word that is not in the list ("tariff",
  "wage", "budget"). Each of these is still checked by the grounding rule (the number must be in
  the request).
- A word of the list in a sense that is not money ("an interest in 20 topics") makes a draft wait.
  That costs one more click; it does not create a wrong work item.
- No manifest change; `decide()` does not change.

