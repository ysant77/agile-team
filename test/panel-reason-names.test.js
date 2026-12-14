// Names in place of account ids in the verdict reasons (display only, 30 Nov 2026). The stored
// verdict line keeps the account id; the panel shows the UI Kit User component in its place, for
// the three fixed reason forms only.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { personDisplay, splitPersonLine } from '../src/frontend/person-line.js';
import { VerdictSection } from '../src/frontend/verdict-section.js';
import { SampleSection } from '../src/frontend/sample-section.js';
import { verdictView } from '../src/verdict-view.js';
import { tagRowText } from './helpers/tag-row.js';
import { fixturePath, recordedFetch, runCase } from '../scripts/judge-live.mjs';

const names = ['Box', 'Button', 'DynamicTable', 'Heading', 'Inline', 'Lozenge', 'SectionMessage', 'Stack', 'Text', 'TextArea', 'Textfield', 'User'];
const comp = Object.fromEntries(names.map((n) => [n, Object.defineProperty(() => null, 'name', { value: n })]));
const { User, ...noUser } = comp;
function render(el, out = []) {
  if (el === null || el === undefined || el === false) return out;
  if (Array.isArray(el)) { el.forEach((x) => render(x, out)); return out; }
  if (typeof el === 'string' || typeof el === 'number') { out.push(['#text', String(el)]); return out; }
  if (typeof el.type === 'function' && !names.includes(el.type.name)) return render(el.type(el.props), out);
  const name = typeof el.type === 'function' ? el.type.name : String(el.type);
  const kids = [];
  render(el.props?.children, kids);
  // A check line shown as a tag row (test/helpers/tag-row.js) counts as one line: its parts joined.
  const row = tagRowText(el);
  if (row !== null) out.push(['TagRow', row, el.props]);
  out.push([name, kids.filter(([n]) => n === '#text').map(([, t]) => t).join(''), el.props]);
  for (const k of kids) if (k[0] !== '#text') out.push(k);
  return out;
}

const ID = '5b10ac8d82e05b22cc7d4ef5';
const ID2 = '712020:2c1d5e2e-8a3b-4b1f-9a0c-1f2e3d4c5b6a';

// The U12 replay: claim 1 Cannot verify, sign-off by account A, claim 2 Supported. Its second
// record has all three forms, written by the real checks.
async function u12Record() {
  const { responses } = JSON.parse(readFileSync(fixturePath('U12'), 'utf8'));
  const { records } = await runCase('U12', recordedFetch(responses));
  return records[1];
}

test('the three fixed forms split into text, account id, text; the parts give the line again', () => {
  const lines = [
    `acs_recorded: the ACs match the audited record (audit seq 3, by ${ID})`,
    `pr_link: PR #17 linked by ${ID2} (audit seq 4)`,
    `human_signoff: money_semantics: signed off by ${ID} at 2026-11-30T12:00:00.000Z (audit seq 9)`,
  ];
  for (const line of lines) {
    const p = splitPersonLine(line);
    assert.ok(p, line);
    assert.equal(p.before + p.accountId + p.after, line);
    assert.ok([ID, ID2].includes(p.accountId));
  }
});

test('any other line stays text', () => {
  for (const line of [
    'acs_recorded: the claimant recorded the ACs; another person records them',
    'pr_link: the link to PR #18 was made by the claimant, so it does not count; another person links the PR',
    'acs_recorded: the ACs match the audited record (audit seq 0, by account A)',
    'pr_link: PR #17 linked by account A (audit seq 1)',
    'reproduced: 1 test(s) fail on base by an assertion and pass on head; full suite passed',
    `the ACs match the audited record (audit seq 3, by ${ID})`,
    null, 42,
  ]) assert.equal(splitPersonLine(line), null, String(line));
});

test('the real checks write lines of the three forms (the U12 replay), and the stored lines keep the id', async () => {
  const record = await u12Record();
  const view = verdictView(record);
  const split = [...view.proved, ...view.failed, ...view.notChecked].map(splitPersonLine).filter(Boolean);
  assert.deepEqual(split.map((p) => p.before.split(':')[0]).sort(), ['acs_recorded', 'human_signoff', 'pr_link']);
  for (const p of split) assert.equal(p.accountId, 'judge-account-a');
  const stored = JSON.stringify(record);
  assert.match(stored, /by judge-account-a/);
});

