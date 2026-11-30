// The "load a sample case" button (owner decision, 30 Nov 2026): the panel shows recorded results
// of a real run on the demo cases. Display only. These tests hold the owner's hard requirements:
// the screen says, near the result, that it is a recorded result and not a verdict on this work
// item; showing it writes nothing; the work item's own verdict is never hidden or replaced; one
// click returns to the real state; and the sample cannot go stale against the recordings.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SAMPLE_CASES } from '../src/frontend/sample-cases.js';
import { SAMPLE_CLOSE, SAMPLE_HEADING, SAMPLE_INTRO, SampleSection, sampleBanner, sampleButton, sampleEnd } from '../src/frontend/sample-section.js';
import { panelSections } from '../src/frontend/setup-section.js';
import { buildSamples, moduleText } from '../scripts/sample-cases.mjs';

const names = ['Box', 'Button', 'DynamicTable', 'Heading', 'Inline', 'Lozenge', 'SectionMessage', 'Stack', 'Text', 'TextArea', 'Textfield', 'User'];
const ui = Object.fromEntries(names.map((n) => [n, Object.defineProperty(() => null, 'name', { value: n })]));
function render(el, out = []) {
  if (el === null || el === undefined || el === false) return out;
  if (Array.isArray(el)) { el.forEach((x) => render(x, out)); return out; }
  if (typeof el === 'string' || typeof el === 'number') { out.push(['#text', String(el)]); return out; }
  if (typeof el.type === 'function' && !names.includes(el.type.name)) return render(el.type(el.props), out);
  const name = typeof el.type === 'function' ? el.type.name : String(el.type);
  const kids = [];
  render(el.props?.children, kids);
  const text = kids.filter(([n]) => n === '#text').map(([, t]) => t).join('');
  out.push([name, text, el.props]);
  for (const k of kids) if (k[0] !== '#text') out.push(k);
  return out;
}
const section = (props) => render({ type: SampleSection, props: { onShow() {}, onClose() {}, ui, ...props } });
const texts = (rows) => rows.map(([, t]) => t).filter(Boolean);
const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('the committed samples equal a fresh build from the recordings (they cannot go stale)', async () => {
  assert.equal(src('src/frontend/sample-cases.js'), moduleText(await buildSamples()));
});

test('the samples are the three answers: Supported (U01), Contradicted (U04), Cannot verify (U12)', () => {
  assert.deepEqual(SAMPLE_CASES.map((s) => [s.id, s.view.state]), [['U01', 'supported'], ['U04', 'contradicted'], ['U12', 'cannot_verify']]);
  assert.deepEqual(SAMPLE_CASES.map((s) => s.pr), [17, 18, 20]);
  for (const s of SAMPLE_CASES) {
    assert.equal(s.repo, 'yms-bank-demo-cases');
    assert.match(s.recordedOn, /^2026-11-24$/);
    assert.doesNotMatch(JSON.stringify(s), /judge-account-/);
  }
});

test('closed: a heading, a plain intro and one button for each sample; no result, no banner', () => {
  const rows = section({ sampleId: null });
  const t = texts(rows);
  assert.ok(t.includes(SAMPLE_HEADING));
  assert.ok(t.includes(SAMPLE_INTRO));
  assert.match(SAMPLE_INTRO, /not a verdict on this work item/);
  assert.deepEqual(rows.filter(([n]) => n === 'Button').map(([, x]) => x), SAMPLE_CASES.map(sampleButton));
  assert.ok(!t.some((x) => x.startsWith('Sample:')));
  assert.ok(!rows.some(([n]) => n === 'Lozenge'));
});

test('a click on a sample button only calls onShow with its id', () => {
  const shown = [];
  const buttons = section({ sampleId: null, onShow: (id) => shown.push(id) }).filter(([n]) => n === 'Button');
  buttons.forEach(([, , p]) => p.onClick());
  assert.deepEqual(shown, ['U01', 'U04', 'U12']);
});

