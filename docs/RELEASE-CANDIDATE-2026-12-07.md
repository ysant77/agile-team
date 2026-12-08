# Release candidate after 2.5.0 (7 Dec 2026)

This page is for the owner. It names one candidate for the next deploy, the checks on the
development environment before production, and the rollback. Nothing was deployed for this page.
The owner runs every deploy and every check. Production runs 2.5.0, built from 40b45f8 (PR 155).
The candidate is the fixed commit 84a517b (the merge of PR 173). `main` is now f47dd64 (PR 178),
which is later than the candidate. The facts come from `git diff` and `git rev-parse` on these
commits. Corrected on 7 Dec: the first version of this page named no SHA for the candidate.
Updated on 8 Dec: the candidate is now 1b46672; section 8 gives its development smoke.

It replaces the choice of commit in `docs/RELEASE-READINESS-2026-12-05.md`, section 5 (215d4d5).
The behaviour notes of that page (sections 2.1 to 2.3) stay true.

## 1. What `forge deploy` packs, and what changed

`forge deploy` builds the app from `manifest.yml`: the function handlers and the files they
import under `src/`, the UI resources `src/frontend/panel.jsx` and `src/frontend/monitor.jsx`, the
Rovo skill folders under `skills/`, and the dependencies of `package.json` and
`package-lock.json`. No file under `src/` imports `config/`, `fixtures/`, `scripts/`, `bakeoff/`,
`benchmark/`, `docs/` or `test/`. There is no `static/` folder.

Git tree hashes (12 characters) of the parts that the deploy packs:

| Commit | What it is | `src/` | `skills/` | `manifest.yml` | `package.json` | `package-lock.json` |
|---|---|---|---|---|---|---|
| 40b45f8 | production 2.5.0 | 60ba98591501 | 3888b328558d | 46ce3fcdae7a | 5c218b998f84 | 06a778ad307f |
| 215d4d5 | candidate of 5 Dec | 6694719a503d | 3888b328558d | 46ce3fcdae7a | 5c218b998f84 | 06a778ad307f |
| 0da2ba8 | `main` today | 6694719a503d | 3888b328558d | 46ce3fcdae7a | 5c218b998f84 | 06a778ad307f |
| a40f788 | head of `fix/comment-name-hardening` | 662fa2044ebc | 3888b328558d | 46ce3fcdae7a | 5c218b998f84 | 06a778ad307f |
| 84a517b | **the candidate**: merge of PR 173 (`fix/comment-name-hardening`) | 662fa2044ebc | 3888b328558d | 46ce3fcdae7a | 5c218b998f84 | 06a778ad307f |
| f47dd64 | `main` at the end of 7 Dec (PR 178) | 8e2a71b7ec91 | 3888b328558d | 46ce3fcdae7a | 5c218b998f84 | 06a778ad307f |

- **Manifest and dependencies: no change.** `manifest.yml`, `package.json` and
  `package-lock.json` are the same in all six commits. The deploy asks for no new scope, no new
  egress and no new module. `read:jira-user` is already in the manifest.
- **0da2ba8 packs the same app as 215d4d5.** The 13 PRs after 215d4d5 change no runtime file.
- **40b45f8 to 0da2ba8, runtime files** (`git diff --stat 40b45f8 0da2ba8 -- src manifest.yml
  package.json package-lock.json skills`): 5 files, 92 lines added, 7 removed.

| File | Change | PR |
|---|---|---|
| `src/comment-names.js` (new) | display names in place of account ids in five fixed forms of the verdict comment | 157 |
| `src/jira.js` | `userDisplayName`: `GET /rest/api/3/user?accountId=...` as the app | 157 |
| `src/verify-claim.js` | calls `namePeople` on the comment; the progress write is a swap (R1) | 157, 160 |
| `src/jira-evidence.js` | `addVerdictProperty` runs the lease fence between its read and its write (R6) | 160 |
| `src/discovery.js` | a failed browse check is a refusal, the same answer as an unknown id | 161 |

