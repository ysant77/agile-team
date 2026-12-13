// The story film (docs/video/story-shots.json and docs/video/STORY-SCRIPT.md): the manifest agrees
// with the voice script and the claim register, every shot has a provenance tag, no overlay has a
// private item, the cut is under 4:50, and the read-aloud sheet is current. No ffmpeg, no footage.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkManifest, planCut, readAloud, registerRows, scriptVoices, sentencesOf } from '../scripts/final-cut.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const manifest = JSON.parse(read('docs/video/story-shots.json'));
const voices = scriptVoices(read('docs/video/STORY-SCRIPT.md'));
const rows = registerRows(read('docs/CLAIM-REGISTER.md'));
const script = read('docs/video/STORY-SCRIPT.md');

test('the story manifest has no problem against the claim register and its voice script', () => {
  assert.deepEqual(checkManifest(manifest, { rows, voices }), []);
  assert.deepEqual(Object.keys(voices), manifest.shots.map((s) => s.id));
});

test('the story film is planned at 3:50 to 4:40, at least 2:30 of it product screens, and stops at 4:50', () => {
  const planned = manifest.shots.reduce((a, s) => a + s.seconds, 0);
  const live = manifest.shots.filter((s) => s.kind === 'live').reduce((a, s) => a + s.seconds, 0);
  assert.ok(planned >= 230 && planned <= 280, `planned ${planned}`);
  assert.ok(live >= 150, `product screens ${live} s`);
  assert.ok(manifest.shots.filter((s) => s.kind === 'card').length <= 6, 'at most six cards');
  assert.equal(manifest.targetSeconds + manifest.marginSeconds, 290);
  const all = (names) => names[0];
  const ok = planCut(manifest, { find: all, duration: (p) => (p.startsWith('voice-') ? 1 : 10) });
  assert.deepEqual(ok.problems, []);
  const long = planCut(manifest, { find: all, duration: () => 25 });
  assert.match(long.problems[0], /over the limit 4:50 \(290 s\)/);
});

test('every shot has a provenance tag: a live shot says its version and date, a card says it is prepared', () => {
  for (const s of manifest.shots) {
    const tag = s.overlay.tag;
    if (s.kind === 'live') {
      assert.match(tag, /^Recorded on (production|development) \d+\.\d+\.\d+, \d{1,2} Dec$/, `shot ${s.id}`);
      assert.ok(s.overlay.kicker, `shot ${s.id} has a kicker`);
    } else {
      assert.equal(tag, 'Prepared card', `shot ${s.id}`);
      assert.equal(s.overlay.kicker, undefined, `card ${s.id}: the card title is the kicker`);
    }
  }
});

test('the evidence of each verdict is a callout of panel text over its live shot', () => {
  const callouts = (id) => manifest.shots.find((s) => s.id === id).overlay.callouts.map((c) => c.text).join(' ');
  assert.match(callouts('5'), /Checks: 9 verified, 1 contradicted, 1 unknown/);
  assert.match(callouts('6'), /Checks: 11 verified, 0 contradicted, 0 unknown/);
  assert.match(callouts('7'), /sign-off of the merged change is required, and none is recorded/);
  for (const s of manifest.shots) assert.ok(s.kind === 'live' || !s.overlay.callouts, `card ${s.id} has no callout`);
});

test('the how card shows its three steps in turn, from step images of the same card', () => {
  const how = manifest.shots.find((s) => s.file.endsWith('how-card-step1.png'));
  assert.deepEqual(how.reveal.map((r) => r.file), ['docs/video/cards/how-card-step2.png', 'docs/video/cards/how-card.png']);
});

test('the voice says that production runs 2.7.0 and that each recording names its version', () => {
  const all = Object.values(voices).join(' ');
  assert.match(all, /Production now runs 2\.7\.0\. Each recording says which version it shows\./);
  assert.match(read('docs/video/try-card.md'), /Production runs 2\.7\.0 since 13 Dec\./);
});

test('no autonomous capability is said: the repair team is research, and a person decides', () => {
  const all = Object.values(voices).join(' ');
  assert.match(all, /An autonomous repair team is research, not in this release\./);
  assert.match(all, /A person decides to merge or close\./);
  assert.doesNotMatch(all, /\b(fixes it(self)?|repairs? (the|a) (bug|code)|merges? (it|the pull request) (for|by) (you|itself))\b/i);
});

// The table "Each sentence and its source": sentence -> source cell.
function sourceTable(md) {
  const part = md.split('## Each sentence and its source')[1] ?? '';
  const out = new Map();
  for (const line of part.split('\n')) {
    const m = /^\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*$/.exec(line);
    if (m && m[1] !== 'Sentence' && !/^-+$/.test(m[1])) out.set(m[1], m[2]);
  }
  return out;
}

test('each voice sentence has a source: a register row of its shot, a panel text, a question or the screen', () => {
  const table = sourceTable(script);
  const said = [];
  for (const s of manifest.shots) {
    for (const x of sentencesOf(voices[s.id], '.!?')) {
      said.push(x);
      const src = table.get(x);
      assert.ok(src, `shot ${s.id}: no source for "${x}"`);
      const nums = [...src.matchAll(/\brows? ([\d, and]+)/g)].flatMap((m) => [...m[1].matchAll(/\d+/g)].map((n) => Number(n[0])));
      for (const n of nums) {
        assert.ok(rows.has(n), `row ${n} is in the register`);
        assert.ok(s.rows.includes(n), `shot ${s.id} lists row ${n} for "${x}"`);
      }
      assert.ok(nums.length || /panel|question|screen|docs\//.test(src), `"${x}": ${src}`);
    }
  }
  assert.deepEqual([...table.keys()].filter((k) => !said.includes(k)), [], 'no sentence in the table that is not said');
});

test('the story read-aloud sheet is current', () => {
  assert.equal(read('docs/video/STORY-READ-ALOUD.md'),
    readAloud(manifest, voices, 'docs/video/STORY-SCRIPT.md and docs/video/story-shots.json'));
});