for (const s of SAMPLE_CASES) {
  test(`open ${s.id}: the banner says, above and below the result, that it is recorded and not this work item's verdict`, () => {
    const rows = section({ sampleId: s.id });
    const t = texts(rows);
    const banner = sampleBanner(s);
    assert.match(banner, /a recorded result of a real run on the demo cases/);
    assert.match(banner, /It is not a verdict on this work item\./);
    assert.match(banner, /wrote nothing to this work item: no comment, no verdict and no audit event/);
    const top = t.indexOf(banner);
    const lozenge = rows.findIndex(([n]) => n === 'Lozenge');
    const end = t.indexOf(sampleEnd(s));
    assert.ok(top >= 0 && end >= 0);
    // The banner comes before the result and the end line after it; both are warnings.
    assert.ok(rows.findIndex(([, x]) => x === banner) < lozenge);
    assert.ok(rows.findIndex(([, x]) => x === sampleEnd(s)) > lozenge);
    const warnings = rows.filter(([n, , p]) => n === 'SectionMessage' && p.appearance === 'warning');
    assert.equal(warnings.length, 2);
    // The result is never titled as this work item's verdict.
    const headings = rows.filter(([n]) => n === 'Heading').map(([, x]) => x);
    assert.ok(!headings.includes('Verdict'));
    assert.ok(headings.includes(`Sample result of case ${s.id} (recorded, not this work item)`));
    assert.ok(t.includes(`Why: ${s.view.why}`));
  });
}

test('one click closes the sample: each close button calls onClose, and the closed state has no result', () => {
  let closed = 0;
  const rows = section({ sampleId: 'U04', onClose: () => { closed += 1; } });
  const close = rows.filter(([n, x]) => n === 'Button' && x === SAMPLE_CLOSE);
  assert.equal(close.length, 2);
  close[0][2].onClick();
  assert.equal(closed, 1);
  assert.ok(!section({ sampleId: null }).some(([n]) => n === 'Lozenge'));
});

test('an unknown sample id shows the closed state', () => {
  assert.ok(texts(section({ sampleId: 'X99' })).includes(SAMPLE_INTRO));
});

test('the work item\'s own verdict is never hidden or replaced by the sample', () => {
  for (const has of [false, true]) {
    const order = panelSections(has);
    assert.ok(order.includes('sample'));
    assert.deepEqual(order.filter((k) => k !== 'sample'), panelSections(has).filter((k) => k !== 'sample'));
  }
  const withVerdict = panelSections(true);
  assert.ok(withVerdict.indexOf('verdict') < withVerdict.indexOf('sample'));
  assert.ok(withVerdict.indexOf('verdicts') > withVerdict.indexOf('sample'));
  // The panel picks its sections from the work item's own view only; the open sample is not an input.
  const panel = src('src/frontend/panel.jsx');
  assert.match(panel, /panelSections\(Boolean\(view\)\)/);
  assert.match(panel, /verdict: <VerdictSection key="verdict" view=\{view\}/);
});

test('showing a sample writes nothing: no Forge call in the sample code, and the panel only sets state', () => {
  for (const f of ['src/frontend/sample-section.js', 'src/frontend/sample-cases.js']) {
    const s = src(f);
    assert.doesNotMatch(s, /@forge\//, f);
    assert.doesNotMatch(s, /\binvoke\s*\(/, f);
    assert.doesNotMatch(s, /\b(fetch|requestJira|setProperty|appendAudit)\b/, f);
  }
  const line = src('src/frontend/panel.jsx').split('\n').filter((l) => /SampleSection key="sample"|onShow=|onClose=/.test(l)).join('\n');
  assert.match(line, /onShow=\{setSampleId\} onClose=\{\(\) => setSampleId\(null\)\}/);
  assert.doesNotMatch(line, /invoke/);
});

test('no resolver and no manifest entry for the sample', () => {
  assert.doesNotMatch(src('src/resolvers.js'), /sample/i);
  assert.doesNotMatch(src('manifest.yml'), /sample/i);
});
