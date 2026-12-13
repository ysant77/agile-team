# Shot-to-claim checklist (7 Dec 2026, draft 2)

One line for each voice sentence of `docs/VIDEO-SCRIPT.md` (draft 2 of 7 Dec). Each voice sentence rests on a
row of `docs/CLAIM-REGISTER.md`. On the recording day, tick a box only when the screen showed the
expected text and the voice said only the register sentence. Shots 5a, 6a and 7a are used only if
they are captured live; else cut them and leave the box empty.

**Draft 2 (7 Dec).** The narration is new, so every voice box is open. The screen boxes stay
ticked for the shots that the sitting of 4 Dec captured: 1, 2, 3, 4, 5, 5a (as a still picture,
not a clip) and 7. The zooms of shots 1, 2 and 4 and the new cuts of shots 3, 5 and 7 are from the
same clips; check their frames again (`docs/video/RECORDING-PLAN.md`, frame check).

**After the sitting (4 Dec).** The screen boxes were ticked for the shots that were captured: 1, 2,
3, 4, 5, 5a (as a still picture, not a clip) and 7. Shots 6a, 7a and 8 were not captured; their
boxes stay empty. The voice is not recorded yet, so the voice part of each tick is still open. The
cut build (`scripts/final-cut.mjs`) reads clips only: a still picture for 5a must be made into a
clip first, and shot 8 is in the main cut, so `--check` lists it as missing. If you stop the macOS
screen recorder early, it discards the file; let it end by its time limit.

The shots, their sources, their duration targets and their rows come from one file, the shot
manifest `docs/video/shots.json`. The build of the cut (`scripts/final-cut.mjs`) reads it, and
`test/final-cut.test.js` checks that this table, `docs/VIDEO-SCRIPT.md` and the claim register
agree with it. To change a shot, change the manifest first.

How it is verified:

- **live**: seen on the recording site in the sitting. Write the version and the key in the run
  notes.
- **replay**: the text is checked before the sitting with the recorded GitHub answers
  (`fixtures/judge-live/<case>.json`, `scripts/judge-live.mjs`, `test/judge-live.test.js`) or the
  recorded evidence (`fixtures/judge/<case>.json`, `test/judge-path.test.js`).
- **card**: the image is made from `docs/video/*.md` by `node scripts/render-cards.mjs` and checked
  by `test/video-cards.test.js`.

