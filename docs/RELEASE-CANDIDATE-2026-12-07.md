# Release candidate after 2.5.0 (7 Dec 2026)

This page is for the owner. It names one candidate for the next deploy, the checks on the
development environment before production, and the rollback. Nothing was deployed for this page.
The owner runs every deploy and every check. Production runs 2.5.0, built from 40b45f8 (PR 155).
The candidate is the fixed commit 84a517b (the merge of PR 173). `main` is now f47dd64 (PR 178),
which is later than the candidate. The facts come from `git diff` and `git rev-parse` on these
commits. Corrected on 7 Dec: the first version of this page named no SHA for the candidate.
Updated on 8 Dec: the candidate is now 1b46672; section 8 gives its development smoke.

**State on 9 Dec 2026.** Production runs 2.6.0 (built from 1b46672), deployed by the
owner on 8 Dec at 17:45 SGT (section 9). The version is 2.6.0: the deploy output says
that "[2.6.0]" was deployed to production. Sections 1
to 7 are kept as written on 7 Dec: where they say that production runs 2.5.0, or name 84a517b as
the candidate, they describe the state before the release. The rollback of section 6 now means:
deploy 40b45f8 again to go back to 2.5.0.

**Runs on Atlassian.** The deploy output of 8 Dec says that 2.6.0 is not eligible for the Runs on
Atlassian program. `forge eligibility` (read only, 9 Dec) gives the reason "App is egressing data"
for production major 2 (2.6.0) and for development (5.23.0). Production major 1 (1.1.0) is
eligible. The egress is the declared `api.github.com` fetch, which major 2 added (`forge version
list`: major 2 has one `fetch.backend` egress, major 1 none). `manifest.yml` is the same at 40b45f8
and 1b46672, so 2.5.0 had the same egress; its state was not read live, because the command reads
the latest version of a major version only. No document of this repository claims eligibility.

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
replaces 84a517b as the candidate. No production deploy, no manifest change, no new scope. Two
synthetic accounts were used, each in its own browser: account A (records the criteria, links
the PRs, signs off; also the CLI) and account B (the claimant). Nobody typed a password for
this smoke; both sign-ins were made by the owner.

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

Work items used:

- an older demo Bug that the judge cases do not use (lines b to e, account A only). Its AC text
  was changed for line d and then put back; the issue property is the same as before the smoke;
- the U04, U01 and U12 judge work items of 24 Nov (line a);
- one new Bug for the full U12 path, made for this smoke by account A, with the label
  `money_semantics`, the U12 AC line and PR 20.

| Line | Check | Result | Evidence |
|---|---|---|---|
| a | U04: account B claims | pass | Contradicted, 10 s after the comment; reason: the AC test passes on base, so it does not reproduce the problem |
| a | U01: account B claims | pass | Supported; the panel shows "Checks: 11 verified, 0 contradicted, 0 unknown" |
| a | U12 (new work item): account B claims | pass | Cannot verify; reason: `money_semantics` needs a sign-off of the merged change, and none is recorded |
| a | U12: account B presses **Sign off the merged change** | pass | refused: "You made the latest "done" claim on this work item, so you cannot sign it off. Another person must sign off." |
| a | U12: account A signs off with a reason; account B claims again | pass | "Signed off. Audit seq 71"; then Supported; the panel shows "Checks: 12 verified, 0 contradicted, 0 unknown" |
| a | U12 judge work item of 24 Nov: account B claims | pass | Supported (the sign-off of 24 Nov is on it). The panel shows no sign-off button there, because the merged commit is already signed off; the refusal was seen on the new work item |
| a | Names in the comments | pass | "by <name of A>" in `acs_recorded`, `pr_link`, `human_signoff` and "human decision by <name of A>"; no account id in the new comments (the U12 comments of 24 Nov, made on 2.5.0, still show account ids) |
| a | One comment for each claim | pass | one verdict comment for each of the 5 claims of account B |
| a | Sample replay is inert | pass | "Show sample: Contradicted (case U04)" shows the sample; comments 4 before and 4 after; verdict list 2 before and 2 after |
| b | Two claims on one work item, sent close together: both show | pass, no overlap | two `claim: fixed` comments sent in one call (queued 0.2 s apart); two verdicts, 15 s apart (the second delivery ran after the first); both are in the list, in the panel and in the comments. The writes did not overlap, so the R7 path (a record that is only in app storage) was not exercised |
| b | get-verdicts | pass | account A asked the Agile Team Lead agent in Rovo chat for the verdicts of the new U12 work item; it gave the same two verdicts as the panel and the list (Cannot verify at 08:51:16 UTC, Supported at 08:52:44 UTC); the log has one `get-verdicts ... 2` line |
| b | A record only in app storage is shown by the readers | not run | not possible without a change of data outside the app |
| c | Order with more than one verdict record | pass | stored list: oldest first, newest last; the panel shows the list in reverse, newest first (`src/frontend/panel.jsx`), so the newer claim shows above the older one |
| d | Save the ACs from the panel | pass | "2 AC(s) saved and recorded. Audit seq 58" (no change) and seq 59 (changed text); the new U12 work item: "1 AC(s) saved and recorded" |
| d | A save from a stale panel | pass | the SPEC_CHANGED text shows; the text of the person stays in the box; the issue property keeps the text of seq 59 |
| d | SPEC_BUSY | not run | not caused on purpose |
| e | Value lock on the live store: a PR link is saved and shows | pass | "PR #4 linked. Audit seq 54"; the panel shows the link; also PR 20 on the new work item and the sign-off (both under a value lock) |
| e | No lock key left | pass (indirect) | a second link was saved with no busy refusal (audit seq 55, "2 links, the latest counts"); the lock code deletes its own lock after the write (`src/value-lock.js`); no busy or lock line in the logs. The store was not read directly. The two links were about one minute apart, which is more than the 30 s lock time, so this check does not separate a deleted lock from a stale one |
| f | Review record; not-checked line | not run | a review needs an Agile Code Reviewer run on a pull request; a not-checked line needs a GitHub failure. Neither was reached in a normal way in this sitting |
| g | Logs | pass | for every claim one `claim queued` and one `verdict` line, each with `"authenticated":true` and `rateRemaining` from 4969 down to 4905; one `get-verdicts` line. No error, no stack trace, no token, no display name |