No file under `src/verifier/` and no file under `src/frontend/` changed: the verdict logic and
the panel are the same as on 2.5.0.

- **The items of 7 Dec.** `fix/comment-name-hardening` changes `src/comment-names.js` only (the
  name becomes one line of plain text; a lookup time limit of 3 s; one pass of replacements).
  The finding-access assertions, the property interleaving test (R7) and this page change no
  runtime file.
- **`main` after the candidate.** f47dd64 adds one file under `src/`: `src/prov-export.js` (PR
  178, 358 lines). No handler of `manifest.yml` and no other file under `src/` imports it, so it
  does not change what the app does. But it is in the `src/` tree, so the `src/` tree of f47dd64
  (8e2a71b7ec91) is not the tree of the candidate (662fa2044ebc). `git diff --stat 84a517b f47dd64
  -- src skills manifest.yml package.json package-lock.json` shows this one file only.

## 2. The candidate

**Candidate: 84a517b, the merge commit of PR 173 (`fix/comment-name-hardening`).** Its `src/` tree
is 662fa2044ebc. Deploy this SHA, not the head of `main`: `main` is later and has another `src/`
tree. Check the hashes of section 1 before the deploy:

```bash
git rev-parse --short=12 84a517b:src 84a517b:skills 84a517b:manifest.yml 84a517b:package.json 84a517b:package-lock.json
```

Why this commit, and not 215d4d5:

1. 215d4d5 puts a display name into every verdict comment with a weaker cleaning: a name can
   carry a line or paragraph separator, a bidi or zero-width character, or a literal backslash-n
   that Jira text turns into a new line. A name lookup that does not answer holds the comment.
   The merge commit closes these paths (`test/comment-name-hardening.test.js`).
2. The difference to 215d4d5 is one file under `src/`, with the same manifest and dependencies.
3. A commit SHA does not move. A branch name does.

PR 173 merged, so the fallback of the first version of this page (215d4d5) is not needed. Do not
deploy 0da2ba8 under another name: it packs the same app as 215d4d5. The feature freeze is on
14 Dec 2026. A change merged after 84a517b is not in this candidate; a later candidate gets its own
SHA and its own `src/` tree.

## 3. Development smoke (the owner, two accounts)

Deploy the candidate to the development environment first (`forge deploy -e development` from a
clean checkout of 84a517b). Use two test accounts: account A records the criteria and
links the pull requests; account B makes the claims. Use new work items of the type Bug and the
AC lines and PR numbers of `docs/JUDGE-QUICKSTART.md`. Record the result of each line.

| # | Check | Expected |
|---|---|---|
| 1 | U04: account A records and links; account B comments `claim: done` | Contradicted, in about 15 s |
| 2 | U01: the same steps | Supported; the panel shows "Checks: 11 verified, 0 contradicted, 0 unknown" |
| 3 | U12 (label `money_semantics`): account B claims | Cannot verify |
| 4 | U12: account B presses **Sign off the merged change** | Refused: the claimant cannot sign off |
| 5 | U12: account A signs off with a reason; account B claims again | Supported; the panel shows "Checks: 12 verified, 0 contradicted, 0 unknown" |
| 6 | One account: press a **Show sample** button under "Sample results (recorded)" | The sample shows; no new comment, no new verdict, no new audit event |
| 7 | Count the verdict comments on each work item | One comment for each claim (U04 1, U01 1, U12 2) |
| 8 | Names in the comment forms | U01 `acs_recorded`: "(audit seq N, by <name of A>)"; U01 `pr_link`: "PR #17 linked by <name of A> (audit seq N)"; U12 second claim `human_signoff`: "signed off by <name of A> at <time> (audit seq N)"; U12 evidence: "- human decision by <name of A> (audit seq N)". The form "- adopted check ... by ..." shows only when the lead adopted a check; if no case shows it, the tests cover it. |
| 9 | No account id in any verdict comment | No long string of letters and digits in place of a person |
| 10 | Lookup failure | Not possible to make on purpose on a live site. The tests cover it: a missing, failed or slow lookup gives "the claimant" or "another person". |
| 11 | Finding access | Only if the development environment has `DISCOVERY_REPO` and `DISCOVERY_REF`. Account A runs an investigation and records a finding; account B, with no link, opens it by id. Expected: the same not-found text as for an unknown id. If discovery is not configured, the tests cover it (`test/finding-access.test.js`). |

