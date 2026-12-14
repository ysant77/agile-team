// The display helpers of the panel and the monitor (src/frontend/display.js, src/frontend/kit.js)
// and the rule of the 13 Dec layout: the layout adds marks, cards and tabs, and never changes a
// verdict, a reason or a check line. Every text of the view model is shown as it is, once per place
// it was shown before, and nothing is shown that the view model does not hold.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SAMPLE_CASES } from '../src/frontend/sample-cases.js';
import { VerdictSection } from '../src/frontend/verdict-section.js';
import { FactRow, MarkedLine, ToolGroup, ToolRow, styles } from '../src/frontend/kit.js';
import {
  evidenceFacts, historyRows, levelSteps, markOf, monitorOverview, namedTests, resultLabel, verdictStyle,
} from '../src/frontend/display.js';
import { verdictView } from '../src/verdict-view.js';
import { CHECK_NAME } from '../src/frontend/verdict-section.js';
import { tagRowText } from './helpers/tag-row.js';

const NAMES = ['Badge', 'Box', 'Button', 'Code', 'Heading', 'Icon', 'Inline', 'Lozenge', 'SectionMessage', 'Stack', 'Tab', 'TabList', 'TabPanel', 'Tabs', 'Text', 'Tooltip'];
const full = Object.fromEntries(NAMES.map((n) => [n, Object.defineProperty(() => null, 'name', { value: n })]));
const minimal = Object.fromEntries(['Heading', 'Inline', 'Lozenge', 'SectionMessage', 'Stack', 'Text'].map((n) => [n, full[n]]));

// [component, own text, props] for every element; function components that are not stand-ins are called.
// A check line shown as a tag row (test/helpers/tag-row.js) also gives one 'TagRow' entry: its two
// parts joined in order, just before the row's own entries.
function render(el, names, out = []) {
  if (el === null || el === undefined || el === false) return out;
  if (Array.isArray(el)) { el.forEach((x) => render(x, names, out)); return out; }
  if (typeof el === 'string' || typeof el === 'number') { out.push(['#text', String(el)]); return out; }
  if (typeof el.type === 'function' && !names.includes(el.type.name)) return render(el.type(el.props), names, out);
  const kids = [];
  render(el.props?.children, names, kids);
  const row = tagRowText(el);
  if (row !== null) out.push(['TagRow', row, el.props]);
  out.push([el.type.name, kids.filter(([n]) => n === '#text').map(([, t]) => t).join(''), el.props]);
  for (const k of kids) if (k[0] !== '#text') out.push(k);
  return out;
}
const shown = (view, ui, names) => render({ type: VerdictSection, props: { view, ui } }, names).map(([, t]) => t).filter(Boolean);

const record = {
  result: 'contradicted', type: 'done', at: '2026-12-04T13:50:12.000Z', checker: 'verifier/2',
  headSha: '232a47e0000000000000000000000000000000aa', mergeSha: '18f8647000000000000000000000000000000bb', evidenceHash: '89b0ea97bc88aaaa',
  reason: 'test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the problem',
  checks: [
    { name: 'ac_mapped', status: 'pass', reason: '1 AC', parts: [{ acId: 'AC1', name: 'test_passes(test_transfer_accepts_a_typed_account_number)', status: 'pass', reason: 'passed' }] },
    { name: 'on_main', status: 'pass', reason: 'PR #18 merged as 18f8647' },
    { name: 'reproduced', status: 'fail', reason: 'test_transfer_accepts_a_typed_account_number passes on base' },
    { name: 'coverage', status: 'unknown', reason: 'no coverage report' },
  ],
};

// Every text the view model holds that the panel showed before the 13 Dec layout.
function viewTexts(v) {
  return [
    v.label, v.headline, `Why: ${v.why}`, 'Human decision', v.human, v.meaning,
    `Checks: ${v.kinds.verified} verified, ${v.kinds.contradicted} contradicted, ${v.kinds.unknown} unknown.`,
    `Evidence scope: ${v.scope}`, ...v.proved, ...v.failed, ...v.notChecked, ...v.neverChecked,
    ...v.levels.map((l) => `${l.level}: ${l.status}. ${l.detail}`),
    `Verdict set by code (checker ${v.meta.checker ?? 'unknown'}). Agents explain it; only a person decides.`,
  ];
}