Notes:

- The two claims of line b gave Cannot verify, as expected: the claimant linked the PR, so the
  link does not count (`pr_link`), and no PR title names that work item on the configured
  repository.
- The panel text boxes lost keystrokes when a browser tool typed into them; a set of the whole
  value worked. This was not seen as a fault of the app, but a person typing was not tested.

### Residual risks

- The R7 race (two verdict writes at the same time) was not caused live: the deliveries of one
  site ran one after the other. The readers' join of app-storage records is shown by unit tests
  only.
- The live key order of a KVS prefix query is not tested with more than two new records on one
  work item.
- SPEC_BUSY, the review record and the not-checked record were not seen live.
- The lock check of line e is indirect.
- The new U12 work item and the smoke comments stay on the development site.

## 9. Production release of 1b46672 (8 Dec 2026): first attempt stopped, then released

The owner approved a production release of 1b46672 if it is suitable, with pre-checks first and
a deploy start before 17:25 SGT. A pre-check failed, so nothing was deployed. Production still
runs 2.5.0 (built from 40b45f8, deployed on 1 Dec).

| Pre-check | Result | Evidence |
|---|---|---|
| a. Clean checkout of exactly 1b46672 | pass | a detached worktree with no local change; `src/` tree 9f128e13e6cf; the `manifest.yml` and `package-lock.json` blobs are the same as at 40b45f8 |
| b. Both synthetic accounts have access to the production site of the judge cases | fail | account A has access (an account read and a work item search work). The browser session used for the claimant is the claimant of the development site only; on the production site its account read and a work item read give 401. The claimant of the production judge cases of 4 Dec is a different account, which was not signed in. No sign-in, access request or invite was made |
| c. No prompt for a new scope or a major upgrade | not run | no deploy command was run |
| d. Deploy start before 17:25 SGT | not reached | no word to go on came before 17:25 SGT |

What a later release needs: the claimant account of the production judge cases signed in, in a
browser session apart from account A; then pre-checks a to d again, the deploy of section 5,
the production smoke, and the rollback of section 6 if a line fails.

### Update, 8 Dec 2026, 17:41 to 17:49 SGT: released

The owner signed in a second account with access to the production site and approved the
release again. Pre-check b was repeated and passed: in each browser the account read and a
read of the U04 judge work item gave 200, and the two accounts have different account ids. The
claimant of this smoke is that second account; it is not the claimant of the recording of 4 Dec.

The deploy command was refused by the permission check of the session that ran the checks, so
the owner ran `forge deploy -e production` from the clean checkout of 1b46672.

| Item | Value |
|---|---|
| Deploy | production, 8 Dec 09:45:09 UTC (17:45 SGT), status Success, major version 2 (`forge deploy list`); both production installs "Up-to-date" |
| Checkout | 1b46672, no local change, `src/` tree 9f128e13e6cf |
| Manifest | the same as at 40b45f8: no new scope, no major upgrade |

Production smoke on the existing judge work items of 4 Dec, one claim for each case, no new
work item, no retry:

| Line (section 3) | Check | Result | Evidence |
|---|---|---|---|
| 1 | U04: the second account claims | pass | Contradicted; reason: the AC test passes on base, so it does not reproduce the problem |
| 2 | U01: the second account claims | pass | Supported |
| 5 | U12 (signed off by account A on 4 Dec): the second account claims | pass | Supported; `human_signoff` names account A |
| 6 | Sample replay is inert | pass | on the U04 work item: 4 comments and 2 verdicts before and after "Show sample: Contradicted (case U04)" |
| 7 | One verdict comment for each claim | pass | each of the 3 work items got the claim and one verdict comment |
| 8 | Names in the comment forms | pass | "by <name of A>" in `acs_recorded` and `pr_link`; on U12 also in `human_signoff` and "human decision by" |
| 9 | No account id in the comments | pass | no account id in the 3 new verdict comments |
| logs | Section 4 | pass | 3 `claim queued` and 3 `verdict` lines, each with `"authenticated":true` and `rateRemaining` 4976, 4966 and 4956; no error, no stack trace, no token, no display name |
| 3, 4 | U12 Cannot verify and the refused self sign-off | not run | needs a new work item; seen on the development smoke (section 8) |
| 10, 11 | Lookup failure; finding access | not run | not possible on purpose (10); production has no discovery configuration (11) |

No line failed, so the rollback of section 6 was not used. Production now runs 1b46672.
