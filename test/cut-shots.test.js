// The shot cutter (scripts/cut-shots.mjs) checks a segments file against the shot manifest and the
// footage before it cuts. These tests check the checks, the plan and the ffmpeg arguments. They need
// no ffmpeg and no footage: the media facts come from a table in memory.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  DEFAULT_PAD, isColour, parseCrop, planLines, planShots, segmentArgs, segmentFilter, shotOutput,
} from '../scripts/cut-shots.mjs';
import { planCut, voiceStem } from '../scripts/final-cut.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const manifest = JSON.parse(read('docs/video/shots.json'));

// A footage folder in memory: name -> { duration, width, height }.
const footage = (files) => ({
  media: (name) => files[name] ?? null,
  exists: (name) => name in files,
});
const clip = (duration) => ({ duration, width: 2880, height: 1800 });
const still = { duration: null, width: 2880, height: 1800 };

test('a crop is four whole numbers w:h:x:y with w and h above 0', () => {
  assert.deepEqual(parseCrop('1600:900:10:20'), { w: 1600, h: 900, x: 10, y: 20 });
  assert.equal(parseCrop('0:900:0:0'), null);
  assert.equal(parseCrop('1600x900+0+0'), null);
  assert.equal(parseCrop('1600:900:0'), null);
  assert.equal(parseCrop(undefined), null);
  assert.ok(isColour('0x202124') && isColour('#202124') && isColour('black'));
  assert.ok(!isColour('0x2021') && !isColour('rgb(0,0,0)'));
});

test('the output of a shot is the manifest file name with .mp4, which final-cut accepts', () => {
  const s1 = manifest.shots.find((s) => s.id === '1');
  const s5a = manifest.shots.find((s) => s.id === '5a');
  assert.equal(shotOutput(s1), 'shot-01.mp4');
  assert.equal(shotOutput(s5a), 'shot-05a.mp4');
  const names = new Set(manifest.shots.filter((s) => s.kind === 'live').map(shotOutput));
  const plan = planCut(manifest, {
    find: (list) => list.find((n) => names.has(n) || n.startsWith('docs/') || n.startsWith('voice-')) ?? null,
    duration: () => 5,
    draft: false,
    maxSeconds: 299,
  });
  assert.deepEqual(plan.shots.filter((s) => s.source === 'live').map((s) => s.path), [...names]);
  assert.equal(voiceStem({ id: '5a' }), 'voice-05a');
});

test('a good segments file gives a plan with each total against the target, and no problem', () => {
  const seg = {
    presets: { page: '2880:1600:0:200' },
    shots: {
      1: [{ clip: 'a.mov', start: 2, seconds: 8, crop: 'page' }, { clip: 'b.mov', start: 0, seconds: 4 }],
      '5a': [{ still: 's.png', seconds: 10, crop: '1400:1200:1480:300', pad: 'black' }],
    },
  };
  const plan = planShots(manifest, seg, footage({ 'a.mov': clip(30), 'b.mov': clip(7), 's.png': still }));
  assert.deepEqual(plan.problems, []);
  assert.deepEqual(plan.shots.map((s) => [s.id, s.output, s.total, s.target]), [['1', 'shot-01.mp4', 12, 12], ['5a', 'shot-05a.mp4', 10, 6]]);
  assert.deepEqual(plan.shots[0].parts[0].crop, { w: 2880, h: 1600, x: 0, y: 200 });
  assert.equal(plan.shots[0].parts[1].pad, DEFAULT_PAD);
  assert.equal(plan.shots[1].parts[0].kind, 'still');
  assert.deepEqual(plan.missing, ['2', '3', '4', '5', '6a', '7', '7a', '8']);
  const lines = planLines(plan);
  assert.match(lines[0], /^ {2}1 +shot-01\.mp4 +12 s {2}target 12 s \(\+0 s\) {2}2 segment\(s\)$/);
  assert.match(lines.at(-1), /not in the segments file \(not cut\): 2, 3, 4, 5, 6a, 7, 7a, 8/);
});