for (const [name, view] of [['a contradicted record', verdictView(record)], ...SAMPLE_CASES.map((s) => [`sample ${s.id}`, s.view])]) {
  for (const [uiName, ui] of [['all components', full], ['the minimal components', minimal]]) {
    test(`${name}, ${uiName}: every verdict, reason and check text is shown exactly as the view model holds it`, () => {
      const names = Object.keys(ui);
      const t = shown(view, ui, names);
      for (const line of viewTexts(view)) assert.ok(t.includes(line), line);
    });
  }
  test(`${name}: the layout does not change the view model`, () => {
    const before = structuredClone(view);
    shown(view, full, NAMES);
    assert.deepEqual(view, before);
  });
}

test('the verdict keeps its one colour: the card follows the lozenge of the view model', () => {
  for (const s of SAMPLE_CASES) assert.equal(verdictStyle(s.view.state).lozenge, s.view.tone, s.id);
  assert.equal(verdictStyle('anything').lozenge, 'default');
  const rows = render({ type: VerdictSection, props: { view: verdictView(record), ui: full } }, NAMES);
  const lozenge = rows.find(([n]) => n === 'Lozenge');
  assert.deepEqual([lozenge[1], lozenge[2].appearance], ['Contradicted', 'removed']);
});

test('each check line has the state mark of its list', () => {
  const view = verdictView(record);
  const rows = render({ type: VerdictSection, props: { view, ui: full } }, NAMES);
  // The icon of a line comes just before the line's text (MarkedLine: icon box, then text box).
  const markBefore = (line) => {
    const i = rows.findIndex(([n, t]) => (n === 'Text' || n === 'TagRow') && t === line);
    return rows.slice(0, i).reverse().find(([n]) => n === 'Icon')[2].glyph;
  };
  for (const l of view.proved) assert.equal(markBefore(l), 'check-circle', l);
  for (const l of view.failed) assert.equal(markBefore(l), 'cross-circle', l);
  for (const l of view.notChecked) assert.equal(markBefore(l), 'minus', l);
  assert.deepEqual(['proved', 'failed', 'not proved', 'not checked', 'other'].map((s) => markOf(s).glyph),
    ['check-circle', 'cross-circle', 'question-circle', 'minus', 'minus']);
});

