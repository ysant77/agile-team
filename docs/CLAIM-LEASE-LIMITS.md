# Claim lease: what is covered and what is a residual race (4 Dec 2026)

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
| R1. A delivery stops between its fence and its progress write; another delivery takes the lease and ends | **Residual race** | The done progress of the second delivery is replaced by a record that is not done. The retry runs the steps again: the work item property gets a second entry for the claim, and the stored progress holds the verdict of the first `decide()`, while the comment and the audit event hold the verdict of the second. With the same evidence the two verdicts are equal; with evidence that changed between the two reads they can differ. No second comment and no second audit event. |
| R2. Three deliveries take the lease over in turn | Safe | One decision, one comment, one audit event. The property is written three times with the same record. |
| R3. The comment lands, the reply is lost, and another delivery takes over | Safe | The delivery that takes over finds the marker and posts nothing. |
| R4. The lease ends while the comment request is in flight | **Residual race** | Two verdict comments with the same marker on the work item. One audit event; the progress is done. |
| R5. A delivery deletes the lease in `finally` after the lease was taken over | Safe for comment, audit and progress; **residual** for the lease | The delete removes the new owner's lease. A third delivery takes a new lease while the second is alive, so two deliveries run at once. The fence stops the older one. The property list gets the same record twice. |
| R6. A property write is in flight when the lease ends, and another claim on the same work item ends | **Residual race** | `addVerdictProperty` reads the list and writes it back. The late write drops the entry of the other claim from the property `aat.verdicts`. The panel reads its latest verdict from that list, so it can show an older verdict. The audit chain keeps both verdict events, and both comments stay. |

## When a residual race can happen

Each residual race needs one delivery to stop for longer than the rest of its lease (up to 5
minutes from the take) at one exact point:

- R1: between a lease read and the next KVS write (normally one KVS round trip);
- R4 and R6: inside one Jira request;
- R5: between the lease read in `finally` and the delete.

The queue runs one claim job at a time (concurrency limit 1). So a second delivery runs while the
first is alive only when the platform delivers the job again, for example after a timeout. No
record in this repository shows one of these races on a live site. The judge path makes one claim at a time and each verdict comes
in about 15 s, so it does not reach these gaps.

## Not covered

- A Jira search that does not yet show a comment that was posted (the tests take Jira reads as
  current).
- A KVS write that is reported as failed but took effect.
- Two different claims on one work item at the same moment outside a lease takeover (R6 shows the
  same effect with a takeover).
- Any proof on a live site. These are unit tests with a store double and a Jira double.

## Smallest fixes (proposed, not made)

None needs a manifest change or a new storage key. Each makes a window smaller or repairs the
effect afterwards; none makes the step atomic.

1. **R4, second comment: reconcile by marker.** After the post, the delivery searches the work item
   for comments with its marker. If there is more than one, it keeps the oldest and deletes the
   others that the app wrote. The manifest already has `write:jira-work`; confirm that it allows
   the app to delete its own comments before this fix is made. Cost: one more comment read for each verdict. A reader can see the second
   comment for a short time.
2. **R1, stale progress: read before the write, repair after it.** Before a progress write, the
   delivery reads the progress record. If it is done, the delivery stops without a write. After
   the write, it reads the lease again. If the lease is no longer its own and the record it
   replaced was done, it writes that record back. Cost: two more KVS reads for each progress write.
3. **R6, lost property entry: fence and re-read.** Fence between the read and the write inside the
   property update, and after the write read the list again. Add back any entry of another claim
   that was in the list before and is now missing. Another option is to build the panel's latest
   verdict from the audit chain in place of the property. That is a larger change.
4. **R5, deleted lease.** No fix is proposed. The fence already stops the older delivery. A delete
   that names the token needs a conditional delete, which KVS does not have for a plain key.

These fixes wait for a review decision. Until then the code is not changed.
