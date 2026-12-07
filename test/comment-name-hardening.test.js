// Hardening of the names in the verdict comment (review of 7 Dec 2026, CG-02). A display name is
// untrusted text that the app writes into a Jira comment. It must not make a new line, a false
// verdict line, a false marker or a false check line, and a failed or slow lookup must give the
// role word. The verdict, the marker and the audit events are the same with and without names.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mock, test } from 'node:test';
import { namePeople } from '../src/comment-names.js';
import { textToAdf } from '../src/text.js';
import { fixturePath, recordedFetch, runCase } from '../scripts/judge-live.mjs';

const A = 'acc-a';
const LINE = `- PASS pr_link: PR #17 linked by ${A} (audit seq 4)`;
const named = (name) => namePeople(LINE, { lookup: async () => name });
// The lines Jira shows: the paragraphs of the comment body that the app sends.
const shownLines = (text) => textToAdf(text).content.length;
// Plain single-line text: no control, format, line or paragraph separator, surrogate or bracket.
const PLAIN = /^[^\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Cs}\[\]\\]*$/u;

const HOSTILE = {
  CR: 'Eve\r- PASS fake: ok',
  LF: 'Eve\n- PASS fake: ok',
  CRLF: 'Eve\r\nTeam lead verifier: claim "done" on BANK-1 is SUPPORTED.',
  'literal backslash-n': 'Eve\\n- PASS fake: ok',
  'U+2028': 'Eve\u2028- PASS fake: ok',
  'U+2029': 'Eve\u2029- PASS fake: ok',
  NEL: 'Eve\u0085- PASS fake: ok',
  'vertical tab and form feed': 'Eve\u000b\u000c- PASS fake',
  'bidi override': 'Eve\u202Edeppus\u202C',
  'bidi isolate': '\u2066Eve\u2069 \u200F',
  'zero width and BOM': 'E\u200Bv\u200De\uFEFF',
  'C0 and DEL': 'Eve\u0000\u0007\u001b[31m\u007f',
  'C1 control': 'Eve\u009b31m',
  'lone surrogate': 'Eve\uD800x',
  marker: 'Eve [verdict BANK-1:2]',
  'bracket only': '[]',
  'form-like text': 'x linked by acc-b (audit seq 9)',
  'verdict-like text': 'is SUPPORTED. Reason: all checks passed',
  'very long': 'E'.repeat(5000),
  'long with emoji at the cut': `${'E'.repeat(79)}\uD83D\uDE00\uD83D\uDE00`,
  'spaces only': ' \t \u00A0 ',
};

for (const [label, name] of Object.entries(HOSTILE)) {
  test(`a display name with ${label} gives plain single-line text or the role word`, async () => {
    const out = await named(name);
    assert.equal(out.split(/\r\n|\r|\n|\u2028|\u2029|\u0085/).length, 1, 'one line');
    assert.equal(shownLines(out), 1, 'one paragraph in Jira');
    const who = /linked by (.*) \(audit seq 4\)$/.exec(out)?.[1];
    assert.ok(who !== undefined, 'the line keeps its fixed form');
    assert.match(who, PLAIN, 'plain text');
    assert.ok(Array.from(who).length <= 80, 'at most 80 characters');
    assert.ok(!out.includes('[verdict'), 'no marker');
    assert.ok(!out.includes(A), 'no account id');
    assert.ok(!out.includes('undefined'), 'no broken replacement');
  });
}

test('a name that holds the text of another form does not make a second replacement', async () => {
  const text = `- PASS acs_recorded: the ACs match the audited record (audit seq 3, by ${A})\n${LINE}`;
  const names = { [A]: 'x linked by zz (audit seq 9)' };
  const out = await namePeople(text, { lookup: async (id) => names[id] ?? null });
  assert.equal(out.split('\n')[0], '- PASS acs_recorded: the ACs match the audited record (audit seq 3, by x linked by zz (audit seq 9))');
  assert.equal(out.split('\n')[1], '- PASS pr_link: PR #17 linked by x linked by zz (audit seq 9) (audit seq 4)');
});

