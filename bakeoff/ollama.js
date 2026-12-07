// Minimal Ollama client for the role bake-off. Local server only; no paid service.

import http from 'node:http';
import https from 'node:https';

export const OLLAMA_URL = process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434';

async function call(path, body, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${OLLAMA_URL}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`${path}: HTTP ${res.status} ${await res.text()}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// One chat turn. `format` is a JSON schema for structured output. Settings (temperature, seed,
// context, reasoning level) come from bakeoff/models.js, so this client holds no per-model rule.
//
// The reply is a stream of JSON lines (NDJSON). Review of 7 Dec 2026 (CG-07): the reply is ok only
// when the stream ends with exactly one final frame (done: true) with a done_reason of "stop" or
// "length", and nothing after it. Every other end is an error with a class (errorClass):
//   incomplete     the stream ended with no final frame (the content may still parse as JSON)
//   invalid_final  a second final frame, data after the final frame, or an unknown done_reason
//   invalid_json   a line that is not JSON
//   server         an error frame of the server (its text is kept)
//   http           a status other than 200
//   stall          no data for `stallMs`
//   timeout        the whole call took more than `timeoutMs` (error "timeout", as before)
//   too_large      the reply is larger than `maxBytes`
//   network        the connection failed or closed early
// The request uses node:http, not fetch: fetch stops at 300 s while it waits for the headers or
// for the next chunk, below the time limits of a slow model. Here only `timeoutMs` and `stallMs`
// stop a call. The last line may have no newline, and the decoder is flushed at the end, so a
// character split between two chunks is read once.
export async function chat({ model, messages, format, tools, settings, timeoutMs = 900_000, stallMs = 240_000, maxBytes = 8_000_000 }) {
  const { temperature = 0, seed = 7, numCtx = 16_384, think = false, numPredict = null } = settings ?? {};
  const started = Date.now();
  const body = JSON.stringify({
    model,
    messages,
    format,
    ...(tools ? { tools } : {}),
    stream: true,
    ...(think === null ? {} : { think }),
    keep_alive: '10m',
    options: { temperature, seed, num_ctx: numCtx, ...(numPredict ? { num_predict: numPredict } : {}) },
  });
  try {
    const frames = await streamLines(`${baseUrl()}/api/chat`, body, { timeoutMs, stallMs, maxBytes });
    let content = '';
    const toolCalls = [];
    let last = null;
    for (const part of frames) {
      if (last) throw new StreamError('invalid_final', part.done ? 'more than one final frame' : 'data after the final frame');
      if (part.error) throw new StreamError('server', String(part.error));
      content += part.message?.content ?? '';
      for (const call of part.message?.tool_calls ?? []) toolCalls.push(call.function ?? call);
      if (part.done === true) last = part;
    }
    if (!last) throw new StreamError('incomplete', 'the stream ended with no final frame');
    if (!['stop', 'length'].includes(last.done_reason)) throw new StreamError('invalid_final', `unknown done_reason: ${last.done_reason ?? 'none'}`);
    const evalS = (last.eval_duration ?? 0) / 1e9;
    return {
      ok: true,
      content,
      toolCalls,
      outputTokens: last.eval_count ?? 0,
      tokensPerS: evalS > 0 ? (last.eval_count ?? 0) / evalS : null,
      loadS: (last.load_duration ?? 0) / 1e9,
      doneReason: last.done_reason,
      truncated: last.done_reason === 'length',
      wallS: (Date.now() - started) / 1000,
    };
  } catch (error) {
    const errorClass = error instanceof StreamError ? error.kind : 'network';
    const text = errorClass === 'timeout' ? 'timeout' : `${errorClass}: ${String(error.message ?? error)}`;
    return { ok: false, error: errorClass === 'server' ? String(error.message) : text, errorClass, wallS: (Date.now() - started) / 1000 };
  }
}

const baseUrl = () => process.env.OLLAMA_URL ?? OLLAMA_URL;

class StreamError extends Error {
  constructor(kind, message) {
    super(message);
    this.kind = kind;
  }
}

// POSTs `body` and resolves with the parsed lines of the reply, or rejects with a StreamError.
function streamLines(url, body, { timeoutMs, stallMs, maxBytes }) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const lib = target.protocol === 'https:' ? https : http;
    let done = false;
    let stall = null;
    const finish = (error, value) => {
      if (done) return;
      done = true;
      clearTimeout(whole);
      clearTimeout(stall);
      if (error) { req.destroy(); reject(error); } else resolve(value);
    };
    const whole = setTimeout(() => finish(new StreamError('timeout', 'timeout')), timeoutMs);
    const idle = () => { clearTimeout(stall); stall = setTimeout(() => finish(new StreamError('stall', `no data for ${stallMs / 1000} s`)), stallMs); };
    const req = lib.request(target, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } }, (res) => {
      idle();
      const decoder = new TextDecoder();
      let buffer = '';
      let bytes = 0;
      const frames = [];
      const take = (line) => {
        const text = line.trim();
        if (!text) return true;
        try {
          frames.push(JSON.parse(text));
          return true;
        } catch {
          finish(new StreamError('invalid_json', `a line is not JSON: ${text.slice(0, 80)}`));
          return false;
        }
      };
      res.on('data', (chunk) => {
        if (done) return;
        idle();
        bytes += chunk.length;
        if (bytes > maxBytes) { finish(new StreamError('too_large', `the reply is larger than ${maxBytes} bytes`)); return; }
        buffer += decoder.decode(chunk, { stream: true });
        if (res.statusCode !== 200) return;
        let newline;
        while ((newline = buffer.indexOf('\n')) >= 0) {
          const line = buffer.slice(0, newline);
          buffer = buffer.slice(newline + 1);
          if (!take(line)) return;
        }
      });
      res.on('end', () => {
        if (done) return;
        buffer += decoder.decode();
        if (res.statusCode !== 200) { finish(new StreamError('http', `/api/chat: HTTP ${res.statusCode} ${buffer.slice(0, 500)}`)); return; }
        if (take(buffer)) finish(null, frames);
      });
      res.on('aborted', () => finish(new StreamError('network', 'the connection closed during the reply')));
      res.on('error', (e) => finish(new StreamError('network', e.message)));
      res.on('close', () => { if (!res.complete) finish(new StreamError('network', 'the connection closed during the reply')); });
    });
    req.on('error', (e) => finish(new StreamError('network', e.message)));
    req.end(body);
  });
}

export async function loaded() {
  const r = await call('/api/ps', null, 10_000);
  return (r.models ?? []).map((m) => ({ name: m.name, sizeBytes: m.size, vramBytes: m.size_vram }));
}

export async function unload(model) {
  await call('/api/generate', { model, keep_alive: 0 }, 60_000);
}

export async function digest(model) {
  const r = await call('/api/tags', null, 10_000);
  return (r.models ?? []).find((m) => m.name === model)?.digest ?? null;
}

export function parseJson(text) {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    const match = String(text).match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return { ok: true, value: JSON.parse(match[0]), repaired: true };
      } catch { /* fall through */ }
    }
    return { ok: false, value: null };
  }
}
