// The panel for a first visitor (review of 30 Nov): setup steps numbered 1 to 3 and first when
// there is no verdict, no "claim: fixed" as the first hint, each action message beside its button,
// a name in place of an account id, a help line for the three record buttons, an example in the AC
// box, and Cannot verify advice that names the real headings. Presentation only.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ActionMessage, NO_CLAIMS_TEXT, PANEL_HELP, SetupSection, panelSections } from '../src/frontend/setup-section.js';
import { SignOffSection } from '../src/frontend/sign-off-section.js';
import { VerdictSection } from '../src/frontend/verdict-section.js';
import { verdictView } from '../src/verdict-view.js';

const names = ['Box', 'Button', 'DynamicTable', 'Heading', 'Inline', 'Lozenge', 'SectionMessage', 'Stack', 'Text', 'TextArea', 'Textfield', 'User'];
const ui = Object.fromEntries(names.map((n) => [n, Object.defineProperty(() => null, 'name', { value: n })]));
// [component, text, props] for every element, in order.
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
const texts = (el) => render(el).map(([, t]) => t).filter(Boolean);
const setup = (over = {}) => ({ type: SetupSection, props: {
  acs: [], acText: null, onAcText() {}, onSave() {}, prLink: null, prRef: '', prReason: '', onPrRef() {}, onPrReason() {}, onLink() {}, message: null, ui, ...over,
} });

test('no first-contact text suggests "claim: fixed"', () => {
  const t = [...texts({ type: VerdictSection, props: { view: null, ui } }), ...texts(setup()), NO_CLAIMS_TEXT].join('\n');
  assert.doesNotMatch(t, /claim: fixed/);
  assert.match(t, /claim: done/);
  assert.equal(NO_CLAIMS_TEXT, 'No claims yet. Comment "claim: done" to verify.');
});

test('the setup steps are numbered 1 to 3', () => {
  const headings = render(setup()).filter(([n]) => n === 'Heading').map(([, t]) => t);
  assert.deepEqual(headings, ['1. Edit the acceptance criteria', '2. Linked pull request', '3. Claim']);
  assert.ok(texts(setup()).some((t) => /a person who is not the claimant/.test(t) && /claim: done/.test(t)));
});

test('with no verdict the setup comes first; approval, old-test approval and discovery come last', () => {
  assert.deepEqual(panelSections(false), ['notChecked', 'setup', 'sample', 'signoff', 'verdicts', 'drafts', 'reviews', 'approval', 'oldTest', 'finding']);
  assert.deepEqual(panelSections(true), ['notChecked', 'verdict', 'setup', 'sample', 'signoff', 'verdicts', 'drafts', 'reviews', 'approval', 'oldTest', 'finding']);
});

test('one help line tells "Save and record" from "Record these ACs" and "Approve requirement"', () => {
  assert.match(PANEL_HELP, /"Save and record"/);
  assert.match(PANEL_HELP, /"Record these ACs"/);
  assert.match(PANEL_HELP, /"Approve requirement"/);
  assert.ok(texts(setup()).includes(PANEL_HELP));
});

test('the AC box has an example as its placeholder', () => {
  const box = render(setup()).find(([n]) => n === 'TextArea');
  assert.match(box[2].placeholder, /^Example: AC1 \| .+ \| test_passes\(test_\w+\)$/);
});

test('an action message is shown beside the button that made it, and nowhere else', () => {
  const message = { source: 'pr', appearance: 'success', text: 'PR #17 linked. Audit seq 1.' };
  const items = render(setup({ message }));
  const link = items.findIndex(([n, t]) => n === 'Button' && t === 'Link PR');
  const msg = items.findIndex(([, t]) => t === message.text);
  assert.ok(msg > link, 'the message comes after the Link PR button');
  assert.ok(items.slice(link + 1, msg).every(([n]) => n !== 'Heading'), 'no heading between the button and its message');
  assert.equal(render(setup({ message: { ...message, source: 'acs' } })).filter(([, t]) => t === message.text).length, 1);
  assert.equal(render({ type: ActionMessage, props: { message, source: 'signoff', ui } }).length, 0);
});

test('"linked by" and "Signed off by" show the person with the User component, not the account id as text', () => {
  const prLink = { prNumber: 17, by: '5b10ac8d82e05b22cc7d4ef5', auditSeq: 1, count: 1 };
  const items = render(setup({ prLink }));
  assert.ok(items.some(([n, , p]) => n === 'User' && p.accountId === prLink.by));
  assert.ok(!items.some(([, t]) => t.includes(prLink.by)), 'the account id is not shown as text');
  const panel = { needed: true, mergeSha: 'b601a06aaaa', signed: { by: '5b10ac8d82e05b22cc7d4ef5', sha7: 'b601a06', date: '2026-11-30', auditSeq: 4, current: true } };
  const s = render({ type: SignOffSection, props: { panel, reason: '', onReason() {}, onSignOff() {}, error: null, ui } });
  assert.ok(s.some(([n, , p]) => n === 'User' && p.accountId === panel.signed.by));
  assert.ok(s.some(([, t]) => t === 'Signed off by'));
  assert.ok(!s.some(([, t]) => t.includes(panel.signed.by)));
});

test('the Cannot verify advice names the real headings', () => {
  const v = verdictView({ result: 'cannot_verify', reason: 'money_semantics: a sign-off is required', checks: [] });
  assert.match(v.human, /"What was not checked"/);
  assert.match(v.human, /"Sign-off of the merged change"/);
});
