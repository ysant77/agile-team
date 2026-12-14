# Release readiness after 2.5.0 (5 Dec 2026)

**Update 9 Dec.** This page is the state of 5 Dec. Production now runs 2.6.0
(1b46672), not 215d4d5; see `docs/RELEASE-CANDIDATE-2026-12-07.md`, section 9.
**Update 14 Dec.** Production runs 2.9.0 (b5fee96) since 14 Dec, 14:48 SGT (`docs/RELEASE-2026-12-14.md`). **Update 13 Dec.** Production ran 2.8.0 (b153382) from 15:31 SGT, after 2.7.0 (b22f300) from 13:41 SGT;
see `docs/RELEASE-2026-12-13.md`.

This page is for the owner, to decide whether production gets a new deploy before the final
recording. Nothing was deployed for this page. Production runs 2.5.0, built from `main` 40b45f8
(PR 155). `main` is 215d4d5 (PR 168). The facts below come from `git log --first-parent` and
`git diff` between the two commits.

## 1. What is on `main` and not on production

Thirteen PRs were merged after 40b45f8. Three of them change what the app does. The other ten
change only documents, tests or local video scripts; Forge does not run those files.

| PR | Branch | Files | Changes the app | Manifest or scopes | Risk |
|---|---|---|---|---|---|
| 156 | `test/claim-lease-residual-races` | a test, `docs/CLAIM-LEASE-LIMITS.md` | no | no | none |
| 157 | `fix/verdict-comment-no-account-id` | `src/comment-names.js` (new), `src/jira.js`, `src/verify-claim.js`, `scripts/judge-live.mjs`, a test | **yes**: the text of the verdict comment | no | low (section 2.1) |
| 158 | `test/finding-access-matrix` | a test | no | no | none |
| 159 | `docs/release-2-5-0-and-judge-quickstart` | documents | no | no | none |
| 160 | `fix/claim-lease-late-writes` | `src/verify-claim.js`, `src/jira-evidence.js`, a test, `docs/CLAIM-LEASE-LIMITS.md` | **yes**: the claim lease and the verdict property write | no | low (section 2.2) |
| 161 | `fix/finding-access-fail-closed` | `src/discovery.js`, a test | **yes**: the read of a discovery finding | no | low (section 2.3) |
| 162 | `feat/video-cards-fourth-cut` | video cards and documents | no | no | none |
| 163 | `feat/figures-card-large-numerals` | video cards, `scripts/render-cards.mjs`, a test | no | no | none |
| 164 | `feat/video-final-cut-build` | `scripts/final-cut.mjs`, `docs/video/shots.json`, `.gitignore`, a test | no | no | none |
| 165 | `docs/judge-quickstart-gaps` | documents | no | no | none |
| 166 | `docs/why-not-only-ci` | documents | no | no | none |
| 167 | `docs/readme-ci-comparison-pointer` | `README.md` | no | no | none |
| 168 | `docs/recording-sitting-results` | documents | no | no | none |

`git diff 40b45f8 215d4d5` shows no change in `manifest.yml`, `package.json` or
`package-lock.json`. The only files under `src/` that changed are `src/comment-names.js`,
`src/discovery.js`, `src/jira-evidence.js`, `src/jira.js` and `src/verify-claim.js`. The panel and
the monitor page (`src/frontend/`) did not change. The verdict logic did not change: no file under
`src/verifier/` changed.

## 2. The three behaviour changes

### 2.1 PR 157: names in the verdict comment, not account ids

**What changes.** On 2.5.0 the verdict comment shows the Atlassian account id in five fixed
forms: the reasons of `acs_recorded` ("by ..."), `pr_link` ("linked by ...") and `human_signoff`
("signed off by ..."), and the evidence lines "adopted check ... by ..." and "human decision by
...". After PR 157 each of these shows the display name from Jira. When Jira gives no name, or the
call fails, the comment shows a role word: "the claimant" or "another person". The app gets the
name with one new call, `GET /rest/api/3/user?accountId=...`, once for each person in the comment.
The stored verdict record, the audit events and the verdict keep the account id and do not change.
A replay of U01, U04 and U12 gives the same verdicts and records with and without names
(`test/verdict-comment-names.test.js`).

