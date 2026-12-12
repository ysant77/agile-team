# Claim lease: what is covered and what is a residual race (4 Dec 2026; R1 and R6 fixed 4 Dec; R7 closed 7 Dec)

The app does not claim exactly-once. One claim gets one verdict in the normal case and in the
failure cases that the tests below cover. Some interleavings can still give a second side effect.
This page lists them.

## How a claim runs

`verifyClaim` (`src/verify-claim.js`) runs one claim job from the queue. The queue delivers a job
again when it throws.

- **Lease.** The key `claim-lease:<claim id>` holds a token for one delivery. A delivery takes it
  with `FAIL_IF_EXISTS`. A stale lease (older than `LEASE_MS`, 5 minutes) is taken over with one
  atomic swap (`returnValue: 'PREVIOUS'`). The lease is not renewed.
- **Fence.** Before each side effect and before each write of the progress record, the delivery
  reads the lease and stops if the token is not its own.
- **Progress record.** The key `claim-progress:<claim id>` holds the decision and the steps that
  are done. A retry reuses the stored decision and skips the steps that are done.
- **Audit event.** `appendAuditOnce` writes one event for each claim and step (operation key
  `audit-op:<op id>`).
- **Comment marker.** Each verdict comment ends with `[verdict <claim id>]`. Before a post, every
  attempt searches the work item for the marker.

Forge KVS has no compare-and-set for a plain key. The conditional transaction applies only to
custom entities, which need a manifest change. So a fence and then a write is not one atomic step,
and the delete of the lease in `finally` is a read and then a delete.

## What the tests cover

Two test files run the real `verifyClaim` and the real audit chain against a store double. The
store double has the two KVS behaviours that the code uses. A test can stop a delivery at an exact
point, make its lease stale, and start other deliveries.

`test/claim-lease-interleavings.test.js` (from 1 Dec):

| Interleaving | Result |
|---|---|
| Two deliveries read the same stale lease | Safe: one runs the claim, the other retries and reuses it |
| A delivery read no progress before another delivery finished | Safe: the claim is not decided again |
| C02-a: a delivery waits on Jira while its lease is taken over | Safe since 1 Dec: the fence stops its save |
| C02-b: the lease is taken over during `decide()` | Safe since 1 Dec: the fence stops its write |
| The comment lands, the reply is lost | Safe: the retry finds the marker |
| The reply is lost and the next save fails | Safe: one comment |
| A crash after the audit event, before the progress save | Safe: the retry reuses the event |
| A crash before the operation key names the event | Safe: the retry finds the event |
| A crash after the audit head write fails | Safe: the event is kept and reused |
| The stale delivery's retry after a takeover | Safe: no write, no comment |

`test/claim-lease-residual-races.test.js` (4 Dec). Each test asserts the actual result:

| Interleaving | Result | Visible effect |
|---|---|---|
| R1. A delivery stops between its fence and its progress write; another delivery takes the lease and ends | Safe since the fix of 4 Dec (was a residual race) | The progress write is a swap that returns the record it replaced. The late write sees that it replaced a done record, puts that record back and stops. The retry finds the done record. One property entry, one comment, one audit event, and the stored verdict is the one of the delivery that finished. Before the fix: the done record was replaced, the retry ran the steps again, and the property got a second entry for the claim. |
| R2. Three deliveries take the lease over in turn | Safe | One decision, one comment, one audit event. Since the fix of 4 Dec, the fence inside the property update stops the two older writes; the property is written once. |
| R3. The comment lands, the reply is lost, and another delivery takes over | Safe | The delivery that takes over finds the marker and posts nothing. |
| R4. The lease ends while the comment request is in flight | **Residual race** | Two verdict comments with the same marker on the work item. One audit event; the progress is done. |
| R5. A delivery deletes the lease in `finally` after the lease was taken over | Safe for comment, audit and progress; **residual** for the lease | The delete removes the new owner's lease. A third delivery takes a new lease while the second is alive, so two deliveries run at once. The fence stops the older one. The property list gets the same record twice. |
| R6. A delivery lost its lease during its property update, and another claim on the same work item ends | Safe since the fix of 4 Dec (was a residual race) | `addVerdictProperty` reads the list and writes it back. The lease fence now runs between the read and the write, so the old list is not written and both entries stay. Before the fix: the late write dropped the entry of the other claim from `aat.verdicts`, and the panel, which reads its latest verdict from that list, could show an older verdict. |
| R7. Two different claims on one work item: A reads `aat.verdicts`, B reads the same list, B writes, A writes (`test/property-update-interleaving.test.js`, `test/verdict-record-per-claim.test.js`, 7 Dec) | Closed for the readers since the fix of 7 Dec (was a residual race) | The list `aat.verdicts` still keeps the record of A and loses the record of B: it is a cache now. Each claim also writes its record once under its own key in the app's store, and the panel and `get-verdicts` join these records with the list by claim id. So the panel shows claim A one time and claim B one time. Before the fix: the panel showed claim B no time. |

