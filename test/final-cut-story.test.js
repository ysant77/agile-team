// The story layer of the final-cut build (scripts/final-cut.mjs): the overlay of each shot (kicker,
// headline, provenance tag), the dip to black at each cut and the slow push-in on cards. These tests
// need no ffmpeg, no browser and no footage.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PRIVATE_TEXT, calloutHtml, checkManifest, overlayHtml, overlayProblems, planCut, revealProblems, videoFilter } from '../scripts/final-cut.mjs';

const shot = (id, overlay, extra = {}) => ({ id, kind: 'card', file: `docs/video/cards/${id}.png`, seconds: 5, rows: [2], ...(overlay ? { overlay } : {}), ...extra });

test('an overlay has a kicker, a headline and a tag, each a short text', () => {
  assert.deepEqual(overlayProblems(shot('1', { kicker: 'Verdict', headline: 'The test passes on the old code too.', tag: 'Prepared card' })), []);
  assert.deepEqual(overlayProblems(shot('1')), []);
  assert.deepEqual(overlayProblems(shot('1', [])), ['shot 1: "overlay" must be an object']);
  assert.deepEqual(overlayProblems(shot('1', { kicker: 'x', colour: 'red' })), ['shot 1: unknown overlay "colour"']);
  assert.deepEqual(overlayProblems(shot('1', { headline: 'A headline alone' })), ['shot 1: a headline needs a kicker']);
  assert.deepEqual(overlayProblems(shot('1', { kicker: '' })), ['shot 1: overlay kicker must be a text']);
  assert.deepEqual(overlayProblems(shot('1', { kicker: 'x', headline: 'y'.repeat(71) })), ['shot 1: overlay headline is longer than 70 characters']);
});

test('an overlay with a site address, an email, an account id, an install link or a work item key is refused', () => {
  // Built from parts, so that the repository scan for private items does not match this test.
  const site = ['example', 'atlassian', 'net'].join('.');
  const console = ['developer', 'atlassian', 'com'].join('.');
  for (const bad of [`on ${site}`, 'ask a@b.co', `by ${'123456'}:${'0a1b2c3d-0000'}`, `id ${'0'.repeat(24)}`,
    `${console}/apps`, 'the installation link', `case ${'ABC'}-${'12'}`]) {
    assert.deepEqual(overlayProblems(shot('1', { kicker: 'x', tag: bad })), ['shot 1: overlay tag has text that must not be in a frame'], bad);
  }
  for (const good of ['Recorded on production 2.5.0, 4 Dec', 'A REAL CASE: U04', 'Install from the link.', 'Prepared card']) {
    assert.ok(!PRIVATE_TEXT.some((re) => re.test(good)), good);
  }
});

test('when one shot has an overlay, every shot needs a provenance tag', () => {
  const m = { shots: [shot('1', { kicker: 'x', tag: 'Prepared card' }), shot('2')] };
  assert.deepEqual(checkManifest(m), ['a shot has an overlay, so every shot needs a provenance tag; no tag: 2']);
  m.shots[1].overlay = { tag: 'Prepared card' };
  assert.deepEqual(checkManifest(m), []);
});

test('fadeSeconds is 0 to 1 and cardPushIn is 0 to 0.1', () => {
  const m = (extra) => ({ shots: [shot('1')], ...extra });
  assert.deepEqual(checkManifest(m({ fadeSeconds: 0.3, cardPushIn: 0.05 })), []);
  assert.deepEqual(checkManifest(m({ fadeSeconds: 2 })), ['fadeSeconds 2 is not a number from 0 to 1']);
  assert.deepEqual(checkManifest(m({ cardPushIn: 0.5 })), ['cardPushIn 0.5 is not a number from 0 to 0.1']);
  assert.deepEqual(checkManifest(m({ headSeconds: 1 })), ['headSeconds 1 is not a number from 2 to 30']);
});

