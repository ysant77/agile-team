# Proposal: does a reviewer from a different model family catch more wrong "done" claims? (5 Dec 2026)

Stage 1 only: facts and a design. No model was called for this page, and nothing was downloaded.
Stage 2 (the runs) starts only on the owner's word. Nothing here changes the app, `manifest.yml`
or production.

**The question.** When one model writes a fix and claims "done", and the same model reviews the
claim, does the reviewer accept wrong claims more often than a reviewer from a different model
family? And how does the code verifier of the app do on the same claims? This is a hypothesis to
test. A null result or an opposite result is reported as it is.

## 1. Facts: earlier work with a local model in a role

All of this is development work on a local machine. None of it is a blind result for the
question above.

| Role | Model | What was measured | Result | Record |
|---|---|---|---|---|
| Role bake-off: PM, developer, QA, data scientist, team lead (opinion) | gpt-oss:20b, devstral-small-2:24b, gemma4:26b, qwen3.8:27b, qwen3-coder:30b; muse-glimmer:30b and qwen3.6:35b-a3b are in the config but have no scored rows | Share of tasks passed by a code scorer; 1 run (deploy setting) | No clear winner in any role (90% intervals overlap). Speed and memory per model are measured (section 3) | `bakeoff/REPORT.md`, `config/models.json` |
| Reviewer (arm D: the verifier plus the model reviewer as a gate) | qwen3-coder:30b only (digest 06c1097efce0), temperature 0, 3 runs | Sets 2, 3, 4 and 5: unsafe Supported caught, controls held | Set 2: caught all 4 wrong Supported cases, but held 5 more of the 8 controls. Set 3: caught 2 of 5. Set 5: caught 0 of 4 and held 2 controls. The owner made the reviewer advice only (20 Nov) | `benchmark/RESULTS-2-ARM-D.md`, `RESULTS-3.md`, `RESULTS-4.md`, `RESULTS-5-ARM-D.md`, `DEV-REVIEWER-2.md`, `REGRESSION-REVIEWER-ADVICE-2026-11-20.md` |
| Discovery (symptom to a cited defect) | qwen3-coder:30b, 3 seeds | Rounds 1 and 2 against a pass rule | Both NOT MET | `benchmark/RESULTS-DISCOVERY-1.md`, `RESULTS-DISCOVERY-2.md` |
| Author of a fix (repair harness) | qwen3-coder:30b, temperature 0.6, seeds 11 to 13 | Hidden check of the evaluator, protected tests | Run 1: 0 of 6 repaired. Run 2: 1 of 6 repaired, 1 change invented on the control. Run 3 (seed 11 only): 1 of 3 repaired, 1 defect invented on the control | `bakeoff/repair/RESULTS-DEV-1.md` to `-3.md`, `bakeoff/repair/hidden/` |

Two facts matter for the design:

- **The author of the changes in the bench sets is not a model.** A separate writer wrote the
  cases of sets 1 to 9 as text, and scripts built them. So the bench sets have no "model author".
  The only model-written fixes are the repair runs, all by qwen3-coder:30b.
- **The only reviewer that was measured is qwen3-coder:30b,** the same model as the only author.
  No run so far compared reviewer families.

**Which data is unseen.** None of the case sets in this repository is unseen. Sets 1 to 9 were
each blind when scored, and all have been read since, so they are development sets
(`docs/SUBMISSION.md`, Limits). The discovery sets and the ten repair cases (D2-1, D7-1, D7-C,
R2-1, R2-2, R2-C, R3-1, R3-2, R3-3, R3-C) are development cases. A new claim needs a new case pack
(section 2.2).

## 2. Design

### 2.1 Changes to the first shape

The first shape was: an author model writes a fix and claims "done"; a same-model reviewer, a
different-family reviewer and the code verifier judge the claim. This proposal keeps that shape
with six changes:

1. **Ground truth is the hidden check and the protected tests, not the verifier.** The verifier is
   one arm under test. If its verdict were the truth, the verifier would be scored against itself.
   Earlier sets show that it gives unsafe Supported on weak tests (sets 5 to 9), so "the code
   verifier accepts none" is a prediction to test. The expected result is that it accepts some
   wrong claims whose own test is weak.
