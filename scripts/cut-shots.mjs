// The live shots of the demo video, cut from raw screen recordings by one command.
//
// Input: a segments file in the local footage folder that git ignores (default
// video-footage/segments.json; docs/video/segments.example.json shows the form). For each shot id
// of the shot manifest (docs/video/shots.json) it gives a list of segments:
//   { "clip": "<raw recording>", "start": <s>, "seconds": <s>, "crop": "<w:h:x:y or preset>", "pad": "<colour>" }
//   { "still": "<picture>", "seconds": <s>, "crop": "<w:h:x:y or preset>", "pad": "<colour>" }
// "crop" and "pad" are optional. A zoom is a segment with a tight crop and "zoom": true; the
// manifest ("edit") says which shots need a zoom and how long it is held. Crop presets are in the segments file ("presets"), not in the
// repository, because they depend on the screen of the recording. A crop is in the pixels of the
// clip (a Retina recording has two pixels for each screen point).
//
// Output: for each shot in the segments file, <footage>/shot-NN.mp4 (the file name of the manifest,
// with .mp4). Each segment is cropped, scaled into 1920x1080 on a plain background, and the segments
// are joined in order. The files have no sound: scripts/final-cut.mjs adds the voice.
//
//   node scripts/cut-shots.mjs            the checks, then the cut
//   node scripts/cut-shots.mjs --check    only the checks and the plan; no video is written
//   options: --footage <dir> (default video-footage/)  --segments <file> (default <footage>/segments.json)
//            --only <id>[,<id>...]  cut only these shots
//
// The checks, before any cut: the shot id is in the manifest and is a live shot; the clip or the
// picture exists; the segment is inside the clip; the crop is inside the frame; a preset is known;
// no output overwrites an input; no .mov or .m4v file of the same shot is in the footage folder
// (scripts/final-cut.mjs would take it before the .mp4). It prints the total of each shot against
// the target of the manifest. It needs ffmpeg and ffprobe.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isAbsolute, join, resolve } from 'node:path';
import { LIVE_EXT, stem } from './final-cut.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const DEFAULT_PAD = '0x202124';
const EPS = 0.01; // seconds of tolerance at the end of a clip

const round = (n) => Math.round(n * 100) / 100;

// "w:h:x:y" -> { w, h, x, y }, or null when the text is not four whole numbers with w and h above 0.
export function parseCrop(text) {
  const m = /^(\d+):(\d+):(\d+):(\d+)$/.exec(String(text ?? '').trim());
  if (!m) return null;
  const [w, h, x, y] = m.slice(1).map(Number);
  return w > 0 && h > 0 ? { w, h, x, y } : null;
}

