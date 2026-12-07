# Claim lease: what is covered and what is a residual race (4 Dec 2026; R1 and R6 fixed 4 Dec)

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
| R7. Two different claims on one work item: A reads `aat.verdicts`, B reads the same list, B writes, A writes (`test/property-update-interleaving.test.js`, 7 Dec) | **Residual race** | Both writes report success. The list keeps the record of A and loses the record of B. The panel draws one row for each list entry, so it shows claim A one time and claim B no time. The audit event of B, its comment and its progress record stay; only the property entry is lost. Each claim holds its own lease, so the fence of R6 stops neither write. |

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
  tested as R7 (7 Dec) with a Jira double. The queue runs one claim job at a time, so this needs a
  delivery of the platform outside that limit.
- Any proof on a live site. These are unit tests with a store double and a Jira double.

## Fixes

None needs a manifest change or a new storage key. Each makes a window smaller or repairs the
effect afterwards; none makes the step atomic.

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
5. **R7, lost property entry: not made (proposal).** The smallest fix is one more step in
   `verifyClaim`, after the audit step: read `aat.verdicts` again and, if the record of this claim
   is not in it, add it with the same read, fence and write (one retry at most). In R7, B writes,
   appends its audit event, reads the list again and puts its record back if A has written over
   it. The panel then joins the list by claim id, so a record that is in the list two times (R5)
   shows one row. Cost: one more property read for each verdict, and one more write only when the
   race happens. It makes the window smaller, not zero: a write of A that lands after the second
   read of B still drops B, until the next verdict on the work item. No manifest change and no new
   storage key. A full fix needs a store with a conditional write, for example one property for
   each claim, and that changes how the panel reads the verdicts.
