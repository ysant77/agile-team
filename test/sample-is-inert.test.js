// A sample is inert (outside review of 1 Dec). The issue panel (src/frontend/panel.jsx) shows a
// recorded sample when a person presses "Show sample", and hides it on "Close the sample". This
// test runs the real panel module, not a copy: it turns the JSX of panel.jsx into
// React.createElement calls, and runs App with a small hook runtime, a fake Forge bridge and a
// fetch spy. It presses each sample button and the close button, and then asserts:
// - no resolver call (invoke) after the first load: the frontend writes storage and audit events
//   only through resolvers, so no resolver call means no storage write and no audit event;
// - no network call (fetch);
// - the panel state that holds the work item's own data (the getPanel answer) is the same object,
//   with the same content, and the real verdict is on the screen while the sample is open;
// - after the close, the panel shows the same texts as before the sample was opened.

import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { parse } from '@babel/parser';
import _traverse from '@babel/traverse';
import _generate from '@babel/generator';
import * as t from '@babel/types';
import { SAMPLE_CASES } from '../src/frontend/sample-cases.js';
import { SAMPLE_CLOSE, SAMPLE_HEADING, sampleButton } from '../src/frontend/sample-section.js';

const traverse = _traverse.default ?? _traverse;
const generate = _generate.default ?? _generate;
const here = new URL('../src/frontend/', import.meta.url);

// JSX to React.createElement, with the usual rules for text children.
function jsxText(value) {
  if (!value.includes('\n')) return value;
  const lines = value.split(/\r\n|\n|\r/);
  const kept = lines.map((l, i) => {
    let s = l.replace(/\t/g, ' ');
    if (i !== 0) s = s.replace(/^[ ]+/, '');
    if (i !== lines.length - 1) s = s.replace(/[ ]+$/, '');
    return s;
  }).filter(Boolean);
  return kept.join(' ');
}
function tagOf(name) {
  if (t.isJSXIdentifier(name)) return /^[a-z]/.test(name.name) ? t.stringLiteral(name.name) : t.identifier(name.name);
  if (t.isJSXMemberExpression(name)) return t.memberExpression(tagOf(name.object), t.identifier(name.property.name));
  throw new Error(`JSX name not handled: ${name.type}`);
}
function children(list) {
  return list.flatMap((c) => {
    if (t.isJSXText(c)) { const s = jsxText(c.value); return s ? [t.stringLiteral(s)] : []; }
    if (t.isJSXExpressionContainer(c)) return t.isJSXEmptyExpression(c.expression) ? [] : [c.expression];
    if (t.isJSXSpreadChild(c)) return [t.spreadElement(c.expression)];
    return [c];
  });
}
const createElement = t.memberExpression(t.identifier('React'), t.identifier('createElement'));
export function jsxToJs(source) {
  const ast = parse(source, { sourceType: 'module', plugins: ['jsx'] });
  traverse(ast, {
    JSXElement: { exit(p) {
      const open = p.node.openingElement;
      const props = open.attributes.map((a) => (t.isJSXSpreadAttribute(a)
        ? t.spreadElement(a.argument)
        : t.objectProperty(t.stringLiteral(a.name.name), a.value === null ? t.booleanLiteral(true)
          : t.isJSXExpressionContainer(a.value) ? a.value.expression : t.stringLiteral(a.value.value))));
      p.replaceWith(t.callExpression(createElement, [tagOf(open.name), props.length ? t.objectExpression(props) : t.nullLiteral(), ...children(p.node.children)]));
    } },
    JSXFragment: { exit(p) {
      p.replaceWith(t.callExpression(createElement, [t.memberExpression(t.identifier('React'), t.identifier('Fragment')), t.nullLiteral(), ...children(p.node.children)]));
    } },
  });
  return generate(ast).code;
}

// The UI Kit components as named stand-ins, as in the other panel tests.
const NAMES = ['Box', 'Button', 'DynamicTable', 'Heading', 'Inline', 'Lozenge', 'SectionMessage', 'Stack', 'Text', 'TextArea', 'Textfield', 'User'];
const UI = Object.fromEntries(NAMES.map((n) => [n, Object.defineProperty(() => null, 'name', { value: n })]));