// A colour that ffmpeg accepts in "pad": 0xRRGGBB, #RRGGBB or a colour name.
export const isColour = (text) => /^(0x[0-9a-fA-F]{6}|#[0-9a-fA-F]{6}|[a-zA-Z]+)$/.test(String(text ?? ''));

// The output file of a shot: the manifest file name with .mp4.
export const shotOutput = (shot) => `${stem(shot.file)}.mp4`;

// The plan of the cut, and the problems that stop it.
//   media(name)  for a file name relative to the footage folder: { duration, width, height } of a
//                clip or a picture (duration null for a picture), or null when it does not exist
//   exists(name) true when a file of that name is in the footage folder
export function planShots(manifest, segfile, { media, exists, only = null }) {
  const problems = [];
  const shots = [];
  const byId = new Map((manifest?.shots ?? []).map((s) => [s.id, s]));
  const presets = segfile?.presets ?? {};
  const filePad = segfile?.pad ?? DEFAULT_PAD;
  if (!isColour(filePad)) problems.push(`segments file: pad "${filePad}" is not a colour (0xRRGGBB, #RRGGBB or a name)`);
  for (const [name, crop] of Object.entries(presets)) {
    if (!parseCrop(crop)) problems.push(`preset ${name}: "${crop}" is not w:h:x:y`);
  }
  const listed = segfile?.shots;
  if (!listed || typeof listed !== 'object' || Array.isArray(listed)) {
    return { shots, problems: [...problems, 'segments file: no "shots" object (shot id -> list of segments)'] };
  }
  const inputs = new Set();
  for (const segs of Object.values(listed)) for (const g of Array.isArray(segs) ? segs : []) inputs.add(g?.clip ?? g?.still);

  for (const [id, segs] of Object.entries(listed)) {
    if (only && !only.includes(id)) continue;
    const name = `shot ${id}`;
    const shot = byId.get(id);
    if (!shot) { problems.push(`${name}: not in docs/video/shots.json`); continue; }
    if (shot.kind !== 'live') { problems.push(`${name}: a ${shot.kind} shot, not a live shot; it is not cut from footage`); continue; }
    if (!Array.isArray(segs) || segs.length === 0) { problems.push(`${name}: no segments`); continue; }
    const output = shotOutput(shot);
    if (inputs.has(output)) problems.push(`${name}: the output ${output} is also an input; rename the input`);
    for (const ext of LIVE_EXT.filter((e) => e !== '.mp4')) {
      if (exists(stem(shot.file) + ext)) problems.push(`${name}: ${stem(shot.file)}${ext} is in the footage folder; final-cut would take it before ${output}; move it away`);
    }
    const parts = [];
    segs.forEach((g, i) => {
      const at = `${name}, segment ${i + 1}`;
      const isClip = typeof g?.clip === 'string';
      const isStill = typeof g?.still === 'string';
      if (isClip === isStill) { problems.push(`${at}: give "clip" or "still", not both and not none`); return; }
      const file = isClip ? g.clip : g.still;
      if (isAbsolute(file) || file.split(/[\\/]/).includes('..')) { problems.push(`${at}: ${file} must be a name in the footage folder`); return; }
      const seconds = Number(g.seconds);
      if (!(seconds > 0)) problems.push(`${at}: "seconds" must be more than 0`);
      const start = isClip ? Number(g.start ?? 0) : 0;
      if (isClip && !(start >= 0)) problems.push(`${at}: "start" must be 0 or more`);
      if (isStill && g.start !== undefined) problems.push(`${at}: a still picture has no "start"`);
      const pad = g.pad ?? filePad;
      if (!isColour(pad)) problems.push(`${at}: pad "${pad}" is not a colour`);
      let crop = null;
      if (g.crop !== undefined) {
        const text = Object.hasOwn(presets, g.crop) ? presets[g.crop] : g.crop;
        crop = parseCrop(text);
        if (!crop) problems.push(`${at}: crop "${g.crop}" is not w:h:x:y and not a preset of the segments file`);
      }
      const info = media(file);
      if (!info) { problems.push(`${at}: ${file} is not in the footage folder (or ffprobe cannot read it)`); return; }
      if (isClip) {
        if (!(info.duration > 0)) problems.push(`${at}: ${file} has no duration; is it a clip?`);
        else if (start + seconds > info.duration + EPS) {
          problems.push(`${at}: ${start} s + ${seconds} s ends after the end of ${file} (${round(info.duration)} s)`);
        }
      }
      if (crop && info.width && info.height && (crop.x + crop.w > info.width || crop.y + crop.h > info.height)) {
        problems.push(`${at}: crop ${crop.w}:${crop.h}:${crop.x}:${crop.y} is outside the ${info.width}x${info.height} frame of ${file}`);
      }
      parts.push({ kind: isClip ? 'clip' : 'still', file, start, seconds, crop, pad });
    });
    // The edit plan of the manifest: the first segment carries the opening; a segment marked
    // "zoom": true carries the zoom and is at least as long as its hold time.
    if (shot.edit?.opening && !(parts[0]?.seconds >= shot.edit.opening.seconds)) {
      problems.push(`${name}: the first segment is ${parts[0]?.seconds ?? 0} s; the manifest asks for an opening of ${shot.edit.opening.seconds} s`);
    }
    if (shot.edit?.zoom) {
      const zooms = segs.filter((g) => g?.zoom === true);
      if (!zooms.length) problems.push(`${name}: the manifest asks for a zoom; mark its segment with "zoom": true`);
      else if (!zooms.some((g) => Number(g.seconds) >= shot.edit.zoom.holdSeconds && g.crop !== undefined)) {
        problems.push(`${name}: the zoom segment needs a crop and at least ${shot.edit.zoom.holdSeconds} s (the hold of the manifest)`);
      }
    }
    const total = round(parts.reduce((a, p) => a + (p.seconds > 0 ? p.seconds : 0), 0));
    shots.push({ id, output, target: shot.seconds, total, parts });
  }
  if (only) for (const id of only) if (!Object.hasOwn(listed, id)) problems.push(`shot ${id}: --only names it, but it is not in the segments file`);
  const missing = (manifest?.shots ?? []).filter((s) => s.kind === 'live' && !Object.hasOwn(listed, s.id)).map((s) => s.id);
  return { shots, missing, problems };
}

// The ffmpeg filter of one segment: crop, scale into 1920x1080, pad with the colour, 30 frames/s.
// A screen recording has no new frame while the screen does not change, so a clip segment can
// start late or end early. The first frame is held from the start (fps start_time) and the last
// frame is held (tpad) until the segment has its full length.
export function segmentFilter(part) {
  const crop = part.crop ? `crop=${part.crop.w}:${part.crop.h}:${part.crop.x}:${part.crop.y},` : '';
  const fps = part.kind === 'clip' ? `fps=30:start_time=0,tpad=stop_mode=clone:stop_duration=${part.seconds}` : 'fps=30';
  return `${crop}scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=decrease,`
    + `pad=${WIDTH}:${HEIGHT}:(ow-iw)/2:(oh-ih)/2:color=${part.pad},setsar=1,${fps},format=yuv420p`;
}

// The ffmpeg arguments of one segment, from the input path to the output path. No sound.
export function segmentArgs(part, input, output) {
  const d = String(part.seconds);
  const source = part.kind === 'still'
    ? ['-loop', '1', '-framerate', '30', '-t', d, '-i', input]
    : ['-ss', String(part.start), '-t', d, '-i', input];
  return ['-y', '-v', 'error', ...source, '-vf', segmentFilter(part), '-t', d, '-an',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', output];
}

// The lines of the plan: one for each shot, with its total against the manifest target.
export function planLines(plan) {
  const lines = plan.shots.map((s) => {
    const diff = round(s.total - s.target);
    return `  ${s.id.padEnd(3)} ${s.output.padEnd(13)} ${String(s.total).padStart(6)} s  target ${s.target} s (${diff >= 0 ? '+' : ''}${diff} s)  ${s.parts.length} segment(s)`;
  });
  if (plan.missing?.length) lines.push(`  not in the segments file (not cut): ${plan.missing.join(', ')}`);
  return lines;
}

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`${cmd} failed: ${(r.stderr || r.error?.message || '').slice(-800)}`);
  return r.stdout;
}

