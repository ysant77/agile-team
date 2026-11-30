// The "load a sample case" button of the issue panel shows recorded results, not claims. This
// script makes src/frontend/sample-cases.js from the recorded GitHub answers of the judge pull
// requests (fixtures/judge-live/): each case goes through the panel's own actions and verifyClaim
// in memory (scripts/judge-live.mjs), and the stored verdict line becomes the panel's view model
// (src/verdict-view.js). No network call, no Jira call, no write outside this repository.
//   node scripts/sample-cases.mjs --write
// test/panel-sample.test.js checks that the committed file equals a fresh build.

import { readFileSync, writeFileSync } from 'node:fs';
import { CASES, REPO, fixturePath, recordedFetch, runCase } from './judge-live.mjs';
import { verdictView } from '../src/verdict-view.js';

// The three answers a claim can get, one case for each. U12 shows its first claim (before the
// sign-off), which is Cannot verify.
export const SAMPLE_IDS = ['U01', 'U04', 'U12'];

export async function buildSamples() {
  const out = [];
  for (const id of SAMPLE_IDS) {
    const { responses, capturedAt } = JSON.parse(readFileSync(fixturePath(id), 'utf8'));
    const { records } = await runCase(id, recordedFetch(responses));
    const record = { ...records[0], at: capturedAt };
    // The two people of the recorded run had stand-in ids; the sample names them as the panel
    // help does: account A records and links, account B claims.
    const view = JSON.parse(JSON.stringify(verdictView(record)).replaceAll('judge-account-a', 'account A').replaceAll('judge-account-b', 'account B'));
    out.push({ id, pr: CASES[id].pr, repo: REPO.split('/')[1], recordedOn: capturedAt.slice(0, 10), view });
  }
  return out;
}

export function moduleText(samples) {
  return '// Made by scripts/sample-cases.mjs from fixtures/judge-live/. Do not edit by hand.\n'
    + '// Recorded results of a real run on the demo cases, shown by the panel\'s sample button.\n'
    + `export const SAMPLE_CASES = ${JSON.stringify(samples, null, 1)};\n`;
}

if (process.argv[2] === '--write') {
  writeFileSync(new URL('../src/frontend/sample-cases.js', import.meta.url), moduleText(await buildSamples()));
}