// Loads panel.jsx with its imports of 'react' (hooks), '@forge/react' and '@forge/bridge' given by
// the test; every other import is the real module.
async function loadPanel(fakes) {
  let code = jsxToJs(readFileSync(new URL('panel.jsx', here), 'utf8'));
  const react = import.meta.resolve('react');
  code = code
    .replace(/import React, \{ useEffect, useState \} from 'react';/, `import React from '${react}';\nconst { useEffect, useState } = globalThis.__inert.hooks;`)
    .replace(/import ForgeReconciler, \{([^}]*)\} from '@forge\/react';/, (_m, names) => `const { ForgeReconciler, ${names.trim()} } = globalThis.__inert.forge;`)
    .replace(/import \{ invoke \} from '@forge\/bridge';/, 'const { invoke } = globalThis.__inert.bridge;')
    .replace(/from '\.\.?\/([^']+)'/g, (_m, p) => `from '${new URL(_m.includes("'../") ? `../${p}` : p, here).href}'`);
  assert.doesNotMatch(code, /from '@forge\//, 'no Forge module is loaded for real');
  const dir = mkdtempSync(join(tmpdir(), 'panel-inert-'));
  const file = join(dir, 'panel.mjs');
  writeFileSync(file, code);
  globalThis.__inert = fakes;
  try {
    await import(pathToFileURL(file).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// A small hook runtime: state by call order, effects with [] run once after the first render.
function runtime() {
  const state = [];
  const effects = [];
  let i = 0;
  let first = true;
  const hooks = {
    useState: (init) => {
      const k = i; i += 1;
      if (!(k in state)) state[k] = typeof init === 'function' ? init() : init;
      return [state[k], (v) => { state[k] = typeof v === 'function' ? v(state[k]) : v; }];
    },
    useEffect: (fn) => { if (first) effects.push(fn); },
  };
  return { hooks, state, render(App) { i = 0; const tree = App(); if (first) { first = false; effects.splice(0).forEach((f) => f()); } return tree; } };
}

// Flattens an element tree to [component, own text, props] rows; function components that are not
// UI Kit stand-ins are called.
function flatten(el, out = []) {
  if (el === null || el === undefined || el === false || el === true) return out;
  if (Array.isArray(el)) { el.forEach((x) => flatten(x, out)); return out; }
  if (typeof el === 'string' || typeof el === 'number') { out.push(['#text', String(el)]); return out; }
  if (typeof el.type === 'function' && !NAMES.includes(el.type.name)) return flatten(el.type(el.props), out);
  if (typeof el.type !== 'function') return flatten(el.props?.children, out); // Fragment, StrictMode
  const kids = [];
  flatten(el.props?.children, kids);
  out.push([el.type.name, kids.filter(([n]) => n === '#text').map(([, s]) => s).join(''), el.props]);
  for (const k of kids) if (k[0] !== '#text') out.push(k);
  return out;
}
const texts = (rows) => rows.map(([, s]) => s).filter(Boolean);
const settle = () => new Promise((r) => setImmediate(r));

// The work item's own data: a real Contradicted verdict that is none of the samples.
const REAL_WHY = 'REAL VERDICT of this work item: test_real passes on base, so it does not reproduce the problem';
const realView = { ...structuredClone(SAMPLE_CASES[1].view), why: REAL_WHY };
const PANEL = {
  view: realView, notChecked: null, prLink: null, signoff: null, approval: null, reviews: [], spec: { acceptanceCriteria: [] },
  verdicts: [{ claimId: 'BANK-1:1', at: '2026-12-01T10:00:00.000Z', result: 'contradicted', type: 'done', reason: REAL_WHY }],
};

test('opening and closing each sample makes no resolver call, no network call, and keeps the real verdict', async (tc) => {
  const calls = [];
  const fetches = [];
  tc.mock.method(globalThis, 'fetch', async (...a) => { fetches.push(a); throw new Error('no network in this test'); });
  let root = null;
  const rt = runtime();
  await loadPanel({
    hooks: rt.hooks,
    forge: { ForgeReconciler: { render: (el) => { root = el; } }, ...UI },
    bridge: { invoke: async (name, payload) => { calls.push([name, payload]); return name === 'getPanel' ? structuredClone(PANEL) : { drafts: [] }; } },
  });
  assert.ok(root, 'the panel module rendered its root');
  // StrictMode > App
  const App = root.props.children.type;
  rt.render(App);
  await settle();
  const screen = () => flatten(rt.render(App));
  const before = texts(screen());
  assert.deepEqual(calls.map(([n]) => n), ['getPanel', 'getTicketDrafts'], 'the first load');
  const dataState = rt.state.find((s) => s && typeof s === 'object' && 'verdicts' in s);
  const dataCopy = structuredClone(dataState);
  assert.ok(before.includes(REAL_WHY) || before.some((s) => s.includes(REAL_WHY)), 'the real verdict is shown');
  assert.ok(before.includes(SAMPLE_HEADING));

  for (const s of SAMPLE_CASES) {
    const show = screen().find(([n, label]) => n === 'Button' && label === sampleButton(s));
    assert.ok(show, `the button of ${s.id}`);
    show[2].onClick();
    await settle();
    const open = texts(screen());
    assert.ok(open.some((x) => x.includes(`Sample result of case ${s.id}`)), `the sample ${s.id} is open`);
    assert.ok(open.some((x) => x.includes(REAL_WHY)), `the real verdict is still shown beside the sample ${s.id}`);
    const close = screen().find(([n, label]) => n === 'Button' && label === SAMPLE_CLOSE);
    close[2].onClick();
    await settle();
    assert.deepEqual(texts(screen()), before, `after closing ${s.id} the panel is as before`);
  }

  assert.deepEqual(calls.map(([n]) => n), ['getPanel', 'getTicketDrafts'], 'no resolver call: no storage write and no audit event');
  assert.equal(fetches.length, 0, 'no network call');
  assert.equal(rt.state.find((s) => s && typeof s === 'object' && 'verdicts' in s), dataState, 'the panel data is the same object');
  assert.deepEqual(dataState, dataCopy, 'and has the same content');
  assert.equal(dataState.view.why, REAL_WHY, 'the real verdict is not replaced');
});

test('the sample modules import no Forge module, so they cannot call a resolver or the network', () => {
  for (const f of ['sample-section.js', 'sample-cases.js']) {
    const src = readFileSync(new URL(f, here), 'utf8');
    assert.doesNotMatch(src, /@forge\//, f);
    assert.doesNotMatch(src, /\bfetch\s*\(|\binvoke\s*\(|requestJira|kvs/, f);
  }
});

test('the JSX transform keeps text children as JSX does', () => {
  const code = jsxToJs("const a = <Text>PR #{n} · {at}</Text>;\nconst b = <Text>\n  one\n  two\n</Text>;");
  assert.match(code, /React\.createElement\(Text, null, "PR #", n, " (?:·|\\xB7) ", at\)/);
  assert.match(code, /React\.createElement\(Text, null, "one two"\)/);
});