function probe(path) {
  if (!existsSync(path)) return null;
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', path], { encoding: 'utf8' });
  if (r.status !== 0) return null;
  try {
    const j = JSON.parse(r.stdout);
    const s = j.streams?.[0];
    if (!s) return null;
    const d = Number(j.format?.duration);
    return { width: s.width, height: s.height, duration: d > 0 ? d : null };
  } catch { return null; }
}

const has = (cmd) => spawnSync('which', [cmd]).status === 0;

function main(args) {
  const checkOnly = args.includes('--check');
  const opt = (name, dflt) => (args.includes(name) ? resolve(args[args.indexOf(name) + 1]) : dflt);
  const footage = opt('--footage', join(root, 'video-footage'));
  const segPath = opt('--segments', join(footage, 'segments.json'));
  const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',').map((x) => x.trim()) : null;

  const tools = ['ffmpeg', 'ffprobe'].filter((t) => !has(t));
  if (tools.length) { console.error(`not found on this machine: ${tools.join(', ')} (the cut needs ffmpeg and ffprobe)`); return 1; }
  if (!existsSync(segPath)) { console.error(`no segments file: ${segPath} (see docs/video/segments.example.json)`); return 1; }
  const manifest = JSON.parse(readFileSync(join(root, 'docs/video/shots.json'), 'utf8'));
  const segfile = JSON.parse(readFileSync(segPath, 'utf8'));
  const plan = planShots(manifest, segfile, {
    media: (name) => probe(join(footage, name)),
    exists: (name) => existsSync(join(footage, name)),
    only,
  });

  console.log(`Shots to cut: ${plan.shots.length}`);
  for (const line of planLines(plan)) console.log(line);
  if (plan.problems.length) {
    console.error(`\nThe cut stops. ${plan.problems.length} problem(s):`);
    for (const p of plan.problems) console.error(`  - ${p}`);
    return 1;
  }
  if (checkOnly) return 0;

  const work = join(root, 'video-build', 'shot-work');
  mkdirSync(work, { recursive: true });
  for (const s of plan.shots) {
    const list = [];
    s.parts.forEach((p, i) => {
      const seg = join(work, `${stem(s.output)}-${String(i + 1).padStart(2, '0')}.mp4`);
      run('ffmpeg', segmentArgs(p, join(footage, p.file), seg));
      list.push(`file '${seg.replace(/'/g, "'\\''")}'`);
    });
    const listFile = join(work, `${stem(s.output)}.txt`);
    writeFileSync(listFile, `${list.join('\n')}\n`);
    const out = join(footage, s.output);
    run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', '-movflags', '+faststart', out]);
    const got = probe(out);
    console.log(`Written: ${s.output} (${got?.duration ? round(got.duration) : '?'} s, ${got?.width}x${got?.height})`);
  }
  return 0;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
