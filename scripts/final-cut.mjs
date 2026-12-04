// The final cut of the demo video, built by one command from the shot manifest
// (docs/video/shots.json, in the order of docs/video/RUN-SHEET.md):
//   - card shots: the images of scripts/render-cards.mjs (docs/video/cards/*.png);
//   - live shots: screen recordings in a local footage folder that git ignores
//     (default video-footage/; file names as in the manifest, .mov, .mp4 or .m4v);
//   - the voice: one audio file for each shot in the same folder (voice-01.m4a and so on;
//     .m4a, .wav, .aiff or .mp3);
//   - captions: a sidecar file (captions.srt) and a soft caption track in the video, made from
//     the voice text of docs/VIDEO-SCRIPT.md ("The voice, as one script").
//
//   node scripts/final-cut.mjs                  the final cut; it fails with a list of problems
//   node scripts/final-cut.mjs --draft          a timing draft: a missing live shot is a grey frame
//                                               marked "DRAFT, NOT EVIDENCE"
//   node scripts/final-cut.mjs --check          only the checks and the plan; no video is written
//   options: --footage <dir>  --out <dir> (default video-build/)  --max-seconds <n> (less than 300)
//
// The build fails when a live shot file is missing (final cut), when a voice file is missing
// (final cut), when a card image is missing, when the total time is over the target (3:30) plus
// the margin, or when a shot has no claim register row. Shots marked "optional" (5a, 6a, 7a) are
// in the cut only when their live file exists. It needs ffmpeg and ffprobe; the placeholder frames
// need a Chrome or Chromium browser ($CHROME), as the cards do. The ffmpeg on this machine has no
// text filter (drawtext, subtitles), so the captions are a sidecar file and a soft track, not
// burned in.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
export const LIVE_EXT = ['.mov', '.mp4', '.m4v'];
export const VOICE_EXT = ['.m4a', '.wav', '.aiff', '.mp3'];
export const HARD_LIMIT = 300; // the official rule: the video is less than 5 minutes
export const DRAFT_MARK = 'DRAFT, NOT EVIDENCE';

export const stem = (file) => file.replace(/\.[^./]+$/, '');
export const voiceStem = (shot) => `voice-${shot.id.replace(/^(\d)(?!\d)/, '0$1')}`;
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

// The row numbers of docs/CLAIM-REGISTER.md (table lines that start with "| <number> |").
export function registerRows(md) {
  return new Set([...md.matchAll(/^\|\s*(\d+)\s*\|/gm)].map((m) => Number(m[1])));
}

// The voice text of each shot, from the block quote "[<id>, ...] text" of docs/VIDEO-SCRIPT.md.
export function scriptVoices(md) {
  const voices = {};
  let id = null;
  for (const line of md.split('\n')) {
    if (!line.startsWith('>')) { id = null; continue; }
    const text = line.replace(/^>\s?/, '').trim();
    const head = /^\[([0-9]+a?),[^\]]*\]\s*(.*)$/.exec(text);
    if (head) { id = head[1]; voices[id] = head[2]; continue; }
    if (!text) { id = null; continue; }
    if (id) voices[id] = `${voices[id]} ${text}`.trim();
  }
  return voices;
}

// The problems of the manifest itself. An empty list means that the manifest is good.
export function checkManifest(manifest, { rows, voices = null } = {}) {
  const problems = [];
  const seen = new Set();
  if (!Array.isArray(manifest?.shots) || manifest.shots.length === 0) return ['the manifest has no shots'];
  for (const s of manifest.shots) {
    const name = `shot ${s.id ?? '?'}`;
    if (!s.id) problems.push('a shot has no id');
    else if (seen.has(s.id)) problems.push(`${name}: the id is used twice`);
    seen.add(s.id);
    if (!['card', 'live'].includes(s.kind)) problems.push(`${name}: kind must be "card" or "live"`);
    if (!s.file) problems.push(`${name}: no file name`);
    if (!(s.seconds > 0)) problems.push(`${name}: no duration target`);
    if (!Array.isArray(s.rows) || s.rows.length === 0) problems.push(`${name}: no claim register row`);
    else if (rows) for (const r of s.rows) if (!rows.has(r)) problems.push(`${name}: row ${r} is not in the claim register`);
    if (s.optional && s.kind !== 'live') problems.push(`${name}: only a live shot can be optional`);
    if (voices && !voices[s.id]) problems.push(`${name}: no voice text in docs/VIDEO-SCRIPT.md`);
  }
  return problems;
}