test('the evidence card holds only facts that are in the data', () => {
  const view = verdictView(record);
  assert.deepEqual(evidenceFacts(view).map((f) => [f.label, f.value]), [
    ['Pull request', '#18'], ['Head commit', '232a47e'], ['Merge commit', '18f8647'], ['Evidence record', '89b0ea97bc88'],
    ['Checker', 'verifier/2'], ['Evidence read', '2026-12-04 13:50 UTC'],
  ]);
  assert.deepEqual(namedTests(view), ['test_transfer_accepts_a_typed_account_number']);
  // Several names in one check; a name cut short by the stored text keeps its mark.
  assert.deepEqual(namedTests({ proved: ['AC1 test_passes(test_a, test_b, test_c...: passed'], failed: [], notChecked: ['x test_passes(test_b)'] }), ['test_a', 'test_b', 'test_c...']);
  // A record with no commits, no evidence record and no checker gives no such fact.
  const bare = verdictView({ result: 'cannot_verify', reason: 'no PR', checks: [] });
  assert.deepEqual(evidenceFacts(bare), []);
  assert.deepEqual(namedTests(bare), []);
  assert.deepEqual(evidenceFacts(null), []);
  // Every fact value is a part of the view model's own text.
  const text = JSON.stringify(view);
  for (const f of evidenceFacts(view)) assert.ok(text.includes(f.value.replace(/^#/, '').replace(' UTC', '')), f.value);
});

test('the evidence trail is the evidence levels, in order, with the line the panel always showed', () => {
  const view = verdictView(record);
  const steps = levelSteps(view);
  assert.deepEqual(steps.map((s) => s.text), view.levels.map((l) => `${l.level}: ${l.status}. ${l.detail}`));
  assert.deepEqual(steps.map((s) => s.mark.label), view.levels.map((l) => l.status));
  assert.deepEqual(levelSteps(null), []);
});

test('the history is newest first, at most 10, with the stored reason as it is', () => {
  const list = Array.from({ length: 12 }, (_, i) => ({ claimId: `K-1:${i}`, at: `2026-12-0${(i % 9) + 1}T10:00:00.000Z`, result: i % 2 ? 'supported' : 'cannot_verify', type: 'done', reason: `reason ${i}` }));
  const rows = historyRows(list);
  assert.equal(rows.length, 10);
  assert.equal(rows[0].reason, 'reason 11');
  assert.deepEqual([rows[0].label, rows[0].lozenge], ['Supported', 'success']);
  assert.deepEqual([rows[1].label, rows[1].lozenge], ['Cannot verify', 'moved']);
  assert.equal(rows[0].meta, 'done · 2026-12-03 10:00');
  assert.equal(historyRows(list, { skipLatest: true })[0].reason, 'reason 10');
  assert.deepEqual(historyRows(null), []);
  assert.equal(resultLabel('cannot_verify'), 'Cannot verify');
});

test('the monitor overview counts each claim, and each work item once by its newest claim', () => {
  const tickets = [
    { issueKey: 'BANK-1', claims: [{ seq: 3, type: 'done', result: 'cannot_verify', at: 'a' }, { seq: 9, type: 'done', result: 'supported', at: 'b' }] },
    { issueKey: 'BANK-2', claims: [{ seq: 5, type: 'done', result: 'contradicted', at: 'c' }] },
    { issueKey: 'BANK-3', claims: [] },
  ];
  const o = monitorOverview(tickets);
  assert.deepEqual(o.claims.map((c) => c.seq), [9, 5, 3]);
  assert.deepEqual(o.latest, { supported: 1, contradicted: 1, cannot_verify: 0, other: 0 });
  assert.deepEqual(o.all, { supported: 1, contradicted: 1, cannot_verify: 1, other: 0 });
  assert.equal(o.workItems, 3);
  assert.equal(o.claimCount, 3);
  assert.deepEqual(monitorOverview(undefined), { claims: [], latest: { supported: 0, contradicted: 0, cannot_verify: 0, other: 0 }, all: { supported: 0, contradicted: 0, cannot_verify: 0, other: 0 }, workItems: 0, claimCount: 0 });
});

test('the display modules import no Forge module and call nothing', async () => {
  const { readFileSync } = await import('node:fs');
  for (const f of ['display.js', 'kit.js', 'verdict-section.js']) {
    const src = readFileSync(new URL(`../src/frontend/${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /@forge\//, f);
    assert.doesNotMatch(src, /\binvoke\s*\(|\bfetch\s*\(|requestJira|kvs/, f);
  }
});

// The 14 Dec layout rules: narrow width, the evidence rows, and the compact rows of the seldom-used tools.
test('a marked line takes the free width only, so a long name cannot widen the tab around it', () => {
  const s = styles();
  assert.deepEqual(s.line, { flexGrow: '1', minWidth: '0', width: '0', overflowX: 'auto' });
  const rows = render({ type: MarkedLine, props: { ui: full, mark: markOf('proved'), children: { type: full.Text, props: { children: 'AC1 test_passes(test_a_very_long_name): passed' } } } }, NAMES);
  const box = rows.filter(([n]) => n === 'Box').at(-1);
  assert.deepEqual(box[2].xcss, s.line);
  assert.ok(rows.some(([n, x]) => n === 'Text' && x === 'AC1 test_passes(test_a_very_long_name): passed'), 'the line keeps its own text');
});

test('each tab body grows to the tab panel width and may be narrower than its longest word', () => {
  const rows = render({ type: VerdictSection, props: { view: verdictView(record), ui: full } }, NAMES);
  const bodies = rows.filter(([n, , p]) => n === 'Box' && JSON.stringify(p.xcss) === JSON.stringify(styles().tabBody));
  assert.equal(bodies.length, 3, 'Checks, Evidence levels, Limits');
  assert.deepEqual(styles().tabBody, { paddingBlock: 'space.050', flexGrow: '1', minWidth: '0' });
});

test('an evidence row: the key in a fixed-width column, the value as code', () => {
  const rows = render({ type: FactRow, props: { ui: full, label: 'Head commit', value: '232a47e' } }, NAMES);
  assert.ok(rows.some(([n, , p]) => n === 'Box' && JSON.stringify(p.xcss) === JSON.stringify(styles().factLabel)));
  assert.ok(rows.some(([n, x]) => n === 'Text' && x === 'Head commit'));
  assert.ok(rows.some(([n, x]) => n === 'Code' && x === '232a47e'));
});

test('a tool row shows its title and summary closed, and its body (no summary) open', () => {
  const body = { type: full.Text, props: { children: 'the body' } };
  const closed = render({ type: ToolRow, props: { ui: full, glyph: 'edit', title: 'Approval', summary: 'Not approved.', open: false, onToggle() {}, children: body } }, NAMES);
  const texts = (rows) => rows.filter(([n]) => n === 'Text' || n === 'Button').map(([, x]) => x);
  assert.deepEqual(texts(closed), ['Approval', 'Not approved.', 'Show']);
  const open = render({ type: ToolRow, props: { ui: full, glyph: 'edit', title: 'Approval', summary: 'Not approved.', open: true, onToggle() {}, children: body } }, NAMES);
  assert.deepEqual(texts(open), ['Approval', 'Hide', 'the body']);
});

test('the tool group puts each row under a thin rule, in the order given', () => {
  const row = (title) => ({ type: ToolRow, key: title, props: { ui: full, glyph: 'edit', title, open: false, onToggle() {} } });
  const rows = render({ type: ToolGroup, props: { ui: full, title: 'More on this work item', children: [row('A'), null, row('B')] } }, NAMES);
  assert.equal(rows.filter(([n, , p]) => n === 'Box' && JSON.stringify(p.xcss) === JSON.stringify(styles().divider)).length, 2);
  assert.deepEqual(rows.filter(([n]) => n === 'Text').map(([, x]) => x), ['A', 'B']);
});

test('a check line that starts with a check name: the tag holds exactly that name, the text the rest of the line', () => {
  const view = verdictView(record);
  const all = [...view.proved, ...view.failed, ...view.notChecked, ...view.neverChecked];
  for (const ui of [full, minimal]) {
    const names = Object.keys(ui);
    const rows = render({ type: VerdictSection, props: { view, ui } }, names);
    const tagRows = rows.filter(([n]) => n === 'TagRow');
    let tagged = 0;
    for (const line of all) {
      const m = CHECK_NAME.exec(line);
      if (!m) {
        assert.ok(rows.some(([n, t]) => n === 'Text' && t === line), line);
        continue;
      }
      tagged += 1;
      const row = tagRows.find(([, t]) => t === line);
      assert.ok(row, line);
      const [tag, box] = row[2].children;
      const rest = box.props.children;
      assert.deepEqual(box.props.xcss, styles((x) => x).line);
      assert.equal(tag.type.name, ui.Code ? 'Code' : 'Text');
      assert.equal(tag.props.children, m[1]);
      assert.equal(tag.props.children, line.slice(0, line.indexOf(':')));
      assert.equal(rest.props.children, line.slice(m[1].length));
      assert.equal(tag.props.children + rest.props.children, line);
    }
    assert.ok(tagged >= 3, 'the record has tagged lines');
    assert.equal(tagRows.length, tagged);
  }
  assert.deepEqual(CHECK_NAME.exec('merged_clean: merge 18f8647 clean').slice(1), ['merged_clean', ': merge 18f8647 clean']);
  for (const line of ['Merged: no', 'test_x passes on base', 'merged_clean:no space', ': merge']) assert.equal(CHECK_NAME.exec(line), null, line);
});