Stop at the first line that is not as expected. Do not deploy to production.

## 4. What to read in the logs

Run `forge logs -e development` (later `-e production`) for the time of the checks:

- One `verdict <key> done <result>` line for each claim, with `"authenticated":true` and
  `rateRemaining` near 5,000 (a rate near 60 means the GitHub token is not used).
- No line "the lease of this claim was taken over; this delivery stops" for these claims (a
  second delivery of the same claim).
- No `Comment post failed` line and no stack trace.
- No `claim not checked` line: that means GitHub did not answer, and it is not a verdict.
- No `PR link not read`, `sign-off audit read failed` or `approval record read failed` line.
- The log must not show a display name or a token. Account ids can show; they are in the logs of
  2.5.0 too.

## 5. Production smoke (after development passes, and only with the owner's approval)

Deploy the same SHA: `forge deploy -e production` from a clean checkout of 84a517b. If
`forge deploy` shows a scope prompt or an install upgrade, stop: section 1 shows no manifest
change. Then run lines 1, 2, 5, 7, 8 and 9 of section 3 on production, and read the logs as in
section 4. Record the version that `forge deploy` prints, the time and the results. Footage that
shows a verdict comment of 2.5.0 has account ids; record it again on the new version if the video
shows the comment.

## 6. Rollback to 40b45f8

If a line of section 3 or 5 fails on production:

1. Check out 40b45f8 (clean, no local changes) and run `forge deploy -e production`.
2. No data step: the candidate writes no new storage key, and the progress record and the
   property have the same form as on 2.5.0.
3. Comments that were posted with names stay as they are. The app does not delete comments.
4. Record the rollback, the time and the cause.

## 7. Not covered by this page

- A live run of the claim-lease races (R1 to R7): unit tests only (`docs/CLAIM-LEASE-LIMITS.md`).
- Discovery on production: production has no discovery configuration.
- A site of a judge: no claim was made on a site without Rovo, or on a paid plan.

## 8. Development smoke of 1b46672 (8 Dec 2026)

The owner approved one deploy of 1b46672 to the development environment and a smoke there. It
replaces 84a517b as the candidate. No production deploy, no manifest change, no new scope, no
new sign-in. One synthetic account (account A) was signed in, in the browser and in the CLI.

| Item | Value |
|---|---|
| Candidate | 1b46672 (`main`, merge of PR 182) |
| `src/` tree | 9f128e13e6cf |
| `manifest.yml` | the same as at 84a517b (`git diff 84a517b 1b46672 -- manifest.yml` is empty) |
| `forge lint` | 0 errors, 1 warning: the `app.rovo` field is necessary before 5 Jan 2027 (the same manifest as 84a517b, so the same warning) |
| CI commands (clean worktree) | syntax loop 0 failures; `npm test` 1356 tests, 1351 pass, 0 fail, 5 skipped; gitleaks: no leaks |
| Deploy | `forge deploy -e development --non-interactive`, Node 24, 8 Dec 16:16:33 to 16:17:50 SGT, exit 0, no prompt |
| Development version | 5.23.0; the development install is "Up-to-date" (major 5, no upgrade asked) |
| Production | not changed: the last production deploy is still the one of 1 Dec 14:16 UTC (major 2, 2.5.0) |

Work item used: an older demo Bug of the demo space that the judge cases do not use. Its AC
text was changed for line d and then put back; the issue property is the same as before the
smoke.