## When a residual race can happen

Each residual race needs one delivery to stop for longer than the rest of its lease (up to 5
minutes from the take) at one exact point:

- R4: inside the comment request;
- R5: between the lease read in `finally` and the delete.

The fixes of R1 and R6 make their windows smaller, not zero:

- R1: between the late write and the put-back (one KVS round trip), another delivery can read the
  record that is not done and run a step again. Its own progress write then sees the done record
  and stops.
- R6: a property PUT that is already in flight when the lease ends can still land with an old list.

The queue runs one claim job at a time (concurrency limit 1). So a second delivery runs while the
first is alive only when the platform delivers the job again, for example after a timeout. No
record in this repository shows one of these races on a live site. The judge path makes one claim at a time and each verdict comes
in about 15 s, so it does not reach these gaps.

## Not covered

- A Jira search that does not yet show a comment that was posted (the tests take Jira reads as
  current).
- A KVS write that is reported as failed but took effect.
- Two different claims on one work item whose property updates overlap without a takeover: now
  tested as R7 (7 Dec) with a Jira double and a store double. The queue runs one claim job at a
  time, so this needs a delivery of the platform outside that limit.
- The key order of a Forge KVS prefix query. The reader takes the newest 50 records from the first
  page of the query, and the key holds the time in reverse order. The tests use a store double
  that returns the keys in order; the order on a live site is not tested.
- Any proof on a live site. These are unit tests with a store double and a Jira double.

## Fixes

None needs a manifest change. Fixes 1 and 2 make a window smaller; neither makes the step atomic.
Fix 5 adds one storage key for each claim.

1. **R1, made 4 Dec.** Every progress write is a swap (`returnValue: 'PREVIOUS'`). If the swap
   replaced a done record, the delivery writes that record back and stops
   (`writeProgress` in `src/verify-claim.js`). A done record is final. Cost: none in reads; one
   more write only when the race happens.
2. **R6, made 4 Dec.** `addVerdictProperty` takes a `beforeWrite` step, and `verifyClaim` passes
   its lease fence. The fence runs between the read of the list and the PUT. Cost: one KVS read
   for each verdict.
3. **R4, second comment: not made.** A fix would delete the extra comments with the same marker.
   A delete of comments is a new write behaviour, so it waits for the owner's decision.
4. **R5, deleted lease: no fix.** The fence already stops the older delivery. A delete that names
   the token needs a conditional delete, which KVS does not have for a plain key.
5. **R7, lost property entry: closed for the readers, made 7 Dec.** `verifyClaim` writes the
   record of the claim with `FAIL_IF_EXISTS` under its own key, `verdict-record:<work item
   key>:<time in reverse order>:<claim id>` (`src/verdict-store.js`), before it updates the list.
   No writer reads and writes back a value that another claim writes, so the write of one claim
   cannot remove the record of another claim. The key comes from the stored decision, so a second
   delivery of the same claim finds the key and does not write: the first write wins. A storage
   error on this write throws, and the step is not marked done, so the queue tries again. The list
   is written as before, as a cache. The panel and `get-verdicts` read the newest 50 records of
   the work item with one prefix query, only after the browse check of today, and join them with
   the list by claim id: a claim shows one time, also when the list holds it two times (R5).
   Cost: one KVS write for each verdict and one KVS query for each panel load.
   The history shows at most the newest 50 verdicts of a work item, and when the store query
   fails the reader shows the list alone, with no sign that a record can be missing
   (`test/verdict-history-cache.test.js`, 12 Dec).
   What is left:
   - the list `aat.verdicts` itself can still lose a record; a reader that reads only the list
     (no reader in this app does) misses it;
   - when the query fails, the reader shows the list alone and logs the error;
   - only the newest 50 records are read, the same bound as the list;
   - the per-claim records have no expiry; they are removed with the rest of the app's storage
     when the app is uninstalled (`docs/PRIVACY.md`).