// The cut: which shots, from which source, for how long, and the problems that stop a final cut.
//   find(names)   the first of the file names that exists, or null
//   duration(p)   the length of a media file in seconds, or null
export function planCut(manifest, { find, duration, draft = false, maxSeconds = null }) {
  const problems = [];
  const shots = [];
  for (const s of manifest.shots) {
    const live = s.kind === 'live' ? find(LIVE_EXT.map((e) => stem(s.file) + e)) : null;
    if (s.optional && !live) continue; // an optional shot is in the cut only when it was captured
    const voice = find(VOICE_EXT.map((e) => voiceStem(s) + e));
    const voiceSeconds = voice ? duration(voice) : null;
    let source = s.kind;
    let path = null;
    let seconds = s.seconds;
    if (s.kind === 'card') {
      path = find([s.file]);
      if (!path) problems.push(`shot ${s.id}: card image missing: ${s.file} (run node scripts/render-cards.mjs)`);
      if (voiceSeconds) seconds = voiceSeconds + 0.5;
    } else if (live) {
      path = live;
      seconds = Math.max(duration(live) ?? 0, voiceSeconds ?? 0);
    } else if (draft) {
      source = 'placeholder';
      seconds = Math.max(s.seconds, voiceSeconds ?? 0);
    } else {
      problems.push(`shot ${s.id}: live file missing: ${stem(s.file)} (${LIVE_EXT.join(', ')}) in the footage folder`);
    }
    if (!voice && !draft) problems.push(`shot ${s.id}: voice file missing: ${voiceStem(s)} (${VOICE_EXT.join(', ')}) in the footage folder`);
    shots.push({ id: s.id, source, path, seconds: Math.round(seconds * 100) / 100, voice, rows: s.rows, expected: s.file });
  }
  const total = Math.round(shots.reduce((a, s) => a + s.seconds, 0) * 100) / 100;
  const limit = maxSeconds ?? manifest.targetSeconds + manifest.marginSeconds;
  if (total > limit) {
    problems.push(`total ${clock(total)} (${total} s) is over the limit ${clock(limit)} (${limit} s): ${shots.map((s) => `${s.id} ${s.seconds} s`).join(', ')}`);
  }
  return { shots, total, limit, problems };
}

// The value of --max-seconds. The official limit is less than 5 minutes, so 300 or more is refused.
export function maxSecondsFrom(args) {
  const i = args.indexOf('--max-seconds');
  if (i < 0) return null;
  const n = Number(args[i + 1]);
  if (!(n > 0) || n >= HARD_LIMIT) throw new Error(`--max-seconds must be a number less than ${HARD_LIMIT}`);
  return n;
}