test('the panel shows a User element for each person, and no account id as text', async () => {
  const view = verdictView(await u12Record());
  const rows = render({ type: VerdictSection, props: { view, ui: comp } });
  const users = rows.filter(([n]) => n === 'User').map(([, , p]) => p.accountId);
  assert.deepEqual(users, ['judge-account-a', 'judge-account-a', 'judge-account-a']);
  const texts = rows.filter(([n]) => n === 'Text' || n === 'TagRow').map(([, t]) => t);
  assert.ok(!texts.some((t) => t.includes('judge-account-a')));
  assert.ok(texts.includes('pr_link: PR #20 (audit seq 1)'));
  assert.ok(texts.includes('acs_recorded: the ACs match the audited record (audit seq 0)'));
  assert.ok(texts.some((t) => /^human_signoff: money_semantics: signed off at \S+ \(audit seq \d+\)$/.test(t)));
  assert.deepEqual(texts.filter((t) => /^(Recorded|Linked|Signed off) by$/.test(t)).sort(), ['Linked by', 'Recorded by', 'Signed off by']);
});

test('layout for a narrow panel: the check line is one row in a Stack (its check name as a tag, then the rest), then a row of the role and the person', async () => {
  const view = verdictView(await u12Record());
  const el = VerdictSection({ view, ui: comp });
  const all = [];
  const walk = (x) => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) { x.forEach(walk); return; } all.push(x); walk(x.props?.children); };
  walk(el);
  const stacks = all.filter((x) => x.type === comp.Stack && Array.isArray(x.props.children) && x.props.children.length === 2
    && x.props.children[1]?.type === comp.Inline && x.props.children[1].props.children.some?.((c) => c?.type === comp.User));
  assert.equal(stacks.length, 3);
  for (const st of stacks) {
    const [line, row] = st.props.children;
    assert.equal(line.type, comp.Inline);
    const text = tagRowText(line);
    assert.equal(typeof text, 'string');
    assert.doesNotMatch(text, /judge-account-a/);
    assert.doesNotMatch(JSON.stringify(line.props.children.map((c) => c.props.children)), /judge-account-a/);
    const [role, user] = row.props.children;
    assert.equal(role.type, comp.Text);
    assert.match(role.props.children, /^(Recorded|Linked|Signed off) by$/);
    assert.equal(user.type, comp.User);
    assert.equal(row.props.children.length, 2);
  }
});

test('personDisplay drops only the person: the line, the role and the id give back the stored line', () => {
  const cases = [
    [`acs_recorded: the ACs match the audited record (audit seq 3, by ${ID})`, 'acs_recorded: the ACs match the audited record (audit seq 3)', 'Recorded by'],
    [`pr_link: PR #17 linked by ${ID2} (audit seq 4)`, 'pr_link: PR #17 (audit seq 4)', 'Linked by'],
    [`human_signoff: money_semantics: signed off by ${ID} at 2026-11-30T12:00:00.000Z (audit seq 9)`, 'human_signoff: money_semantics: signed off at 2026-11-30T12:00:00.000Z (audit seq 9)', 'Signed off by'],
  ];
  for (const [line, text, role] of cases) {
    const d = personDisplay(line);
    assert.deepEqual([d.text, d.role], [text, role]);
    assert.equal(d.accountId, splitPersonLine(line).accountId);
  }
  assert.equal(personDisplay('pr_link: PR #17 linked by account A (audit seq 1)'), null);
});

test('with no User component the reasons stay text, as before', async () => {
  const view = verdictView(await u12Record());
  const rows = render({ type: VerdictSection, props: { view, ui: noUser } });
  assert.ok(!rows.some(([n]) => n === 'User'));
  const texts = rows.filter(([n]) => n === 'Text' || n === 'TagRow').map(([, t]) => t);
  for (const line of [...view.proved, ...view.notChecked]) assert.ok(texts.includes(line), line);
});

test('the sample keeps "account A" as text (the panel gives the sample no User component)', () => {
  const rows = render({ type: SampleSection, props: { sampleId: 'U01', onShow() {}, onClose() {}, ui: noUser } });
  assert.ok(!rows.some(([n]) => n === 'User'));
  assert.ok(rows.some(([n, t]) => (n === 'Text' || n === 'TagRow') && t === 'pr_link: PR #17 linked by account A (audit seq 1)'));
  const panel = readFileSync(new URL('../src/frontend/panel.jsx', import.meta.url), 'utf8');
  // The sample gets a list of components with no User and no spread object that could carry one.
  const sampleUi = /<SampleSection [^]*?ui=\{\{ ([^}]*) \}\}/.exec(panel);
  assert.ok(sampleUi, 'the sample is given its components in the panel');
  assert.doesNotMatch(sampleUi[1], /\bUser\b|\.\.\./);
  assert.match(panel, /<VerdictSection key="verdict" view=\{view\} ui=\{\{ [^}]*User \}\}/);
});