## Shared values (7 Dec 2026)

A shared value is a value that more than one writer reads, changes and writes back. A Jira issue
property has no conditional write, and Forge KVS has no compare-and-set for a plain key. So a write
can remove the change of a writer that read the same value before it. This table lists each such
place in `src/` and what is done about it. "Closed" means that the value that a reader uses cannot
lose the change any more. "Narrowed" means that a window is left; the row says which.

| Site | Value | Cure | Result | Test |
|---|---|---|---|---|
| a. `recordReview`, `src/review-actions.js` | the property `aat.reviews` | One record for each review under its own key (`review-record:`), written with `FAIL_IF_EXISTS` before the list; the list is a cache. `collectReviews`, the panel and the adoption of a check join both. A failed record write is an error (no audit event, no comment); a failed list write is logged. | Closed for the readers. The list itself can still lose an entry. | `site a: two overlapping reviews ...` in `test/review-round3.test.js` |
| b. the not-checked list, `verifyClaim` in `src/verify-claim.js` | the KVS key `not-checked:<work item key>` | The claim lease is for one claim, so it does not stop two claims on one work item. Same cure as a: one record for each outcome (`not-checked-record:`), written before the list; the panel joins both. Two outcomes of one claim (a retry after a failed save) show one time, the newest. A failed record write throws, and the step is not marked done. | Closed for the panel. The list itself can still lose an entry. | `site b: ...` in `test/shared-values.test.js` |
| c. `saveAcsAction` and `adoptCheckAction`, `src/ac-editor.js` (the resolvers `saveAcs` and `adoptCheck`) | the property `aat.ticket`, written as the user | A Jira property has no conditional write. Two steps (`src/spec-lock.js`): a short lock for each work item in the app's store (`lock:spec:<work item key>`, `FAIL_IF_EXISTS`, stale after 30 s), held from the read to the record of the ACs, so two actions of the app on one work item run one after the other; and the hash of the spec that the panel showed, checked again inside the lock. A refused save says why ("being saved now" or "changed after you loaded them"), writes nothing, and the panel keeps the person's text. | Narrowed. A write to `aat.ticket` through the REST API by a person who can edit the work item takes no lock and cannot be stopped by the app. An action that holds the lock for longer than 30 s can overlap with the action that took it over. An older panel that sends no hash is not checked for a change. | `site c: ...` in `test/shared-values.test.js` |
| d1. `approveTest` and `recordAcsAction`, `src/approval-actions.js` | the KVS key `approvals:<work item key>` (test approvals and the AC record, which the verifier counts) | The audit event and the read and write of the value run under the lock of the value (`src/value-lock.js`: `lock:<value key>`, `FAIL_IF_EXISTS`, up to 10 tries 200 ms apart, stale after 30 s). A writer that cannot take the lock is refused before its audit event, so there is no event without its entry. | Narrowed: a writer that holds the lock for longer than 30 s can overlap with the writer that took it over. | `site d, approvals: ...` in `test/shared-values.test.js` |
| d2. `linkPrAction`, `src/pr-link.js` | the KVS key `pr-links:<work item key>` | The same lock as d1, on the link list. | Narrowed, as d1. | `site d, PR links: ...` in `test/shared-values.test.js` |
| d3. `openCase` and `recordOpinion` (`src/case-actions.js`), the human decision (`recordDecision`, `src/index.js`) | the KVS key `case:<work item key>` | The same lock as d1, on the case. Each writer changes the case as it is under the lock, not the copy it read before. An opinion goes only into the case that it was checked against: a case that was opened again in the meantime is not changed, and the action says so. A decision that cannot take the lock throws, and the comment is given back for a later delivery. | Narrowed, as d1. | `two decisions that overlap on one case both stay ...` in `test/decision-not-by-author.test.js` |
| d4. `linkFinding`, `src/index.js` | the KVS key `finding-links:<finding id>` | The same lock as d1, on the link list. A lock that stays held throws after the work item is made; a retry of the same draft finds the work item (create once) and links it again, once. | Narrowed, as d1. | `site d, finding links: ...` in `test/create-ticket-finding.test.js` |
| d5. `createFromDraft`, `src/index.js` | the KVS key `ticket-create:<hash>` when its entry is old or stale | The old entry is taken over with one swap (`returnValue: 'PREVIOUS'`). When the swap did not replace the entry that the call read, another call took it over first: the entry is put back, and this call creates no work item. Before: two such calls both made a work item. | Narrowed: between the swap and the put-back (one KVS round trip) a third call can read the entry of this call. | `site d, create once: ...` in `test/create-ticket-finding.test.js` |
| d6. `storeDraft`, `confirmDraft` and `rejectDraft`, `src/ticket-draft.js` | the KVS keys `ticket-drafts-by:<account id>` (the list of a person's drafts) and `ticket-draft:<draft id>` (its state) | The list: the same lock as d1. The state: a draft leaves "pending" one time only; the read of the state and the write of the new state run under the lock of the draft. Before: a Create and a Reject at the same time could both report done, and the work item was made. A second Create was already stopped by create once (d5). | Narrowed, as d1. | `site d, drafts: ...` in `test/ticket-draft-flow.test.js` |
| d7. `storeRawCopy`, `src/trace.js` | the KVS keys `raw:<hash>` (a copy of a model reply and the scopes that keep it) and `raw-index:<scope>` | The whole update runs under one lock for all copies of the site (`lock:raw-copies`). When the lock stays held, the copy is not kept, the reason is logged, and the action goes on: a copy is trace data. Before: an index could lose an entry (a copy that is never deleted), or a copy could lose a scope (a copy deleted while another scope lists it). | Narrowed, as d1; and a reply whose copy is not kept has no copy. | `site d, reply copies: ...` in `test/shared-values.test.js` |
| d8. `startInvestigation`, `src/discovery.js` | the KVS key `inv-open:<hash of the person>` (the one open investigation of a person) | The read, the age check and the write of the pointer run under the lock of the pointer. Before: two starts that both found an old pointer could each delete it and write their own, and two investigations of one person were open. | Narrowed, as d1. | `site d, open pointer: ...` in `test/discovery.test.js` |
| d9. `recordReview`, `src/review-actions.js` | the KVS key `review:<work item key>:<pull request>` (the packet of a review and its retry count) | The retry count is changed on the packet as it is now, under the lock of the value, and only when it is still the packet that the reply was checked against. Before: a reply to an old packet wrote the old packet back over a newer one from `get-pr-diff`. | Narrowed, as d1. | `site d: a newer packet written while a reply is checked ...` in `test/review-round3.test.js` |

Places that were checked and need no change, with the reason:

| Place | Why no lost update |
|---|---|
| `admitClaim`, `src/claim-intake.js` (slots, `claim-seen:`), `decision-seen:` in `src/index.js`, `createOnce` in `src/action-guard.js`, the call slots in `src/discovery.js` | Each key is written once with `FAIL_IF_EXISTS`; there is no read and write back. |
| `claim-slots:<claim id>`, `finishCall` in `src/discovery.js`, the draft record after it left "pending", the create entry after it was taken | One writer: the claim, the call or the action that took the key. |
| `latest-claim:<work item key>` and `latest-done:<work item key>` (`src/index.js`, `src/verify-claim.js`) | Written without a read: the last writer wins. Two claims at the same moment can leave the pointer on either of them. This is not a lost update of a list, so it is not changed here. |
| The audit chain, `src/audit-store.js` | Each event key is written with `FAIL_IF_EXISTS`. The head pointer is written without a read and can be behind; every reader moves forward over the stored events. `appendAuditOnce` has its own limit, written above it. |
| The properties `aat.signoff` and `aat.approval` (`src/resolvers.js`) | One value, written as the user without a read: the last writer wins. |
| `inv:<id>` in `src/discovery.js`, the packet written by `getPrDiff` | Written without a read; the same inputs give the same value. |