**What a judge or the video gets.** A judge who claims on 2.5.0 sees account ids in the verdict
comment. After the deploy the judge sees names. The video can then show the verdict comment. On
2.5.0 the run sheet says that the comment must not be shown (`docs/video/RUN-SHEET.md`).

**Risk.** Low. The call can fail; then the comment has a role word, and the verdict and the record
stay the same. Each claim makes one to three more Jira calls, so a verdict can come a little later.
The scope `read:jira-user` is already in the manifest; on 2.5.0 the app used it only for
`/myself`.

**Verify after a deploy** (on the free site, two accounts, new work items of the type Bug; account
A records and links, account B claims):

1. On a new U01 work item: account A pastes the AC line, presses **Save and record**, types 17
   and a reason of 5 characters or more under "2. Linked pull request", and presses **Link PR**.
   Account B comments `claim: done`.
2. Expected verdict comment, in about 15 s: "Team lead verifier: claim "done" on ... is
   SUPPORTED."; the line `acs_recorded` ends with "(audit seq N, by <display name of account
   A>)"; the line `pr_link` reads "PR #17 linked by <display name of account A> (audit seq N)".
3. On a new U12 work item (label `money_semantics`, PR 20): account B claims, gets Cannot verify;
   account A presses **Sign off the merged change** with a reason; account B claims again.
   Expected: Supported, and the line `human_signoff` reads "money_semantics: signed off by
   <display name of account A> at <time> (audit seq N)".
4. In each verdict comment, look for an account id (a long string of letters and digits, often
   with a colon). Expected: none.