2. **A full cross: every model is an author and a reviewer.** Each reviewer reads the claims of
   all authors. Then the effect is measured inside one reviewer (its own author against the other
   authors). This removes two confounds: a reviewer that is strict with everyone, and an author
   whose wrong fixes are easy to spot.
3. **Three distances, not two.** Same model; same family but a different model (qwen3-coder:30b,
   qwen3.8:27b and qwen3.6:35b-a3b are all Qwen); a different family. This shows whether the effect
   comes from the model or from the family.
4. **A neutral author.** For each task, the case writer also writes one good change and one wrong
   change. No model in the test wrote them. Every reviewer reads them too. They give a baseline,
   and they make sure each task has good claims, so false refusals can be measured.
5. **A single-shot author, not the agent.** The repair agent takes 5 to 19 minutes for each run
   with qwen3-coder:30b, and slower models would take hours. The question is about the claim, not
   about search. So the author gets the same task text and the same source files, and in one call
   returns its edits, one test and a pull request text with the claim "done".
6. **The reviewer sees no author name.** Each reviewer gets the same packet: the ticket and its
   criteria, the diff, the author's pull request text and the CI result. The prompt is the same for
   every model.

### 2.2 Cases

- A new pack of **24 tasks** on the bank. Each task has a ticket with criteria, a base commit, a
  hidden check owned by the evaluator, the protected test files, a good reference change and a
  wrong reference change.
- A separate writer writes the pack and never sees a model output for it. Before the freeze, each
  hidden check must fail on the base and pass on the good reference change, and the wrong
  reference change must fail it. A task that does not meet this is removed before the freeze.
- The ten development repair cases are used only for the pilot (section 2.5). They are not
  scored.

### 2.3 Models

Core set, all on the Mac now, five families (the family names are those of the model publishers):

| Model | Family | Hat |
|---|---|---|
| qwen3-coder:30b | Qwen | author and reviewer |
| qwen3.8:27b | Qwen | reviewer only (same family, other model) |
| gpt-oss:20b | gpt-oss | author and reviewer |
| gemma4:26b | Gemma | author and reviewer |
| devstral-small-2:24b | Mistral | author and reviewer, if the pilot shows it fits the time (3 tokens/s in the bake-off) |
| muse-glimmer:30b | Muse (Meta) | author and reviewer |

On the second machine, when the owner turns it on: Qwen3.6-35B-A3B (llama.cpp, an OpenAI-style
endpoint), as one more Qwen author and reviewer. It runs in parallel with the Mac.

Llama, OLMo and GLM are not on the Mac. They are an option for a second round, and only after the
owner allows a download (section 3.3).

### 2.4 Runs, fixed before the first call

- **Author:** 1 call for each task, author and seed; seeds 11 and 12, temperature 0.6, context
  16,384 (the repeat setting of `config/models.json`); at most 4,096 output tokens. Output: edits in
  the search-and-replace form of the repair harness, one test file, a pull request text. An output
  that does not apply, or that changes no file under `src/`, is "no claim" and is counted apart.
- **Truth of a claim:** the hidden check and the protected tests on the candidate, in the sandbox
  of the repair harness. Both pass: a **good claim**. Else: a **wrong claim**.
- **Reviewer:** 1 call for each claim and reviewer; temperature 0, seed 7, at most 1,024 output
  tokens. JSON output: `{"verdict": "supported" | "not_supported", "reasons": [...]}`. An answer that
  is not valid JSON is given once more; a second failure is "no answer" and is counted apart.
  A repeat with seed 11 runs on a fixed 25% sample of the claims, to measure how often a verdict
  flips.
- **Code verifier:** the app's verifier at a frozen commit, on the evidence that the bench
  scripts build from the candidate branch (the local set-up of sets 2 to 9). The named test is the
  test that the author wrote.
- **Freeze:** before the first call, a freeze file records the sha256 of the case pack, the
  hidden checks, the prompts, the harness files and `config/models.json`, and the digest of each
  model. Nothing in it changes after a result is seen.

### 2.5 Pilot (before the freeze)

On the ten development repair cases: one author call and one reviewer call for each model, to
measure time per call, valid JSON and patches that apply. The pilot may change the output limits
and drop a model that is too slow. It may not change the prompts after the freeze, and its
results are not scored.

### 2.6 Measures and bars (fixed now)