const stamp = (t) => {
  const ms = Math.round(t * 1000);
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

// The captions as SRT: the voice text of each shot, one cue for each sentence, over the time of
// the shot in proportion to the length of the sentence.
export function captionsSrt(shots, voices) {
  const cues = [];
  let t = 0;
  for (const s of shots) {
    const sentences = (voices[s.id] ?? '').match(/[^.!?;]+[.!?;]?/g)?.map((x) => x.trim()).filter(Boolean) ?? [];
    const chars = sentences.reduce((a, x) => a + x.length, 0);
    let at = t;
    for (const x of sentences) {
      const len = (s.seconds * x.length) / chars;
      cues.push(`${cues.length + 1}\n${stamp(at)} --> ${stamp(at + len)}\n${x}\n`);
      at += len;
    }
    t += s.seconds;
  }
  return cues.join('\n');
}

const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// A grey placeholder frame for a live shot that is not recorded yet. The mark "DRAFT, NOT
// EVIDENCE" is on the frame in large type and in a band over it, so the frame is never footage.
export function placeholderHtml(shot) {
  const band = Array(6).fill(DRAFT_MARK).join('   ');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>placeholder</title><style>
html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:#8d8f93;color:#ffffff}
body{font-family:-apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif;position:relative}
.band{position:absolute;left:-200px;right:-200px;font-size:44px;font-weight:800;letter-spacing:4px;color:rgba(255,255,255,.28);white-space:nowrap;transform:rotate(-14deg)}
main{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 150px}
.mark{font-size:120px;font-weight:900;letter-spacing:-2px;line-height:1;color:#ffffff;border:10px solid #ffffff;padding:24px 40px;align-self:flex-start;background:#b42318}
p{font-size:44px;line-height:1.35;margin:36px 0 0}
</style></head><body>
<div class="band" style="top:140px">${band}</div><div class="band" style="top:520px">${band}</div><div class="band" style="top:900px">${band}</div>
<main><div class="mark">${DRAFT_MARK}</div>
<p>Shot ${esc(shot.id)}: live recording not made yet. Expected file: ${esc(shot.expected)}.<br>Duration target: ${esc(shot.seconds)} s. Claim register rows: ${esc(shot.rows.join(', '))}.</p></main>
</body></html>
`;
}

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`${cmd} failed: ${(r.stderr || r.error?.message || '').slice(-800)}`);
  return r.stdout;
}

function probe(path) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', path], { encoding: 'utf8' });
  const n = Number(r.stdout.trim());
  return r.status === 0 && n > 0 ? n : null;
}

const has = (cmd) => spawnSync('which', [cmd]).status === 0;
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function segment(shot, file, out) {
  const d = String(shot.seconds);
  const still = shot.source !== 'live';
  const args = ['-y', '-v', 'error'];
  args.push(...(still ? ['-loop', '1', '-framerate', '30', '-t', d, '-i', file] : ['-i', file]));
  args.push(...(shot.voice ? ['-i', shot.voice] : ['-f', 'lavfi', '-t', d, '-i', 'anullsrc=r=48000:cl=stereo']));
  const v = `[0:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x202124,fps=30,format=yuv420p${still ? '' : `,tpad=stop_mode=clone:stop_duration=${d}`}[v]`;
  const a = `[1:a]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:${d}[a]`;
  args.push('-filter_complex', `${v};${a}`, '-map', '[v]', '-map', '[a]', '-t', d,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', out);
  run('ffmpeg', args);
}

function main(args) {
  const draft = args.includes('--draft');
  const checkOnly = args.includes('--check');
  const opt = (name, dflt) => (args.includes(name) ? resolve(args[args.indexOf(name) + 1]) : dflt);
  const footage = opt('--footage', join(root, 'video-footage'));
  const outDir = opt('--out', join(root, 'video-build'));
  const maxSeconds = maxSecondsFrom(args);

  const manifest = JSON.parse(readFileSync(join(root, 'docs/video/shots.json'), 'utf8'));
  const voices = scriptVoices(readFileSync(join(root, 'docs/VIDEO-SCRIPT.md'), 'utf8'));
  const rows = registerRows(readFileSync(join(root, 'docs/CLAIM-REGISTER.md'), 'utf8'));
  const tools = ['ffmpeg', 'ffprobe'].filter((t) => !has(t));
  const problems = checkManifest(manifest, { rows, voices });
  if (tools.length) problems.push(`not found on this machine: ${tools.join(', ')} (the build needs ffmpeg and ffprobe)`);

  const find = (names) => names.map((n) => (n.startsWith('docs/') ? join(root, n) : join(footage, n))).find((p) => existsSync(p)) ?? null;
  const plan = planCut(manifest, { find, duration: tools.length ? () => null : probe, draft, maxSeconds });
  problems.push(...plan.problems);
  if (draft && plan.shots.some((s) => s.source === 'placeholder') && !existsSync(CHROME)) problems.push(`no Chrome at ${CHROME} for the placeholder frames (set $CHROME)`);

  console.log(`${draft ? 'Timing draft' : 'Final cut'}: ${plan.shots.length} shots, ${clock(plan.total)} (limit ${clock(plan.limit)})`);
  for (const s of plan.shots) console.log(`  ${s.id.padEnd(3)} ${s.source.padEnd(11)} ${String(s.seconds).padStart(6)} s  rows ${s.rows.join(', ')}${s.voice ? '' : '  (no voice)'}`);
  if (problems.length) {
    console.error(`\nThe build stops. ${problems.length} problem(s):`);
    for (const p of problems) console.error(`  - ${p}`);
    return 1;
  }
  if (checkOnly) return 0;

  const work = join(outDir, draft ? 'draft-work' : 'final-work');
  mkdirSync(work, { recursive: true });
  const list = [];
  for (const [i, s] of plan.shots.entries()) {
    let file = s.path;
    if (s.source === 'placeholder') {
      const html = join(work, `placeholder-${s.id}.html`);
      file = join(work, `placeholder-${s.id}.png`);
      writeFileSync(html, placeholderHtml(s));
      run(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
        '--force-device-scale-factor=1', '--window-size=1920,1080', `--screenshot=${file}`, html]);
    }
    const seg = join(work, `seg-${String(i).padStart(2, '0')}.mp4`);
    segment(s, file, seg);
    list.push(`file '${seg.replace(/'/g, "'\\''")}'`);
  }
  writeFileSync(join(work, 'list.txt'), `${list.join('\n')}\n`);
  const srt = join(outDir, draft ? 'draft-captions.srt' : 'captions.srt');
  writeFileSync(srt, captionsSrt(plan.shots, voices));
  writeFileSync(join(outDir, draft ? 'draft-plan.json' : 'cut-plan.json'), `${JSON.stringify({ draft, total: plan.total, shots: plan.shots.map(({ path, voice, ...s }) => s) }, null, 2)}\n`);
  const video = join(outDir, draft ? 'draft-timing-NOT-EVIDENCE.mp4' : 'final-cut.mp4');
  run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(work, 'list.txt'), '-i', srt,
    '-map', '0', '-map', '1', '-c', 'copy', '-c:s', 'mov_text', '-metadata:s:s:0', 'language=eng', video]);
  console.log(`\nWritten: ${video} (${clock(probe(video) ?? 0)}) and ${srt}`);
  return 0;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