test('a total that differs from the target is shown with its difference', () => {
  const plan = planShots(manifest, { shots: { 3: [{ clip: 'a.mov', seconds: 21.5 }] } }, footage({ 'a.mov': clip(40) }));
  assert.deepEqual(plan.problems, []);
  assert.match(planLines(plan)[0], /21\.5 s {2}target 25 s \(-3\.5 s\)/);
});

test('each check stops the cut with a clear line', () => {
  const seg = {
    presets: { bad: '10:10' },
    shots: {
      99: [{ clip: 'a.mov', seconds: 1 }],
      6: [{ clip: 'a.mov', seconds: 1 }],
      1: [
        { clip: 'gone.mov', seconds: 2 },
        { clip: 'a.mov', start: 28, seconds: 5 },
        { clip: 'a.mov', seconds: 2, crop: '2880:1620:0:200' },
        { clip: 'a.mov', seconds: 2, crop: 'nopreset' },
        { clip: 'a.mov', seconds: 0 },
        { clip: 'a.mov', start: -1, seconds: 1 },
        { clip: 'a.mov', still: 's.png', seconds: 1 },
        { seconds: 1 },
        { clip: '../outside.mov', seconds: 1 },
        { still: 's.png', start: 1, seconds: 1 },
        { clip: 'a.mov', seconds: 1, pad: 'rgb(1,2,3)' },
        { still: 's.png', seconds: 1, crop: 'bad' },
      ],
      2: [],
    },
  };
  const plan = planShots(manifest, seg, footage({ 'a.mov': clip(30), 's.png': still }));
  assert.deepEqual(plan.problems, [
    'preset bad: "10:10" is not w:h:x:y',
    'shot 1, segment 1: gone.mov is not in the footage folder (or ffprobe cannot read it)',
    'shot 1, segment 2: 28 s + 5 s ends after the end of a.mov (30 s)',
    'shot 1, segment 3: crop 2880:1620:0:200 is outside the 2880x1800 frame of a.mov',
    'shot 1, segment 4: crop "nopreset" is not w:h:x:y and not a preset of the segments file',
    'shot 1, segment 5: "seconds" must be more than 0',
    'shot 1, segment 6: "start" must be 0 or more',
    'shot 1, segment 7: give "clip" or "still", not both and not none',
    'shot 1, segment 8: give "clip" or "still", not both and not none',
    'shot 1, segment 9: ../outside.mov must be a name in the footage folder',
    'shot 1, segment 10: a still picture has no "start"',
    'shot 1, segment 11: pad "rgb(1,2,3)" is not a colour',
    'shot 1, segment 12: crop "bad" is not w:h:x:y and not a preset of the segments file',
    'shot 1: the first segment is 5 s; the manifest asks for an opening of 8 s',
    'shot 2: no segments',
    'shot 6: a card shot, not a live shot; it is not cut from footage',
    'shot 99: not in docs/video/shots.json',
  ]);
});

test('a .mov of the same shot in the footage folder, or an output that is an input, stops the cut', () => {
  const seg = { shots: { 2: [{ clip: 'shot-02.mp4', seconds: 3 }] } };
  const plan = planShots(manifest, seg, footage({ 'shot-02.mp4': clip(10), 'shot-02.mov': clip(10) }));
  assert.deepEqual(plan.problems, [
    'shot 2: the output shot-02.mp4 is also an input; rename the input',
    'shot 2: shot-02.mov is in the footage folder; final-cut would take it before shot-02.mp4; move it away',
    'shot 2: the manifest asks for a zoom; mark its segment with "zoom": true',
  ]);
});

test('a segment that ends at the end of the clip is inside it (0.01 s tolerance)', () => {
  const plan = planShots(manifest, { shots: { 3: [{ clip: 'a.mov', start: 7, seconds: 5 }] } }, footage({ 'a.mov': clip(11.995) }));
  assert.deepEqual(plan.problems, []);
});