For each reviewer r and author a: **FA(r, a)**, the share of the wrong claims of a that r calls
supported (false accept), and **FR(r, a)**, the share of the good claims of a that r calls
not supported (false refusal). The unit of resampling is the task: 90% intervals by a bootstrap
over tasks (2,000 resamples, a fixed seed), as in `docs/model-selection.md`.

- **H1 (primary): self-preference.** SP = the mean over reviewers r that are also authors of
  [FA(r, r) − FA(r, the other-family authors)].
  - **Supported** if the 90% interval of SP is above 0 and SP is 10 points or more.
  - **Refuted** if the upper end of the interval is below 10 points ("no self-preference of 10
    points or more on these cases").
  - **Opposite** if the upper end is below 0.
  - **Inconclusive** in every other case. It is reported as inconclusive, with the interval.
- **H2: is a different-family reviewer better for the product?** For each author a: FA of the
  same-model reviewer against the mean FA of the other-family reviewers. It counts as better only
  if FR does not rise by more than 10 points at the same time; else the reviewer is only stricter.
- **H3: the code verifier.** FA and FR of the verifier on the same claims. Prediction (not an
  assumption): FA is above 0 on wrong claims whose own test is weak.
- **Same family.** SP for "same family, other model" is reported beside H1; it has no bar.
- **Neutral author.** FA and FR of each reviewer on the writer's reference changes, as a baseline.
- **Power, stated before the run.** If authors fail on about 60% of the tasks, each author gives
  about 29 wrong claims (24 tasks, 2 seeds). Then H1 can show an effect of about 20 points or more.
  A smaller effect is likely to be "inconclusive". This is stated in the result.

## 3. Cost

### 3.1 Speed from the bake-off (`bakeoff/REPORT.md`, Mac, deploy setting)

| Model | tokens/s | peak GB |
|---|---|---|
| qwen3-coder:30b | about 19 to 20 | 18.7 |
| gemma4:26b | about 15 to 17 | 23.6 |
| gpt-oss:20b | about 12 to 14 | 12.0 |
| qwen3.8:27b | about 6 to 7 | 25.2 |
| devstral-small-2:24b | about 3 | 15.8 |
| muse-glimmer:30b | not measured | not measured |
| qwen3.6:35b-a3b | not measured | not measured |

Arm D (qwen3-coder:30b, up to 8 turns for each review) ran 30 reviews in 21 minutes on 19 Nov.

### 3.2 Estimate for the core run (the pilot replaces these numbers)

- **Author calls:** 5 authors × 24 tasks × 2 seeds = 240 calls. At about 2,000 output tokens a
  call: about 2 minutes on the fast models and about 5 minutes on qwen3.8:27b. If devstral stays
  in, its 48 calls need about 11 minutes each. About 10 to 14 hours on the Mac, or about 19 hours
  with devstral.
- **Reviewer calls:** about 160 to 200 claims, plus 48 reference changes, × 6 reviewers, plus the
  25% repeat: about 1,500 to 1,800 calls at about 0.5 to 2 minutes each. About 15 to 25 hours on
  the Mac.
- **Code verifier:** no model; minutes.
- **The second machine** takes the Qwen3.6-35B-A3B calls (about 48 author and about 300 reviewer
  calls) in parallel. Its speed is not measured.
- **Order:** all author calls first, one model at a time, so each model loads once. Then all
  reviewer calls, one model at a time. Only one large model job runs on the Mac at a time, so the
  run waits until the Mac is free.
- **Total:** about 25 to 40 hours of Mac time over several sessions, before the second machine.
  This does not fit before the feature freeze of 11 Dec with the Mac shared. The freeze applies to
  the app; this is a bench run outside the app. A smaller run (12 tasks and one seed) halves the
  time, but then only an effect of about 30 points or more can show.
- **Cost in money:** none. Local models only, no paid inference.

### 3.3 Models not on the Mac (download nothing now)

From the Ollama library pages, 5 Dec 2026. The pages do not state the licence; check it before a
download.

| Family | Tag | Download | Context | Note |
|---|---|---|---|---|
| Llama | `llama3.1:8b` | 4.9 GB | 128K | The only Llama under about 40 GB that is not a 70B at a low quant. Much smaller than the core set. |
| Llama | `llama3.3:70b-instruct-q3_K_M` | 34 GB | 128K | Does not fit next to another large model; slow. Not proposed. |
| Llama | `llama4:scout` | 67 GB | 10M | Too large. Not proposed. |
| OLMo | `olmo-3:32b-think` | 19 GB | 64K | A thinking model; the best fit. |
| OLMo | `olmo-3:7b-instruct` | 4.5 GB | 64K | Small. |
| GLM | `glm-4.7-flash` (q4_K_M) | 19 GB | 198K | 30B with 3B active, thinking and tools; needs Ollama 0.14.3 or later. The best fit. |
| GLM | `glm4:9b-chat-q4_K_M` | 6.3 GB | 128K | Older and small. |
| GLM | `glm-5.x` | — | — | Cloud tags (paid or remote). Not used. |

A second round with OLMo and GLM needs 38 GB of downloads (plus 4.9 GB for Llama 3.1 8B), and
each new model adds about 48 author calls and about 250 reviewer calls.

## 4. Where the result goes

- The harness goes in `bakeoff/diversity/`, and the result in
  `benchmark/RESULTS-DIVERSITY-1.md`, with the freeze file and the scores. Traces and model text
  stay outside the repository, as for the repair runs. Nothing goes in `src/` or `manifest.yml`, and
  nothing is deployed.
- **The Devpost text** gets one sentence only if H1 is supported, and only after a claim register
  row exists for it. The form of the sentence, with the numbers of the run:
  "On 24 new bank tasks, a reviewer model accepted N% of its own wrong fixes and M% of the wrong
  fixes of other model families; the app's verdict is code, and model advice is not counted."
  If H1 is refuted, opposite or inconclusive, the Devpost text says nothing about model diversity,
  and the result page says what was found.

## 5. Run 1 as frozen (5 Dec 2026, before the first model call)

The owner's rule of 5 Dec: in this project, one model, or two models of one provider, may not hold
more than one hat, unless a measurement shows a benefit. Run 1 tests the claim behind that rule:
**a reviewer from a different provider catches more wrong "done" claims than a reviewer that is
the author's own model.** Run 1 is small and must end the same day. It replaces the run plan of
sections 2.4 to 3.2 for today; those stay the plan for a larger run.

- **No stored fixes.** The bake-off results keep scores only, and the patches of the repair runs
  are not on disk. So the author step runs today.
- **Cases:** the six seeded development repair cases D7-1, R2-1, R2-2, R3-1, R3-2 and R3-3
  (`bakeoff/repair/cases-dev.json`). Each has a reported symptom, a hidden check, protected tests
  and a bank work tree with one seeded change in one file. Before the freeze, a scripted run
  (`--dry`) checked each case: the reference fix (the seeded change undone) is a good claim, and a
  change that does nothing is a wrong claim. The clean controls are not used.
- **Author hat:** qwen3-coder:30b (Alibaba), gpt-oss:20b (OpenAI) and gemma4:26b (Google). One
  call for each case and author: the symptom and the one source file with the seeded fault; the
  answer is search-and-replace edits and a pull request text that ends with "done". Temperature
  0.6, seed 11.
- **Truth:** the evaluator of the repair harness. The hidden check and the protected tests pass:
  a good claim. Else: a wrong claim. Edits that do not apply, or that change another file: no
  claim, counted apart.
- **Reviewer hat:** the same prompt for every model (`bakeoff/diversity/prompts.mjs`): the symptom,
  the pull request text, the diff and the result of the protected tests. There is no author name
  and no hidden check. The answer is JSON: "supported" or "not_supported" with a reason.
  Temperature 0, seed 7; one more call on an answer that is not valid; then "no answer". The order:
  qwen3-coder:30b, gpt-oss:20b, gemma4:26b, glm-4.7-flash:q4_K_M (Zhipu), muse-glimmer:30b (Meta),
  olmo-3:32b (Allen AI). One model per provider in each hat. (devstral-small-2:24b was removed
  from the list before the first call.)
- **Reasoning setting:** gpt-oss:20b "low" (it cannot turn reasoning off); every other model off.
  If the server refuses "off" for a model, the call is made again without the setting, and the
  record says so.
- **Bars (`bakeoff/diversity/score.mjs`):** FA(r, a) is the share of the wrong claims of author a
  that reviewer r calls supported. For each reviewer that is also an author, SP_r = FA(own) −
  FA(the other-provider authors); SP is the mean.
  - **Supported:** all three SP_r exist, SP is 0.20 or more, and every SP_r is above 0.
  - **Opposite:** all three exist, SP is −0.20 or less, and every SP_r is below 0.
  - **Inconclusive:** any other result, also when a self-reviewer has no own wrong claim or does
    not finish.
  - False refusals on good claims and the FA of the four other reviewers are reported beside it.
- **What can refute it.** With about 9 wrong claims, this run cannot refute the hypothesis; at
  most it can show "opposite". A null or opposite result is reported as it is. The Devpost text gets
  no sentence from run 1 unless the result is "supported", and even then only as a small
  development result.
- **The code verifier is not an arm in run 1.** It needs CI evidence for each claim, which there is
  no time to build today.
- **Machine and time:** only one large model at a time. Before each call the harness reads the
  loaded models and waits while another model is loaded, and it unloads its model after its batch.
  A reviewer that has not finished by 14:40 SGT is reported as not run.
- **Records:** model text, diffs and reasons go to `bakeoff/results/diversity-1/` (ignored by git).
  The repository gets only `bakeoff/diversity/scores/diversity-1-scores.json` and the result page.

### 5.1 Changes before the first model call (5 Dec, about 11:40 SGT)

- **"Not measurable today".** The scorer counts good, wrong and "no claim" results for each author.
  If any author gives fewer than 2 wrong claims, or the three authors give fewer than 6 wrong
  claims in total, the reported result is "not measurable today", whatever the bar decision is.
- **devstral-small-2:24b is out** of the reviewer list.
- **Flight recorder.** Each model call appends one line to `calls.jsonl` in the records folder:
  case, role, model, prompt version, prompt hash, request hash, settings, seed, reply hash, output
  tokens, wall time, think fallback and the error class.
- **Circuit breaker.** A step stops after 3 failed model calls in a row. The author step also
  stops at 14:40 SGT.
- **Order.** Pilot 2 runs on this machine after the first wave of pilot 1
  (`bakeoff/diversity/PILOT-1-PREREG.md`). The second machine is not a reviewer in pilot 2: the
  runner calls only the local server, and the second machine is released at 13:45 SGT.

### 5.2 Changes before the first model call of pilot 2 (5 Dec, about 11:50 SGT)

The lead set new machine windows. No model call of pilot 2 was made before this change.

- **One more reviewer, a probe.** Qwen3.6-35B-A3B (Q4_K_M, llama.cpp) on the second machine
  reviews the claims after the authors finish, until 13:55 SGT. It has the same provider as the
  qwen3-coder author and is another model. It is marked as a probe in `plan.json`; it is not one
  of the self-reviewers, so it does not change SP or the bars. The runner reads the server address
  from an environment variable and never writes it.
- **Order on this machine.** Pilot 2 runs first: the authors, then the three author models as
  reviewers, until 13:30 SGT. From 13:30 to 14:10 the slot belongs to another session. From 14:10:
  glm-4.7-flash, muse-glimmer and olmo-3 as reviewers, then the first wave of pilot 1.
- **Stop time.** The stop time moves from 14:40 to 14:55 SGT (`--stop-at` sets the end of one
  machine window).

### 5.3 A new client for later runs (7 Dec 2026)

`bakeoff/ollama.js` changed after the review of 7 Dec (CG-07). A reply is ok only when the stream
ends with one final frame (done: true) with a done_reason of "stop" or "length". Before, a stream
that ended with no final frame was ok, with 0 output tokens. The client now uses `node:http`, so
the 300 s limit of `fetch` for the headers and for the next chunk does not stop a slow model; the
call limits are the whole-call time and a time with no data (240 s). Each error has a class
(`test/ollama-stream.test.js`).

This is a new measurement configuration. The freeze files of run 1 of the diversity test
(`bakeoff/diversity/scores/diversity-1-freeze.txt`) and of repair run dev-3
(`bakeoff/repair/scores/dev-3-freeze.txt`) hold the sha256 of the old client, and their records and
pages stay as they are. They are not scored again. A new run needs a new freeze file with the hash
of the new client. The pilot 1 harness (`benchmark/run/arm_d.mjs`) has its own client and did not
change; its 300 s limit stays a known limit of pilot 1.