| Line | Check | Result | Evidence |
|---|---|---|---|
| a | U04 Contradicted; U01 Supported; U12 Cannot verify, then Supported after an independent sign-off | not run | needs account B (the claimant); see "What the owner does" |
| a | Self sign-off is refused | not run | needs account B |
| a | Sample replay is inert | pass | "Show sample: Contradicted (case U04)" shows the sample; comments 4 before and 4 after; verdict list 2 before and 2 after |
| b | Two claims on one work item, sent close together: both show | pass, no overlap | two `claim: fixed` comments sent in one call (queued 0.2 s apart); two verdicts, 15 s apart (the second delivery ran after the first); both are in the list, in the panel and in the comments (one comment for each claim). The writes did not overlap, so the R7 path (a record that is only in app storage) was not exercised |
| b | get-verdicts shows both | not run | the Rovo action was not called |
| b | A record only in app storage is shown by the readers | not run | not possible without a change of data outside the app |
| c | Order with more than one verdict record | pass | stored list: oldest first, newest last; the panel shows the list in reverse, newest first (`src/frontend/panel.jsx`), so the claim of 08:21 shows above the claim of 08:20 |
| d | Save the ACs from the panel | pass | "2 AC(s) saved and recorded. Audit seq 58" (no change) and seq 59 (changed text) |
| d | A save from a stale panel | pass | the SPEC_CHANGED text shows; the text of the person stays in the box; the issue property keeps the text of seq 59 |
| d | SPEC_BUSY | not run | not caused on purpose |
| e | Value lock on the live store: a PR link is saved and shows | pass | "PR #4 linked. Audit seq 54"; the panel shows the link |
| e | No lock key left | pass (indirect) | a second link was saved with no busy refusal (audit seq 55, "2 links, the latest counts"); the lock code deletes its own lock after the write (`src/value-lock.js`); no busy or lock line in the logs. The store was not read directly. The two links were about one minute apart, which is more than the 30 s lock time, so this check does not separate a deleted lock from a stale one |
| f | Review record; not-checked line | not run | a review needs an Agile Code Reviewer run; a not-checked line needs a GitHub failure. Neither was reached in a normal way |
| g | Logs | pass | 4 lines for the smoke: 2 `claim queued`, 2 `verdict ... cannot_verify` with `"authenticated":true` and `rateRemaining` 4957 and 4950. No error, no stack trace, no token, no display name |

Notes:

- Both claims gave Cannot verify, as expected: the claimant linked the PR, so the link does not
  count (`pr_link`), and no PR title names the work item on the configured repository.
- The panel text boxes lost keystrokes when the browser tool typed into them; a set of the whole
  value worked. This was not seen as a fault of the app, but a person typing was not tested.

### What the owner does for the lines that need account B

1. In Chrome, open a separate profile or a private window, so that the session of account A
   stays as it is. Sign in there as account B (the claimant account used for the judge cases on
   24 Nov) on the development site.
2. On the U04 judge work item, comment `claim: done`. Expected: Contradicted, in about 15 s.
3. On the U01 judge work item, comment `claim: done`. Expected: Supported.
4. On the U12 judge work item (label `money_semantics`), open the "Agile team verifier" panel and
   press **Sign off the merged change**. Expected: refused, because the claimant cannot sign off.
5. On the U12 judge work item, comment `claim: done`. A sign-off by account A of 24 Nov is
   already on this work item, so the expected verdict is Supported. The step "Cannot verify,
   then Supported" needs a new U12 work item (section 3, lines 3 to 5).
6. Tell the lead when this is done. Account A then reads the verdicts, the panel and the logs.

### Residual risks

- The R7 race (two verdict writes at the same time) was not caused live. The readers' join of
  app-storage records is shown by unit tests only.
- The live key order of a KVS prefix query is not tested with more than two new records.
- SPEC_BUSY, the review record and the not-checked record were not seen live.
- Only account A ran checks. The two-account rules were seen only where account A was refused
  (the claimant's own PR link does not count).