test('the overlay image escapes its text and loads nothing from outside', () => {
  const html = overlayHtml({ kicker: 'A <b>', headline: 'x & y', tag: 'Prepared card' });
  assert.match(html, /A &lt;b&gt;/);
  assert.match(html, /x &amp; y/);
  assert.match(html, /<div class="tag">Prepared card<\/div>/);
  assert.doesNotMatch(html, /https?:|<img|<script|<link|url\(|@import/i);
  assert.doesNotMatch(overlayHtml({ tag: 'Prepared card' }), /class="head"/);
  assert.doesNotMatch(overlayHtml({ kicker: 'k', tag: 'Prepared card' }, 'head'), /class="tag"/);
  assert.doesNotMatch(overlayHtml({ kicker: 'k', tag: 'Prepared card' }, 'tag'), /class="head"/);
});

test('the video filter: no story layer gives the plain chain; overlays, push-in and dips are added in order', () => {
  assert.equal(videoFilter(5, { still: false }),
    '[0:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x202124,fps=30,tpad=stop_mode=clone:stop_duration=5[b0];[b0]format=yuv420p[v]');
  const f = videoFilter(4, { still: true, overlays: 2, pushIn: 0.05, fade: 0.3 });
  assert.match(f, /zoompan=z='1\+0\.05\*on\/120'/);
  assert.match(f, /\[b0\]\[2:v\]overlay=0:0\[b1\];\[b1\]\[3:v\]overlay=0:0\[b2\];\[b2\]format=yuv420p,fade=t=in:st=0:d=0\.3,fade=t=out:st=3\.7:d=0\.3\[v\]$/);
  assert.doesNotMatch(videoFilter(4, { still: false, pushIn: 0.05 }), /zoompan/);
  assert.match(videoFilter(6, { overlays: [[0, 4.5], null] }),
    /\[2:v\]format=rgba,fade=t=in:st=0:d=0\.3:alpha=1,fade=t=out:st=4\.2:d=0\.3:alpha=1\[o1\];\[b0\]\[o1\]overlay=0:0\[b1\];\[b1\]\[3:v\]overlay=0:0\[b2\]/);
  assert.match(videoFilter(15, { still: true, overlays: [[5, null]] }), /\[2:v\]format=rgba,fade=t=in:st=5:d=0\.3:alpha=1\[o1\]/);
});

test('the plan carries the overlay of each shot', () => {
  const m = { targetSeconds: 60, marginSeconds: 5, shots: [shot('1', { kicker: 'x', tag: 'Prepared card' })] };
  const plan = planCut(m, { find: (n) => n[0], duration: () => 3 });
  assert.deepEqual(plan.shots[0].overlay, { kicker: 'x', tag: 'Prepared card' });
});

test('a callout is a short panel text inside the shot, at a known place, with no private item', () => {
  const s = (c) => shot('5', { tag: 'Prepared card', callouts: [c] }, { seconds: 20 });
  assert.deepEqual(overlayProblems(s({ text: 'Checks: 9 verified · Next: claim again', from: 8, to: 14, place: 'middle-right' })), []);
  assert.deepEqual(overlayProblems(s({ text: '', from: 1, to: 3 })), ['shot 5: callout 1 has no text']);
  assert.deepEqual(overlayProblems(s({ text: 'x', from: 5, to: 25 })), ['shot 5: callout 1: from and to must be inside the shot, at least 1 s apart']);
  assert.deepEqual(overlayProblems(s({ text: 'x', from: 1, to: 3, place: 'centre' })), ['shot 5: callout 1: place must be one of bottom-left, top-right, middle-right']);
  assert.deepEqual(overlayProblems(s({ text: `case ${'ABC'}-${'12'}`, from: 1, to: 3 })), ['shot 5: callout 1 has text that must not be in a frame']);
  const html = calloutHtml('A · B <c>', 'top-right');
  assert.match(html, /<div>A<\/div><div>B &lt;c&gt;<\/div>/);
  assert.match(html, /right:39px;top:39px/);
  assert.doesNotMatch(html, /https?:|<img|<script|<link|url\(|@import/i);
});

test('the steps of a card appear at rising times inside the card', () => {
  const card = (reveal) => ({ id: '3', kind: 'card', seconds: 16, reveal });
  assert.deepEqual(revealProblems(card([{ file: 'a.png', at: 5 }, { file: 'b.png', at: 10 }])), []);
  assert.deepEqual(revealProblems(card([{ file: 'a.png', at: 10 }, { file: 'b.png', at: 5 }])), ['shot 3: reveal 2 time must rise and be inside the shot']);
  assert.deepEqual(revealProblems({ id: '2', kind: 'live', seconds: 9, reveal: [{ file: 'a.png', at: 2 }] }), ['shot 2: reveal is a non-empty list, on a card only']);
  assert.deepEqual(revealProblems(card([{ at: 3 }])), ['shot 3: reveal 1 has no file']);
});
