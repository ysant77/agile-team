// The story film v3 (docs/video/story-v3-shots.json, 14 Dec 2026): picture first, a caption per beat.
// Every beat has a section label, one caption of six words or fewer, a known provenance tag and a
// claim register row; the production version is written once (vars.prod) and never in a card; the
// plan is 2:00 to 2:30. No ffmpeg, no footage, no browser.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { applyVars, checkManifest, crossfadeFilter, overlayCaptionsSrt, overlayHtml, PRIVATE_TEXT, registerRows, scriptVoices, sentencesOf, UNSET } from '../scripts/final-cut.mjs';
import { ART, GAPS } from '../scripts/render-story-art.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const raw = JSON.parse(read('docs/video/story-v3-shots.json'));
const rows = registerRows(read('docs/CLAIM-REGISTER.md'));
const VERSION = /\b\d+\.\d+\.\d+\b/;

// The tags a beat may carry. A recording names the environment, the version and the day.
const TAGS = [
  /^Composed illustration$/,
  /^Prepared card$/,
  /^GitHub, public demo repository$/,
  /^Jira test site, \d{1,2} Dec$/,
  /^Recorded on production \{prod\}, \d{1,2} Dec$/,
  /^Recorded on production 2\.5\.0, 4 Dec$/,
];

test('the v3 manifest has no problem against the claim register and the voice script', () => {
  const { manifest } = applyVars(raw);
  assert.deepEqual(checkManifest(manifest, { rows, voices }), []);
});

// The voice (docs/video/STORY-V3-SCRIPT.md): one short line for each beat, and every sentence in the
// table "Each sentence and its source" with a register row that exists, the panel, the screen or a
// question.
const script = read('docs/video/STORY-V3-SCRIPT.md');
const voices = scriptVoices(script);
const sources = new Map([...script.matchAll(/^\| (.+?) \| (.+?) \|$/gm)].map((m) => [m[1], m[2]]));

test('every beat has a voice line, and every sentence of it has a known source', () => {
  for (const s of raw.shots) {
    assert.ok(voices[s.id], `beat ${s.id}: no voice line`);
    assert.ok(voices[s.id].split(/\s+/).length <= 18, `beat ${s.id}: voice line too long`);
    assert.ok(!VERSION.test(voices[s.id]), `beat ${s.id}: version number in the voice`);
  }
  const all = Object.values(voices).join(' ');
  for (const [sentence, source] of sources) {
    if (sentence === 'Sentence') continue;
    assert.ok(all.includes(sentence), `table sentence not in the voice: ${sentence}`);
    for (const n of source.matchAll(/\brows? ([\d, ]+)/g)) {
      for (const r of n[1].split(/[, ]+/).filter(Boolean)) assert.ok(rows.has(Number(r)), `row ${r}`);
    }
    assert.ok(/row|panel|screen|question/.test(source), `no source: ${sentence}`);
  }
  for (const v of Object.values(voices)) {
    for (const x of sentencesOf(v, '.!?')) {
      assert.ok([...sources.keys()].some((k) => k.includes(x) || x.includes(k)), `no source row: ${x}`);
    }
  }
});

test('every beat has a section label, a caption of six words or fewer, and a known tag', () => {
  for (const s of raw.shots) {
    const o = s.overlay;
    assert.ok(o?.kicker && o?.headline && o?.tag, `beat ${s.id}`);
    const words = o.headline.split(/\s+/).filter(Boolean).length;
    assert.ok(words <= 6, `beat ${s.id}: ${words} words`);
    assert.ok(TAGS.some((re) => re.test(o.tag)), `beat ${s.id}: tag "${o.tag}"`);
  }
});

test('the production version is set once: no number in a tag except the historical 4 Dec shot', () => {
  assert.ok('prod' in raw.vars);
  assert.ok(raw.vars.prod === null || /^\d+\.\d+\.\d+$/.test(raw.vars.prod));
  for (const s of raw.shots) {
    for (const k of ['kicker', 'headline']) assert.ok(!VERSION.test(s.overlay[k]), `beat ${s.id} ${k}`);
    if (VERSION.test(s.overlay.tag)) assert.equal(s.overlay.tag, 'Recorded on production 2.5.0, 4 Dec');
  }
  assert.ok(raw.shots.filter((s) => s.kind === 'live' && s.overlay.tag.includes('{prod}')).length >= 10);
});

