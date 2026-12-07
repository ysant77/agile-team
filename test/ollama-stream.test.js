// The streamed chat reply of the bake-off client (bakeoff/ollama.js), against a stub server on
// 127.0.0.1 (review of 7 Dec 2026, CG-07). A reply is ok only when the stream ends with exactly
// one final frame (done: true) with a known done_reason. Every other end is an error with a class.
// No model runs here.

import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';

let server;
let handler = null;
before(async () => {
  server = createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => handler(req, res, body));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  process.env.OLLAMA_URL = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.closeAllConnections?.(); server.close(); });

const { chat } = await import(`../bakeoff/ollama.js?stub=${Date.now()}`);
const ask = (opts = {}) => chat({ model: 'stub', messages: [{ role: 'user', content: 'hi' }], ...opts });
const frame = (o) => `${JSON.stringify(o)}\n`;
const FINAL = { done: true, done_reason: 'stop', eval_count: 5, eval_duration: 1e9, load_duration: 0 };
// Writes the parts one by one (each a Buffer or a string), then ends the reply unless keepOpen.
const serve = (parts, { status = 200, keepOpen = false } = {}) => {
  handler = async (_req, res) => {
    res.writeHead(status, { 'Content-Type': 'application/x-ndjson' });
    for (const p of parts) { res.write(p); await new Promise((r) => setTimeout(r, 5)); }
    if (!keepOpen) res.end();
  };
};

test('a complete stream is ok, with the content, the tokens and the done reason', async () => {
  serve([frame({ message: { content: '{"a":' }, done: false }), frame({ message: { content: '1}' }, done: false }), frame(FINAL)]);
  const r = await ask();
  assert.equal(r.ok, true, r.error);
  assert.equal(r.content, '{"a":1}');
  assert.equal(r.outputTokens, 5);
  assert.equal(r.doneReason, 'stop');
  assert.equal(r.truncated, false);
});

test('a content frame with done: false and then the end of the stream is not ok, even if the content is valid JSON', async () => {
  serve([frame({ message: { content: '{"verdict":"supported"}' }, done: false })]);
  const r = await ask();
  assert.equal(r.ok, false);
  assert.equal(r.errorClass, 'incomplete');
  assert.match(r.error, /no final frame/);
});

test('a last frame with no newline is read', async () => {
  serve([frame({ message: { content: 'x' }, done: false }), JSON.stringify(FINAL)]);
  const r = await ask();
  assert.equal(r.ok, true, r.error);
  assert.equal(r.content, 'x');
  assert.equal(r.outputTokens, 5);
});

test('a character split between two chunks is decoded once', async () => {
  const line = Buffer.from(frame({ message: { content: 'caf\u00e9 \u20ac \ud83d\ude00' }, done: false }));
  const at = line.indexOf(Buffer.from('\u20ac')) + 1; // inside the 3 bytes of the euro sign
  serve([line.subarray(0, at), line.subarray(at), frame(FINAL)]);
  const r = await ask();
  assert.equal(r.ok, true, r.error);
  assert.equal(r.content, 'caf\u00e9 \u20ac \ud83d\ude00');
});

test('a stream that stops sending is an error of class "stall"', async () => {
  serve([frame({ message: { content: 'x' }, done: false })], { keepOpen: true });
  const t0 = Date.now();
  const r = await ask({ stallMs: 150 });
  assert.equal(r.ok, false);
  assert.equal(r.errorClass, 'stall');
  assert.ok(Date.now() - t0 < 5000);
});

test('a second final frame, or data after the final frame, is an error', async () => {
  serve([frame({ message: { content: 'x' }, done: false }), frame(FINAL), frame(FINAL)]);
  let r = await ask();
  assert.equal(r.ok, false);
  assert.equal(r.errorClass, 'invalid_final');
  serve([frame(FINAL), frame({ message: { content: 'late' }, done: false })]);
  r = await ask();
  assert.equal(r.ok, false);
  assert.equal(r.errorClass, 'invalid_final');
});

test('a final frame with an unknown or missing done reason is an error; "length" is ok and marked truncated', async () => {
  serve([frame({ ...FINAL, done_reason: 'unload' })]);
  assert.equal((await ask()).errorClass, 'invalid_final');
  const { done_reason: _, ...noReason } = FINAL;
  serve([frame(noReason)]);
  assert.equal((await ask()).errorClass, 'invalid_final');
  serve([frame({ message: { content: 'x' }, done: false }), frame({ ...FINAL, done_reason: 'length' })]);
  const r = await ask();
  assert.equal(r.ok, true, r.error);
  assert.equal(r.truncated, true);
});

test('a frame that is not JSON is an error of class "invalid_json"', async () => {
  serve(['{"message":{"content":"x"},"done":fa\n', frame(FINAL)]);
  const r = await ask();
  assert.equal(r.ok, false);
  assert.equal(r.errorClass, 'invalid_json');
});

test('an error frame of the server keeps its text (the runner looks for "think" in it)', async () => {
  serve([frame({ error: 'model does not support thinking' })]);
  const r = await ask();
  assert.equal(r.ok, false);
  assert.equal(r.errorClass, 'server');
  assert.match(r.error, /think/);
});

test('an HTTP error status is an error of class "http" with the status', async () => {
  serve(['{"error":"model not found"}'], { status: 404 });
  const r = await ask();
  assert.equal(r.ok, false);
  assert.equal(r.errorClass, 'http');
  assert.match(r.error, /HTTP 404/);
});

test('a reply larger than the limit is an error of class "too_large"', async () => {
  serve([frame({ message: { content: 'x'.repeat(5000) }, done: false }), frame(FINAL)]);
  const r = await ask({ maxBytes: 1000 });
  assert.equal(r.ok, false);
  assert.equal(r.errorClass, 'too_large');
});

test('the time limit of the whole call is the error "timeout"', async () => {
  handler = (_req, res) => { res.writeHead(200); res.write(frame({ message: { content: 'x' }, done: false })); const t = setInterval(() => res.write(frame({ message: { content: 'x' }, done: false })), 20); res.on('close', () => clearInterval(t)); };
  const r = await ask({ timeoutMs: 200, stallMs: 5000 });
  assert.equal(r.ok, false);
  assert.equal(r.error, 'timeout');
  assert.equal(r.errorClass, 'timeout');
});

test('a server that closes the connection with no reply is an error of class "network"', async () => {
  handler = (req) => { req.socket.destroy(); };
  const r = await ask();
  assert.equal(r.ok, false);
  assert.equal(r.errorClass, 'network');
});