| Shot | On the screen | Voice sentence | Row | How it is verified | Done |
|---|---|---|---|---|---|
| 1 | U04: pull request 18 merged with the green check (zoomed, 8 s); `claim: done`; lozenge **Contradicted** | "A developer or an AI agent marks a Jira bug done. The pull request is merged and CI is green. But the regression test also passes on the broken version." | 31 | live; replay `fixtures/judge-live/U04.json` | [x] screen, [ ] voice |
| 2 | U04 panel; zoom on "Why: test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the problem" | "Each claim gets one of three answers: Supported, Contradicted or Cannot verify." | 2 | live | [x] screen, [ ] voice |
| 2 | (same) | "A test that passes on the old code too does not show the fix, so the claim is Contradicted." | 23 | live; replay `fixtures/judge-live/U04.json`, `fixtures/judge/U04.json` | [ ] voice |
| 2 | (same) | "This app is for the reviewer who accepts done, and for the product owner who writes the criteria." | 26 | built (the users the panel is made for) | [ ] voice |
| 2 | (same) | "The app checks after the merge and does not block a merge." | 24 | built; measured (blind) | [ ] voice |
| 3 | New Bug for U01: AC line saved and recorded; PR 17 linked by account A; `claim: done` by account B | "The input is an acceptance criterion with its named test, and the pull request." | 28 | live | [x] screen, [ ] voice |
| 3 | (same) | "The acceptance criteria count only when a person other than the claimant recorded them in the panel." | 25 | live | [ ] voice |
| 3 | (same) | "A pull request that does not name the work item counts only when a person other than the claimant links it." | 12 | live | [ ] voice |
| 3 | (same) | "Named checks and evidence give the verdict; a person decides." | 1 | built | [ ] voice |
| 4 | U01 panel: **Supported**; zoom on "Why: all checks passed", "No agent can do this.", "Checks: 11 verified, 0 contradicted, 0 unknown.", "reproduced" | "On case U01 the named test fails on the base and passes on the head, and the panel lists 11 verified checks." | 36 | live; replay `fixtures/judge-live/U01.json` | [x] screen, [ ] voice |
| 4 | (same) | "The checks include: the named test fails on the old code by an assertion and passes on the new code; old tests still hold; changed lines are covered; the report is from the pinned workflow on the right commit." | 37 | built; the panel lists the checks | [ ] voice |
| 4 | (same) | "Supported means the named test passes for the reasons the panel lists. It is not a claim that the work is correct." | 3 | live; replay `fixtures/judge/U01.json` | [ ] voice |
| 5 | U12: **Cannot verify**; sign-off by account A; claim again; **Supported** | "A money rule needs a sign-off of the merged commit by a person who is not the claimant." | 11 | live; replay `fixtures/judge-live/U12.json` | [x] screen, [ ] voice |
| 5 | (same) | "On case U12 the first claim is Cannot verify: no sign-off is recorded. Another person signs off the merged commit, and the claimant claims again. With the sign-off of the merged commit, the claim is Supported." | 11 | live; replay `fixtures/judge-live/U12.json` | [ ] voice |
| 5a | U12: account B presses **Sign off the merged change**; the panel refuses it. Only if captured live; else cut. | "The claimant's own sign-off is refused; another person must sign off." | 11, 35 | live only (seen once on production 2.5.0, 4 Dec, recording sitting; the same text on the development build of 2.6.0, 8 Dec) | [x] still picture, [ ] voice |
| 6 | Advice card: PM, team lead and reviewer agents, "advice, not counted in the verdict"; the autonomous repair team, "research, not in this release" | "The PM, team lead and reviewer agents give advice; the advice is not counted in the verdict. The autonomous repair team is research and is not in this release." | 32 | card `docs/video/advice-card.md` (`docs/video/cards/advice-card.png`) | [ ] |
| 6 | (same) | "Three Rovo agents help: the Agile PM drafts a ticket whose criteria a pipeline can check; the Agile Code Reviewer gives advice that is shown and not counted; the Agile Team Lead gives an opinion when pull requests compete, and a person decides." | 38 | built | [ ] |
| 6a | T08: **Supported**, then "Advice from a model, not counted". Only if captured live (development); else cut. | "Model advice is shown and is not counted in the verdict. As a gate on set 5, a model reviewer caught 0 of the 4 unsafe cases that the code checks had passed, so it is advice only." | 1, 9, 35 | live only (a reviewer agent was not verified on production); replay `fixtures/judge/T08.json` for the panel text | [ ] |
| 7 | One account: **Show sample: Contradicted (case U04)**; the warning "It is not a verdict on this work item"; **Close the sample** | "With one account, the panel shows a recorded result of a real run on the demo cases; a sample is not a verdict on the work item. Showing a sample writes nothing to the work item: no comment, no verdict and no audit event." | 27 | live; `test/panel-sample.test.js`, `test/sample-is-inert.test.js` | [x] screen, [ ] voice |
| 7a | **Agile team monitor**, "Audit chain". Only if captured live; else cut. | "Every verdict, approval, link and sign-off is an event in a hash chain that the monitor page checks." | 15, 35 | live only (not checked on the fresh site); `test/monitor.test.js` | [ ] |
| 8 | Install link, site pick (name hidden), scopes; the panel on a new work item | "Version 2.6.0, installed on a new site in our own organization. The panel is open. No claim is made on this site." (draft 5, approved 13 Dec) | 19 | live; label "Recorded on production 2.6.0, 9 Dec" (approved by the owner on 13 Dec) | [ ] |
| 9 | Figures card | "On blind set 9, the automated scorer counted 18 of 24 cases right, and 19 of 24 with one documented hand correction. 4 of the 24 were wrong changes that got Supported. In blind sets 6 to 9, 18 of 30 selected green-CI cases did not get Supported, and 12 did. This is a count over several builds, not a pooled rate. The app verifies after the merge." | 34 (22, 24) | card `docs/video/figures-card.md` (`docs/video/cards/figures-card.png`) | [ ] |
| 10 | End card | "Named checks establish the evidence. Agents assist the team. People keep the final decision." | 33 | card `docs/video/end-card.md` (`docs/video/cards/end-card.png`) | [ ] |