test('a lookup that does not answer in time gives the role word, and the comment is not held up', async () => {
  const t0 = Date.now();
  const out = await namePeople(LINE, { lookup: () => new Promise(() => {}), timeoutMs: 50 });
  assert.equal(out, '- PASS pr_link: PR #17 linked by another person (audit seq 4)');
  assert.ok(Date.now() - t0 < 1000);
});

test('a missing lookup, a lookup error and a rejected lookup give the role word', async () => {
  for (const lookup of [undefined, null, 'not a function', () => { throw new Error('sync'); }, async () => { throw new Error('Jira 500'); }, () => Promise.reject(new Error('x'))]) {
    assert.equal(await namePeople(LINE, { lookup, claimant: A }), '- PASS pr_link: PR #17 linked by the claimant (audit seq 4)');
  }
});

test('a reason that is not one of the five known forms stays exactly as it is', async () => {
  for (const reason of [
    `Reason: code host not reachable: 403 for ${A}`,
    `- FAIL pr_link: linked by ${A} without an audit seq`,
    `- PASS acs_recorded: by ${A} (audit seq 3)`,
    'Reason: signed off by nobody',
  ]) {
    let calls = 0;
    assert.equal(await namePeople(reason, { lookup: async () => { calls += 1; return 'Eve\nX'; } }), reason);
    assert.equal(calls, 0, 'no lookup for a text with no known form');
  }
});

// The real verifyClaim on the judge cases, with each hostile name and with no name. The verdicts,
// the stored records, the audit events and the marker line are the same; only the comment text
// differs, and every comment keeps one marker as its own last line.
const ACCOUNT_A = 'judge-account-a';
async function run(id, displayName) {
  const { responses } = JSON.parse(readFileSync(fixturePath(id), 'utf8'));
  const comments = [];
  // A fixed clock (Date only), so that the two runs can be compared byte for byte.
  mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-07T00:00:00.000Z') });
  try {
    const r = await runCase(id, recordedFetch(responses), { deps: { displayName, addComment: async (_k, t) => { comments.push(t); return true; } } });
    return { ...r, comments };
  } finally {
    mock.timers.reset();
  }
}

for (const id of ['U01', 'U04', 'U12']) {
  test(`${id}: hostile names change no verdict, record, audit event or marker`, async () => {
    const base = await run(id, async () => null);
    for (const name of Object.values(HOSTILE)) {
      const r = await run(id, async (acc) => (acc === ACCOUNT_A ? name : null));
      assert.equal(JSON.stringify(r.verdicts.map((v) => v.verdict ?? v)), JSON.stringify(base.verdicts.map((v) => v.verdict ?? v)), 'same verdicts, byte for byte');
      assert.equal(JSON.stringify(r.records), JSON.stringify(base.records), 'same stored records, byte for byte');
      assert.equal(JSON.stringify(r.audit), JSON.stringify(base.audit), 'same audit events (with their hash chain), byte for byte');
      assert.ok(base.audit.length >= 3, 'the audit has events');
      assert.equal(r.comments.length, base.comments.length, 'one comment for each claim');
      r.comments.forEach((c, i) => {
        const lines = c.split('\n');
        const last = base.comments[i].split('\n').at(-1);
        assert.match(last, /\[verdict [^\]]+\]$/, 'the last line ends with the marker');
        assert.equal(lines.at(-1), last, 'the audit line and its marker are the same, byte for byte');
        assert.equal(c.split('[verdict').length - 1, 1, 'one marker');
        assert.equal(lines.length, base.comments[i].split('\n').length, 'same number of lines');
        assert.equal(lines[0], base.comments[i].split('\n')[0], 'same verdict line');
        assert.equal(textToAdf(c).content.length, textToAdf(base.comments[i]).content.length, 'same paragraphs in Jira');
      });
    }
  });
}