test('applyVars fills {prod}, or marks it "to confirm" and reports it as not set', () => {
  const unset = applyVars(raw);
  assert.deepEqual(unset.unset, raw.vars.prod === null ? ['prod'] : []);
  const set = applyVars({ ...raw, vars: { prod: '9.9.9' } });
  assert.deepEqual(set.unset, []);
  const tags = set.manifest.shots.map((s) => s.overlay.tag);
  assert.ok(tags.includes('Recorded on production 9.9.9, 14 Dec'));
  assert.ok(!tags.some((t) => t.includes('{')));
  const blank = applyVars({ ...raw, vars: { prod: null } });
  assert.ok(blank.manifest.shots.some((s) => s.overlay.tag === `Recorded on production ${UNSET()}, 14 Dec`));
  assert.ok(raw.shots.every((s) => s.overlay.tag.length <= 50));
});

test('the plan is 2:00 to 2:30, beats of 4 to 7 s, the loop is the one card that shows the agents', () => {
  const planned = raw.shots.reduce((a, s) => a + s.seconds, 0);
  assert.ok(planned >= 120 && planned <= 150, `planned ${planned}`);
  assert.ok(raw.targetSeconds + raw.marginSeconds <= 150);
  for (const s of raw.shots) assert.ok(s.seconds >= 4 && s.seconds <= 7, `beat ${s.id}: ${s.seconds} s`);
  const agents = raw.shots.filter((s) => /agent/i.test(s.overlay.headline));
  assert.deepEqual(agents.map((s) => s.id), ['28']);
  assert.ok(raw.shots.find((s) => s.id === '28').rows.includes(32), 'the loop carries row 32 (advice, not counted)');
});

test('every card and reveal image of the manifest is made by scripts/render-story-art.mjs or is footage', () => {
  for (const s of raw.shots) {
    for (const f of [s.file, ...(s.reveal ?? []).map((r) => r.file)]) {
      if (f.startsWith('docs/video/story/')) assert.ok(ART[f.slice('docs/video/story/'.length, -4)], f);
    }
  }
  assert.equal(GAPS.length, 4);
});

test('no card or illustration shows a version number, a private item or a terminal', () => {
  for (const [name, make] of Object.entries(ART)) {
    const text = make().replace(/<style>[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ');
    assert.ok(!VERSION.test(text), `${name}: version number`);
    for (const re of PRIVATE_TEXT) assert.ok(!re.test(text), `${name}: ${re}`);
    assert.ok(!/\$ |npm |forge |pytest/.test(text), `${name}: looks like a terminal`);
  }
});

test('the silent captions are the label and the caption of each beat, one cue per beat', () => {
  const shots = [{ seconds: 4, overlay: { kicker: 'Today', headline: 'CI is green.' } }, { seconds: 5, overlay: { kicker: 'Close', headline: 'Is done really done?' } }];
  assert.equal(overlayCaptionsSrt(shots), '1\n00:00:00,000 --> 00:00:04,000\nToday: CI is green.\n\n2\n00:00:04,000 --> 00:00:09,000\nClose: Is done really done?\n');
});

test('the caption style puts the label and the caption at the bottom and the tag at the top left', () => {
  const html = overlayHtml({ kicker: 'Case U04', headline: 'The test passes on base.', tag: 'Prepared card' }, 'all', 'caption');
  assert.match(html, /\.head\{position:absolute;left:0;right:0;bottom:0/);
  assert.match(html, /\.tag\{position:absolute;left:39px;top:39px/);
  assert.match(overlayHtml({ tag: 'x' }), /\.tag\{position:absolute;right:39px;bottom:39px/);
});

test('the cuts cross-fade, with no dip to black, and every shot keeps its start time', () => {
  assert.ok(raw.crossfadeSeconds >= 0.2 && raw.crossfadeSeconds <= 0.27, 'a cross-fade of 6 to 8 frames');
  assert.equal(raw.fadeSeconds ?? 0, 0);
  const f = crossfadeFilter([4, 5, 4], 0.24);
  assert.match(f, /xfade=transition=fade:duration=0\.24:offset=4\[x1\]/);
  assert.match(f, /xfade=transition=fade:duration=0\.24:offset=9\[x2\]/);
  assert.match(f, /trim=duration=13,/);
  assert.match(f, /concat=n=3:v=0:a=1\[a\]/);
});

test('no card stays still for more than 5 s: longer cards draw in steps, the loop in six', () => {
  for (const s of raw.shots.filter((x) => x.kind === 'card')) {
    const marks = [0, ...(s.reveal ?? []).map((r) => r.at), s.seconds];
    const longest = Math.max(...marks.slice(1).map((m, i) => m - marks[i]));
    assert.ok(longest <= 5, `beat ${s.id}: ${longest} s with no change`);
  }
  const loop = raw.shots.find((x) => x.id === '28');
  assert.equal(loop.reveal.length, 5, 'the loop draws in six steps');
});
