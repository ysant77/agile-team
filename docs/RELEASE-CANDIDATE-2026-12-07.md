# Release candidate after 2.5.0 (7 Dec 2026)

This page is for the owner. It names one candidate for the next deploy, the checks on the
development environment before production, and the rollback. Nothing was deployed for this page.
The owner runs every deploy and every check. Production runs 2.5.0, built from 40b45f8 (PR 155).
The candidate is the fixed commit 84a517b (the merge of PR 173). `main` is now f47dd64 (PR 178),
which is later than the candidate. The facts come from `git diff` and `git rev-parse` on these
commits. Corrected on 7 Dec: the first version of this page named no SHA for the candidate.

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