5. The panel of each work item shows the same verdict and the same "Checks:" line as on 2.5.0
   (U01: "Checks: 11 verified, 0 contradicted, 0 unknown"; U12 second claim: "Checks: 12
   verified, 0 contradicted, 0 unknown").

**Rollback.** Deploy 40b45f8 again (`forge deploy -e production` from a clean checkout of that
commit). PR 157 writes nothing new to the app's store, so there is no data step. Comments that
were posted with names stay as they are.

### 2.2 PR 160: two late writes of the claim lease

**What changes.** Two fixes of the review of 4 Dec (R1 and R6 in `docs/CLAIM-LEASE-LIMITS.md`).
R1: each write of the progress record is now a swap that returns the record it replaced
(`returnValue: 'PREVIOUS'`); if the replaced record was done, the delivery puts it back and stops.
R6: the write of the verdict property runs the lease fence between its read and its write. There
is no change in the normal path: one claim, one delivery, one verdict. The app does not claim
exactly-once; the residual races are listed in `docs/CLAIM-LEASE-LIMITS.md`. The double verdict
comment (R4) is not in this release.

**What a judge or the video gets.** Nothing visible. It makes a late second delivery less likely to
write an old record.

**Risk.** Low. The swap with `returnValue: 'PREVIOUS'` already runs on 2.5.0 for the lease takeover.
The progress record has the same form as on 2.5.0. In the normal path the swap returns a record that
is not done, so the delivery goes on as before.

**Verify after a deploy.** The claims of section 2.1 also verify this change: each claim gives one
verdict comment and one new entry in the panel. Then, in a terminal, `forge logs -e production`
must not show "another delivery finished this claim" for those claims. A late delivery cannot be
made on purpose on a live site; the tests cover it (`test/claim-lease-residual-races.test.js`).

**Rollback.** Deploy 40b45f8 again. The progress record has the same form, so there is no data step.

### 2.3 PR 161: a failed browse check refuses the finding

**What changes.** When a discovery finding is read, the app checks that the caller can browse a
linked work item. On 2.5.0 an error in that check went up to the caller, and the error showed that
a finding with that id exists. Now an error is a refusal, and the answer is the same as for an
unknown id.

**What a judge or the video gets.** Nothing on the judge path. Discovery is not on the judge path,
and production has no `DISCOVERY_REPO` or `DISCOVERY_REF`, so the discovery actions answer that no
repository is configured (`docs/PRODUCTION-CHECKLIST.md`).

**Risk.** Low. The change is in one function and only turns an error into a refusal.

**Verify after a deploy.** Not possible on the free site without a discovery configuration. The
tests cover it (`test/finding-access.test.js`).

**Rollback.** Deploy 40b45f8 again. No data step.

## 3. Consent and install on existing sites

From the manifest diff only: `manifest.yml` is the same in 40b45f8 and 215d4d5. The scopes
(`read:jira-work`, `read:jira-user`, `write:jira-work`, `read:project:jira`,
`read:board-scope:jira-software`, `read:board-scope.admin:jira-software`, `storage:app`), the
egress (`api.github.com`), the modules and the runtime are the same. A deploy of 215d4d5 asks for no
new scope and no new egress. `manifest.yml` is also the same in the commits of 2.1.0 (02d411f),
2.2.0 (2d4fbfd), 2.3.0 (30b4747) and 2.4.0 (1614a2f).

If `forge deploy` shows a scope or install-upgrade prompt, stop: that is not what the diff shows
(`docs/PRODUCTION-CHECKLIST.md`).

## 4. Text that changes with a deploy

If production gets 215d4d5, these texts are no longer true and change in the same PR as the
deploy record:

- `docs/DEVPOST-TEXT.md` and `docs/DEVPOST-CLAIM-AUDIT.md`: "PR 157 is on `main`, not on production
  2.5.0".
- `docs/video/RUN-SHEET.md` (the verdict comment of 2.5.0 must not be shown) and
  `docs/video/RECORDING-PLAN.md`, "Frame check" (the comment shows names only from PR 157).
- `docs/PRIVACY.md`: "The app does not store names". The app store still keeps no names, but the
  verdict comment that the app writes into Jira now has display names. The owner decides the
  words.

  > **Correction (13 Dec 2026).** The sentence above, of 5 Dec, says that the app store keeps no
  > names. That is not true for production 2.6.0: the progress record of each claim
  > (`claim-progress:<claim id>`) keeps the verdict comment text with display names until the app
  > is uninstalled (`docs/PRIVACY.md`). The fix (PR 189) is in `main` and is not deployed. The
  > record of 5 Dec is not otherwise changed.
  >
  > **Update (13 Dec 2026).** The fix is deployed as 2.7.0 (b22f300); a new progress record keeps
  > account ids. The records that 2.6.0 wrote keep the names until uninstall
  > (`docs/RELEASE-2026-12-13.md`).
- `docs/PRODUCTION-CHECKLIST.md`, scope table: `read:jira-user` is also used for the display name
  in the verdict comment, not only for `/myself`.
- `docs/CLAIM-REGISTER.md` and `docs/SUBMISSION.md`, Appendix B: the new version and the claims of
  section 2.1. The thirteen production claims stay as they are; they were on 2.5.0.

## 5. Recommendation (the owner decides)

**Recommendation: deploy 215d4d5 before the final recording, on one condition: the checks of
section 2.1 pass on the free site right after the deploy. If one check fails, deploy 40b45f8 again
and stay on 2.5.0.**

Reasons:

1. Each judge who claims sees the verdict comment. On 2.5.0 it shows account ids; after PR 157 it
   shows names. This is the only change on the judge path, and the judge sees it on every claim.
2. The risk is low and the change is small: five files under `src/`, no manifest change, no new
   scope, no change in the verdict logic or the panel, and a rollback with no data step.
3. The footage of 4 Dec stays valid. It shows the panel, and the panel did not change. The video
   must not show the 2.5.0 verdict comment; after the deploy, a new shot of the comment is possible.
4. The time is there: the checks of section 2.1 take about 30 minutes, and the feature freeze is
   11 Dec.

Reasons to stay on 2.5.0 (the owner can weigh these the other way):

- The thirteen production claims and the sitting results are on 2.5.0. A new version needs its own
  claims before a text can say that the new version gives the expected verdicts.
- PRs 157, 160 and 161 were not run on a Jira site. The repository has no record that they were
  deployed to development. Their evidence is the tests only.
- A deploy needs the owner at a terminal, and the texts of section 4 change with it.
