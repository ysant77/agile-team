// The arm D reviewer harness (benchmark/run/arm_d.mjs), offline: a stub OpenAI-style server in
// place of a model. It checks the --model flag, the flight recorder (one line per call), resume
// (a run with a record is not made again) and the circuit breaker (a stop after failed cases).

import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const ROOT = new URL('..', import.meta.url).pathname;
const RUN = join(ROOT, 'benchmark/run');

function stub(mode) {
  const seen = [];
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => {
      seen.push(JSON.parse(body));
      if (mode === 'fail') { res.writeHead(500); res.end('down'); return; }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: 'no review' } }], usage: { prompt_tokens: 10, completion_tokens: 2 } }));
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, seen, url: `http://127.0.0.1:${server.address().port}/v1` })));
}

function armD(log, url, only) {
  const args = [join(RUN, 'arm_d.mjs'), '--rev', ROOT, '--out', join(RUN, 'evidence/set5-2026-11-19'), '--manifest', join(RUN, 'manifests/bench-manifest-5.json'),
    '--results', join(RUN, 'evidence/set5-2026-11-19/results.json'), '--truth', join(RUN, 'truth-5.json'), '--runs', '1', '--log', log,
    '--model', 'stub-model', '--openai-base-env', 'ARM_D_TEST_BASE', '--only', only, '--timeout-s', '20'];
  return new Promise((resolve) => {
    const p = spawn(process.execPath, ['--no-warnings', ...args], { env: { ...process.env, ARM_D_TEST_BASE: url } });
    let err = '';
    p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => resolve({ code, err }));
  });
}

test('the model flag, one record per call, and resume without a second call', async () => {
  const { server, seen, url } = await stub('ok');
  const log = mkdtempSync(join(tmpdir(), 'armd-'));
  try {
    const first = await armD(log, url, 'V01');
    assert.equal(first.code, 0, first.err);
    assert.equal(seen.length, 1);
    assert.equal(seen[0].model, 'stub-model');
    assert.equal(seen[0].temperature, 0);
    assert.equal(seen[0].seed, 1);
    const calls = readFileSync(join(log, 'calls.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    assert.equal(calls.length, 1);
    assert.equal(calls[0].model, 'stub-model');
    assert.equal(calls[0].case, 'V01');
    assert.equal(calls[0].error, null);
    assert.match(calls[0].promptHash, /^[0-9a-f]{64}$/);
    assert.ok(!JSON.stringify(calls[0]).includes('127.0.0.1'), 'the server address is not in the record');
    const again = await armD(log, url, 'V01');
    assert.equal(again.code, 0, again.err);
    assert.equal(seen.length, 1, 'no second call for a run that has a record');
  } finally {
    server.close();
    rmSync(log, { recursive: true, force: true });
  }
});

test('failed calls are recorded with their class, and the run stops after 3 failed cases in a row', async () => {
  const { server, url } = await stub('fail');
  const log = mkdtempSync(join(tmpdir(), 'armd-'));
  try {
    const r = await armD(log, url, 'V01,V02,V03,V05');
    assert.equal(r.code, 2);
    assert.match(r.err, /stopped: 3 failed cases in a row/);
    const calls = readFileSync(join(log, 'calls.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    assert.equal(calls.length, 3);
    assert.ok(calls.every((c) => c.error === 'server error'));
    assert.ok(!readdirSync(log).includes('V05-run1.json'), 'no case after the stop');
  } finally {
    server.close();
    rmSync(log, { recursive: true, force: true });
  }
});
