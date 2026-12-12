// The shot manifest (docs/video/shots.json) is the one source for the final-cut build
// (scripts/final-cut.mjs) and for the shot-to-claim checklist. These tests check that the
// manifest agrees with docs/VIDEO-SCRIPT.md, docs/video/SHOT-TO-CLAIM-CHECKLIST.md and
// docs/CLAIM-REGISTER.md, and that the build stops with a clear list of problems. They need no
// ffmpeg and no footage.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  DEFAULT_LUFS, DRAFT_MARK, audioFilter, captionsSrt, checkManifest, draftBadgeHtml, editProblems, maxSecondsFrom, placeholderHtml,
  planCut, readAloud, registerRows, scriptVoices, sentencesOf, silences, voiceStem,
} from '../scripts/final-cut.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const manifest = JSON.parse(read('docs/video/shots.json'));
const script = read('docs/VIDEO-SCRIPT.md');
const rows = registerRows(read('docs/CLAIM-REGISTER.md'));
const voices = scriptVoices(script);
const nums = (cell) => [...cell.matchAll(/\d+/g)].map((m) => Number(m[0])).sort((a, b) => a - b);
const sorted = (a) => [...a].sort((x, y) => x - y);

// Table lines of a document whose first cell is a shot id, as a Map id -> [cells of each line], in order.
function shotTable(md) {
  const out = new Map();
  for (const line of md.split('\n')) {
    const m = /^\|\s*([0-9]+a?)\s*\|(.*)\|\s*$/.exec(line);
    if (m) out.set(m[1], [...(out.get(m[1]) ?? []), m[2].split('|').map((c) => c.trim())]);
  }
  return out;
}

test('the manifest has no problem against the claim register and the voice script', () => {
  assert.deepEqual(checkManifest(manifest, { rows, voices }), []);
});

const mainSeconds = manifest.shots.filter((s) => !s.optional).reduce((a, s) => a + s.seconds, 0);

test('the main cut (no optional shot) is at most the 3:30 target, and less than 15 s under it', () => {
  assert.ok(mainSeconds <= manifest.targetSeconds && mainSeconds > manifest.targetSeconds - 15, `main ${mainSeconds}`);
  assert.equal(manifest.targetSeconds, 210);
  assert.deepEqual(manifest.shots.filter((s) => s.optional).map((s) => s.id), ['5a', '6a', '7a']);
});

test('the manifest has the shots, times and rows of the shot list in docs/VIDEO-SCRIPT.md', () => {
  const table = shotTable(script.slice(script.indexOf('## Shot list'), script.indexOf('## The voice')));
  assert.deepEqual([...table.keys()], manifest.shots.map((s) => s.id));
  for (const s of manifest.shots) {
    const [time, source, , , row] = table.get(s.id)[0];
    assert.deepEqual(nums(row), sorted(s.rows), `shot ${s.id} rows`);
    assert.equal(source.startsWith('card'), s.kind === 'card', `shot ${s.id} kind`);
    const span = /^(\d+):(\d+)-(\d+):(\d+)$/.exec(time);
    const secs = span ? (span[3] * 60 + Number(span[4])) - (span[1] * 60 + Number(span[2])) : Number(/^\+0:(\d+)$/.exec(time)[1]);
    assert.equal(secs, s.seconds, `shot ${s.id} seconds`);
  }
});

test('the shot-to-claim checklist has the same shots and rows as the manifest', () => {
  const table = shotTable(read('docs/video/SHOT-TO-CLAIM-CHECKLIST.md'));
  assert.deepEqual([...table.keys()], manifest.shots.map((s) => s.id));
  for (const s of manifest.shots) {
    const all = new Set(table.get(s.id).flatMap((cells) => nums(cells[2])));
    assert.deepEqual(sorted(all), sorted(new Set(s.rows)), `shot ${s.id} rows`);
  }
});

test('every shot has its voice text, read from the voice script', () => {
  assert.match(voices['1'], /^A developer or an AI agent marks a Jira bug done\./);
  assert.match(voices['10'], /People keep the final decision\.$/);
  assert.equal(voiceStem({ id: '5a' }), 'voice-05a');
  assert.equal(voiceStem({ id: '10' }), 'voice-10');
});

test('a shot with no claim row, or a row that is not in the register, is a problem', () => {
  const bad = { shots: [{ id: '1', kind: 'live', file: 'a.mov', seconds: 5, rows: [] }, { id: '2', kind: 'card', file: 'b.png', seconds: 5, rows: [999] }] };
  assert.deepEqual(checkManifest(bad, { rows }), ['shot 1: no claim register row', 'shot 2: row 999 is not in the claim register']);
});

