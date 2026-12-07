// The pilot 2 runner (bakeoff/diversity/run.mjs) with a reviewer on a chat-completions server:
// a stub server in place of the second machine, and a temporary records folder.

import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const RUN = new URL('../bakeoff/diversity/run.mjs', import.meta.url).pathname;

test('the second-machine reviewer: JSON schema, no thinking, seed 7, one record per call, no address in the records', async () => {
  const seen = [];
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => {
      seen.push(JSON.parse(body));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: '{"verdict":"not_supported","reason":"stub"}' } }], usage: { completion_tokens: 9 } }));
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/v1`;
  const dir = mkdtempSync(join(tmpdir(), 'div-'));
  try {
    writeFileSync(join(dir, 'authors.jsonl'), `${JSON.stringify({ case: 'D7-1', author: 'qwen3-coder:30b', outcome: 'wrong', claim: 'Fixed it. done', diff: '-a\n+b', testsPassed: true })}\n`);
    const model = 'Qwen3.6-35B-A3B-Q4_K_M';
    const code = await new Promise((resolve) => {
      // --stop-at 24:00 is never reached, so the test does not depend on the time of day (the plan's
      // stop time is 14:55 SGT, and a run after it reviews nothing).
      const p = spawn(process.execPath, ['--no-warnings', RUN, 'review', '--model', model, '--openai-base-env', 'DIV_TEST_BASE', '--stop-at', '24:00'],
        { env: { ...process.env, DIV_TEST_BASE: url, DIVERSITY_RESULTS_DIR: dir } });
      p.on('close', resolve);
    });
    assert.equal(code, 0);
    assert.equal(seen.length, 1);
    assert.equal(seen[0].model, model);
    assert.equal(seen[0].temperature, 0);
    assert.equal(seen[0].seed, 7);
    assert.equal(seen[0].response_format.type, 'json_schema');
    assert.deepEqual(seen[0].chat_template_kwargs, { enable_thinking: false });
    assert.ok(!JSON.stringify(seen[0].messages).includes('qwen3-coder'), 'no author name in the reviewer prompt');
    const review = JSON.parse(readFileSync(join(dir, 'reviews.jsonl'), 'utf8'));
    assert.equal(review.verdict, 'not_supported');
    assert.equal(review.provider, 'Alibaba');
    const calls = readFileSync(join(dir, 'calls.jsonl'), 'utf8').trim().split('\n');
    assert.equal(calls.length, 1);
    for (const f of ['calls.jsonl', 'reviews.jsonl', 'run.log']) assert.ok(!readFileSync(join(dir, f), 'utf8').includes('127.0.0.1'), `no address in ${f}`);
  } finally {
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