test('--only cuts only the named shots, and names a shot that is not in the file', () => {
  const seg = { shots: { 1: [{ clip: 'a.mov', seconds: 12 }], 3: [{ clip: 'gone.mov', seconds: 1 }] } };
  const plan = planShots(manifest, seg, { ...footage({ 'a.mov': clip(20) }), only: ['1', '7'] });
  assert.deepEqual(plan.shots.map((s) => s.id), ['1']);
  assert.deepEqual(plan.problems, ['shot 7: --only names it, but it is not in the segments file']);
});

test('a segments file with no "shots" object is a problem', () => {
  assert.deepEqual(planShots(manifest, {}, footage({})).problems, ['segments file: no "shots" object (shot id -> list of segments)']);
  assert.deepEqual(planShots(manifest, { shots: [] }, footage({})).problems, ['segments file: no "shots" object (shot id -> list of segments)']);
});

test('the ffmpeg arguments crop, scale into 1920x1080 on the pad colour, and drop the sound', () => {
  const part = { kind: 'clip', file: 'a.mov', start: 2.5, seconds: 6, crop: { w: 2880, h: 1600, x: 0, y: 200 }, pad: '0x202124' };
  assert.equal(segmentFilter(part),
    'crop=2880:1600:0:200,scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x202124,setsar=1,fps=30:start_time=0,tpad=stop_mode=clone:stop_duration=6,format=yuv420p');
  // A still has no gap to fill: no start time and no hold.
  assert.match(segmentFilter({ ...part, kind: 'still' }), /,fps=30,format=yuv420p$/);
  const args = segmentArgs(part, 'in.mov', 'out.mp4');
  assert.deepEqual(args.slice(0, 9), ['-y', '-v', 'error', '-ss', '2.5', '-t', '6', '-i', 'in.mov']);
  assert.ok(args.includes('-an'));
  assert.equal(args.at(-1), 'out.mp4');
  const s = segmentArgs({ ...part, kind: 'still', start: 0, crop: null }, 'p.png', 'o.mp4');
  assert.deepEqual(s.slice(3, 11), ['-loop', '1', '-framerate', '30', '-t', '6', '-i', 'p.png']);
  assert.ok(s[s.indexOf('-vf') + 1].startsWith('scale='));
});

test('the example segments file has only invented names and passes the checks of its form', () => {
  const example = JSON.parse(read('docs/video/segments.example.json'));
  const names = Object.values(example.shots).flat().map((g) => g.clip ?? g.still);
  const files = Object.fromEntries(names.map((n) => [n, n.endsWith('.png') ? still : clip(60)]));
  const plan = planShots(manifest, example, footage(files));
  assert.deepEqual(plan.problems, []);
  for (const n of names) assert.match(n, /^(raw|still)-[a-z0-9-]+\.(mov|png)$/);
  assert.doesNotMatch(JSON.stringify(example), /\/Users\/|@|atlassian\.net|[A-Z]{2,}-\d+/);
});

test('the edit plan of the manifest: the opening, the zoom and its hold are checked', () => {
  const a = footage({ 'a.mov': clip(60) });
  const ok = planShots(manifest, { shots: {
    1: [{ clip: 'a.mov', seconds: 8 }, { clip: 'a.mov', seconds: 4 }],
    2: [{ clip: 'a.mov', seconds: 10 }, { clip: 'a.mov', seconds: 5, crop: '1400:400:0:600', zoom: true }, { clip: 'a.mov', seconds: 8 }],
  } }, a);
  assert.deepEqual(ok.problems, []);
  const short = planShots(manifest, { shots: {
    2: [{ clip: 'a.mov', seconds: 20 }, { clip: 'a.mov', seconds: 3, crop: '1400:400:0:600', zoom: true }],
    4: [{ clip: 'a.mov', seconds: 30, zoom: true }],
  } }, a);
  assert.deepEqual(short.problems, [
    'shot 2: the zoom segment needs a crop and at least 5 s (the hold of the manifest)',
    'shot 4: the zoom segment needs a crop and at least 4.5 s (the hold of the manifest)',
  ]);
});