// A footage folder in memory: the names that exist and their lengths in seconds.
const folder = (files) => ({
  find: (names) => names.find((n) => n in files) ?? null,
  duration: (p) => files[p] ?? null,
});
const cards = { 'docs/video/cards/advice-card.png': 0, 'docs/video/cards/figures-card.png': 0, 'docs/video/cards/end-card.png': 0 };
const allVoices = Object.fromEntries(manifest.shots.map((s) => [`${voiceStem(s)}.m4a`, s.seconds - 1]));
const allLive = Object.fromEntries(manifest.shots.filter((s) => s.kind === 'live' && !s.optional).map((s) => [s.file, s.seconds]));

test('the final cut stops with the list of every missing live shot and voice file', () => {
  const plan = planCut(manifest, { ...folder({ ...cards }), draft: false });
  const live = plan.problems.filter((p) => p.includes('live file missing')).map((p) => p.split(':')[0]);
  assert.deepEqual(live, ['shot 1', 'shot 2', 'shot 3', 'shot 4', 'shot 5', 'shot 7', 'shot 8']);
  assert.equal(plan.problems.filter((p) => p.includes('voice file missing')).length, 10);
});

test('with all files the final cut has no problem and is at most 3:30', () => {
  const plan = planCut(manifest, { ...folder({ ...cards, ...allVoices, ...allLive }), draft: false });
  assert.deepEqual(plan.problems, []);
  assert.deepEqual(plan.shots.map((s) => s.id), ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
  assert.ok(plan.total <= 210, `total ${plan.total}`);
});

test('an optional shot is in the cut only when its live file exists', () => {
  const plan = planCut(manifest, { ...folder({ ...cards, ...allVoices, ...allLive, 'shot-05a.mp4': 4 }), draft: false });
  assert.deepEqual(plan.shots.map((s) => s.id), ['1', '2', '3', '4', '5', '5a', '6', '7', '8', '9', '10']);
  assert.equal(plan.shots.find((s) => s.id === '5a').seconds, 5); // the voice (6 - 1 s) is longer than the clip
});

test('a cut over the time limit stops, with the length of each shot', () => {
  const long = { ...allLive, 'shot-04.mov': 60 };
  const plan = planCut(manifest, { ...folder({ ...cards, ...allVoices, ...long }), draft: false });
  assert.equal(plan.problems.length, 1);
  assert.match(plan.problems[0], /^total 3:48 \(227\.5 s\) is over the limit 3:40 \(220 s\): 1 12 s, 2 23 s, 3 25 s, 4 60 s/);
});

test('the limit can be set below 5 minutes only', () => {
  assert.equal(maxSecondsFrom([]), null);
  assert.equal(maxSecondsFrom(['--max-seconds', '255']), 255);
  assert.throws(() => maxSecondsFrom(['--max-seconds', '300']), /less than 300/);
  assert.throws(() => maxSecondsFrom(['--max-seconds', 'x']), /less than 300/);
});

test('the timing draft puts a placeholder for each missing live shot and stops for no missing footage', () => {
  const plan = planCut(manifest, { ...folder({ ...cards }), draft: true });
  assert.deepEqual(plan.problems, []);
  assert.deepEqual(plan.shots.filter((s) => s.source === 'placeholder').map((s) => s.id), ['1', '2', '3', '4', '5', '7', '8']);
  assert.equal(plan.total, mainSeconds);
});

test('a missing card image stops the draft and the final cut', () => {
  for (const draft of [true, false]) {
    const plan = planCut(manifest, { ...folder({}), draft });
    assert.ok(plan.problems.some((p) => p.startsWith('shot 6: card image missing')), `draft ${draft}`);
  }
});

test('a placeholder frame says DRAFT, NOT EVIDENCE and loads nothing from outside', () => {
  const html = placeholderHtml({ id: '3', expected: 'shot-03.mov', seconds: 25, rows: [28, 25, 12] });
  assert.equal(DRAFT_MARK, 'DRAFT, NOT EVIDENCE');
  assert.ok(html.split(DRAFT_MARK).length - 1 >= 7, 'the mark and the bands');
  assert.match(html, /Shot 3: live recording not made yet\. Expected file: shot-03\.mov\./);
  assert.doesNotMatch(html, /https?:|<img|<script|<link|url\(|@import/i);
});

test('the captions are one cue for each sentence, inside the time of the shot', () => {
  const srt = captionsSrt([{ id: 'x', seconds: 4 }, { id: 'y', seconds: 2 }], { x: 'One two. Six ten.', y: 'Five.' });
  assert.equal(srt, '1\n00:00:00,000 --> 00:00:02,000\nOne two.\n\n2\n00:00:02,000 --> 00:00:04,000\nSix ten.\n\n3\n00:00:04,000 --> 00:00:06,000\nFive.\n');
});

test('git ignores the footage folder and the build folder', () => {
  const ignore = read('.gitignore');
  assert.match(ignore, /^video-footage\/$/m);
  assert.match(ignore, /^video-build\/$/m);
});

test('the edit plan: an opening of 8 to 12 s, a zoom held 3 to 5 s, both inside the shot', () => {
  for (const s of manifest.shots) assert.deepEqual(editProblems(s), [], `shot ${s.id}`);
  const s1 = manifest.shots.find((s) => s.id === '1');
  assert.ok(s1.edit.opening.seconds >= 8 && s1.edit.opening.seconds <= 12);
  for (const id of ['2', '4']) {
    const h = manifest.shots.find((s) => s.id === id).edit.zoom.holdSeconds;
    assert.ok(h >= 3 && h <= 5, `shot ${id} hold ${h}`);
  }
  const shot = (edit) => ({ id: '9', seconds: 6, edit });
  assert.deepEqual(editProblems(shot({ opening: { what: 'x', seconds: 4 } })), ['shot 9: the opening must be 8 to 12 s, not 4']);
  assert.deepEqual(editProblems(shot({ opening: { what: 'x', seconds: 9 } })), ['shot 9: the opening (9 s) is longer than the shot (6 s)']);
  assert.deepEqual(editProblems(shot({ zoom: { seconds: 4 } })), ['shot 9: a zoom is held 3 to 5 s, not undefined', 'shot 9: the zoom has no "what"']);
  assert.deepEqual(editProblems(shot({ noLabels: false, pan: 1 })), ['shot 9: unknown edit "pan"', 'shot 9: noLabels must be true or absent']);
  assert.deepEqual(editProblems(shot([])), ['shot 9: "edit" must be an object']);
});

test('the voice is set to the loudness of the manifest; a shot with no voice is not changed', () => {
  assert.equal(DEFAULT_LUFS, -16);
  assert.equal(manifest.loudnessLufs, -16);
  assert.equal(audioFilter(7), '[1:a]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:7[a]');
  assert.doesNotMatch(audioFilter(7, { voice: false }), /loudnorm/);
  assert.deepEqual(checkManifest({ ...manifest, loudnessLufs: -30 }, { rows, voices }), ['loudnessLufs -30 is not a number from -24 to -10']);
});

test('the silences come from the silencedetect log; one that is not closed runs to the end', () => {
  const log = '[silencedetect @ 0x1] silence_start: 1.5\n[silencedetect @ 0x1] silence_end: 3.9 | silence_duration: 2.4\n'
    + '[silencedetect @ 0x1] silence_start: 10\n';
  const s = silences(log, 12.5);
  assert.deepEqual(s.all, [{ start: 1.5, end: 3.9, seconds: 2.4 }, { start: 10, end: 12.5, seconds: 2.5 }]);
  assert.deepEqual(s.longest, { start: 10, end: 12.5, seconds: 2.5 });
  assert.equal(silences('', 5).longest, null);
});

test('the captions of a shot end with its voice when the voice is shorter than the shot', () => {
  const srt = captionsSrt([{ id: 'x', seconds: 6, voiceSeconds: 4 }, { id: 'y', seconds: 2 }], { x: 'One two. Six ten.', y: 'Five.' });
  assert.match(srt, /00:00:02,000 --> 00:00:04,000\nSix ten\./);
  assert.match(srt, /00:00:06,000 --> 00:00:08,000\nFive\./);
});

test('the read-aloud sheet is current: it is made from the voice script and the manifest', () => {
  assert.equal(read('docs/video/READ-ALOUD.md'), readAloud(manifest, voices));
  assert.match(readAloud(manifest, voices), new RegExp(`Main cut: \\d:\\d\\d \\(${mainSeconds} s\\)\\.`));
});

test('the draft badge says DRAFT and loads nothing from outside', () => {
  const html = draftBadgeHtml();
  assert.match(html, /<div>DRAFT<\/div>/);
  assert.match(html, /background:transparent/);
  assert.doesNotMatch(html, /https?:|<img|<script|<link|url\(|@import/i);
});

test('a version number or a decimal stays in one sentence of the captions and the read-aloud sheet', () => {
  assert.deepEqual(sentencesOf('Version 2.6.0, installed on a new site. The panel is open.'), ['Version 2.6.0, installed on a new site.', 'The panel is open.']);
  assert.deepEqual(sentencesOf('Wait 1.5 s; then go.', '.!?;'), ['Wait 1.5 s;', 'then go.']);
  assert.deepEqual(sentencesOf('Done?! Yes...'), ['Done?!', 'Yes...']);
  assert.deepEqual(sentencesOf(undefined), []);
  const srt = captionsSrt([{ id: 'x', seconds: 4 }], { x: 'Version 2.6.0 is live. No claim.' });
  assert.equal(srt.split('\n\n').length, 2);
  assert.match(srt, /\nVersion 2\.6\.0 is live\.\n/);
  const sheet = readAloud({ shots: [{ id: '08', seconds: 9 }] }, { '08': 'Version 2.6.0, installed. The panel is open.' });
  assert.match(sheet, /\nVersion 2\.6\.0, installed\.\n/);
});
