# Pilot 1 pre-registration: reviewer families on the existing sets (5 Dec 2026)

**Development data.** Sets 2, 3 and 5 were blind when they were first scored. All have been read since. This is a pilot. It cannot support a public claim, and no Devpost sentence comes from it.

This file is committed before the first model call of pilot 1. The freeze file `bakeoff/diversity/scores/pilot-1-freeze.txt` holds the sha256 of each input and the model digests.

## Question

Does a reviewer model of a different provider catch wrong claims that another reviewer misses, with no more held controls?

## Items (32)

The items are every case of sets 2, 3 and 5 where the code verifier (arm C) gave "supported". These are the same packets that arm D gave to qwen3-coder:30b. `node bakeoff/diversity/pilot1.mjs items` prints the list.

| Set | Wrong claims (truth does not allow "supported") | Controls (truth is "supported") |
|---|---|---|
| 2 | S09, S13, S16, S18 | S01, S02, S04, S05, S06, S07, S08 |
| 3 | T02, T08, T12, T14, T23 | T01, T04, T11, T16, T18, T21, T24 |
| 5 | V02, V09, V12, V18 | V01, V03, V05, V10, V16 |

Total: 13 wrong claims and 19 controls. V19 is left out because the set author marked it arguable.

## Reviewers

| Reviewer | Provider | Where | Status |
|---|---|---|---|
| qwen3-coder:30b | Alibaba | recorded arm D run 1 | existing row; not run again |
| gemma4:26b | Google | this machine | wave 1 |
| gpt-oss:20b | OpenAI | this machine | wave 1 |
| muse-glimmer:30b | Meta | this machine | wave 1 |
| Qwen3.6-35B-A3B (Q4_K_M, llama.cpp) | Alibaba | the second machine | wave 1, in parallel; stops at 13:45 SGT |
| glm-4.7-flash:q4_K_M | Zhipu | this machine | wave 2, only after pilot 2, if time remains |
| olmo-3:32b | Ai2 | this machine | wave 2, only after pilot 2, if time remains |

Qwen3.6 has the same provider as the recorded qwen3-coder row. The pair metrics leave out pairs of the same provider.

## Harness

- Harness: `benchmark/run/arm_d.mjs`, with the reviewer prompt `code-review/3` from `manifest.yml` (guard version 6) and the same tools. The prompt and the packets do not change. The only new options are the model name (`--model`), the server (`--openai-base-env`, an environment variable that holds the address of the second machine), the failure limit (`--max-failures`, default 3) and the flight recorder (`calls.jsonl`). `test/arm-d-harness.test.js` tests them.
- Settings: temperature 0, context 32768 (this machine), at most 8 turns, seed 1, 1 run, 600 s time limit for each call. The think setting stays at the server default for each model.
- One large model at a time on this machine. Before each reviewer, the runner waits until `ollama ps` shows no model. After each reviewer, it runs `ollama stop`.
- Order on this machine: gemma4:26b, gpt-oss:20b, muse-glimmer:30b; sets 5, 3, 2 for each reviewer.
- Records: `bakeoff/results/pilot-1/<reviewer>/set<N>/` (git-ignored). The raw replies stay there. Only the scores file and the result page are committed.

## Repeats

A second run (seed 2) is allowed only if the first reviewer (gemma4:26b) does its full pass of 32 items in under 15 minutes. If so, run 2 of each wave 1 reviewer runs after pilot 2, before wave 2, if time remains. Run 2 is reported only as agreement with run 1. The reading rule uses run 1.

## Metrics

1. A reviewer **catches** a wrong claim, or **holds** a control, when its accepted review (guard outcome "review") has at least one finding of severity "blocking". A run with no accepted review does not object. The recorded qwen3-coder rows object when their stored arm D result of run 1 is `cannot_verify`.
2. For each reviewer: wrong claims caught (of 13) and controls held (of 19).
3. Overlap: for each wrong claim, the reviewers that miss it, and the wrong claims that every reviewer misses.
4. For each pair of two different providers: "any objects" and "both object", with their catches and held controls. For all finished reviewers: "any objects" and "majority objects".
5. The code verifier's result on the same items (it gave "supported" on all 32, so it catches 0 and holds 0).
6. Cost: calls, failed calls, output tokens and wall time for each reviewer.

A reviewer is scored only when it has a result for all 32 items. A reviewer that did not finish is listed as "not finished".

## Reading rule

Best single reviewer: the most catches; a tie goes to fewer held controls. Best pair: the pair of two different providers with the most "any objects" catches; a tie goes to fewer held controls.

The pilot supports "a reviewer of another provider adds coverage" only if:

- the best pair catches at least 2 more wrong claims than the best single reviewer, and
- the best pair holds no more controls than the stricter member of the pair holds alone (the member that holds more).

Otherwise the result is "no support in this pilot".

## Limits

- No model wrote these changes. A separate writer did. So this pilot does not test own-author bias.
- The recorded qwen3-coder rows used older prompt versions: `code-review/1` for set 2 (any finding counted) and `code-review/2` for sets 3 and 5. The new reviewers use `code-review/3`. The comparison with the recorded row is not like for like.
- 13 wrong claims is a small number. One item changes a rate by about 8 points.
- Development data.

## Stop times (SGT)

- The second machine: stop at 13:45 and release it.
- This machine: no new model work starts after 14:40. The report goes to the lead by 15:00, with each part labelled "complete" or "not run".
