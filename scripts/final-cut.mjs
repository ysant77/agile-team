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
//   node scripts/final-cut.mjs --read-aloud     writes docs/video/READ-ALOUD.md from the script and the manifest
//   options: --footage <dir>  --out <dir> (default video-build/)  --max-seconds <n> (less than 300)
//
// The voice of each shot is set to the loudness target of the manifest (loudnessLufs, -16 LUFS)
// with the ffmpeg filter loudnorm. A timing draft has the mark "DRAFT" in the top right corner of
// every frame. After the build it prints the length, the integrated loudness and the longest time
// with no voice (ffmpeg silencedetect).
//
// The build fails when a live shot file is missing (final cut), when a voice file is missing
// (final cut), when a card image is missing, when the total time is over the target (3:30) plus
// the margin, or when a shot has no claim register row. Shots marked "optional" (5a, 6a, 7a) are
// in the cut only when their live file exists. It needs ffmpeg and ffprobe; the placeholder frames
// need a Chrome or Chromium browser ($CHROME), as the cards do. The ffmpeg on this machine has no
// text filter (drawtext, subtitles), so the captions are a sidecar file and a soft track, not
// burned in.
//
// Story layer (optional, per shot in the manifest): "overlay" { kicker, headline, tag } is drawn
// over the shot as one transparent image made by the headless browser: the kicker and the headline
// at the top left, the provenance tag ("Recorded on production 2.5.0, 4 Dec", "Prepared card") at
// the bottom right. When any shot has an overlay, every shot needs a tag. The manifest may also set
// "fadeSeconds" (a dip to and from black at each cut, at most 1 s), "crossfadeSeconds" (a cross-fade
// at each cut in place of the dip, at most 0.5 s) and "cardPushIn" (a slow zoom on
// card shots, at most 0.1, that is 10 %) and "headSeconds" (the kicker and the headline show for
// this many seconds at the start of each shot, then go, so that they do not hide the screen; the tag
// stays for the whole shot).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
export const LIVE_EXT = ['.mov', '.mp4', '.m4v'];
export const VOICE_EXT = ['.m4a', '.wav', '.aiff', '.mp3'];
export const HARD_LIMIT = 300; // the official rule: the video is less than 5 minutes
export const DRAFT_MARK = 'DRAFT, NOT EVIDENCE';
export const DEFAULT_LUFS = -16;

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
    if (s.minSeconds !== undefined && !(s.kind === 'card' && s.minSeconds > 0 && s.minSeconds <= s.seconds)) problems.push(`${name}: minSeconds is for a card, more than 0 and at most its seconds`);
    if (voices && !voices[s.id]) problems.push(`${name}: no voice text in docs/VIDEO-SCRIPT.md`);
    problems.push(...editProblems(s));
    problems.push(...overlayProblems(s));
    problems.push(...revealProblems(s));
  }
  if (manifest.shots.some((s) => s.overlay) && manifest.shots.some((s) => !s.overlay?.tag)) {
    problems.push(`a shot has an overlay, so every shot needs a provenance tag; no tag: ${manifest.shots.filter((s) => !s.overlay?.tag).map((s) => s.id).join(', ')}`);
  }
  const fade = manifest.fadeSeconds;
  if (fade !== undefined && !(typeof fade === 'number' && fade >= 0 && fade <= 1)) problems.push(`fadeSeconds ${fade} is not a number from 0 to 1`);
  const cf = manifest.crossfadeSeconds;
  if (cf !== undefined && !(typeof cf === 'number' && cf >= 0 && cf <= 0.5)) problems.push(`crossfadeSeconds ${cf} is not a number from 0 to 0.5`);
  const push = manifest.cardPushIn;
  if (push !== undefined && !(typeof push === 'number' && push >= 0 && push <= 0.1)) problems.push(`cardPushIn ${push} is not a number from 0 to 0.1`);
  const hs = manifest.headSeconds;
  if (hs !== undefined && !(typeof hs === 'number' && hs >= 2 && hs <= 30)) problems.push(`headSeconds ${hs} is not a number from 2 to 30`);
  const lufs = manifest.loudnessLufs;
  if (lufs !== undefined && !(typeof lufs === 'number' && lufs >= -24 && lufs <= -10)) problems.push(`loudnessLufs ${lufs} is not a number from -24 to -10`);
  return problems;
}

// The edit plan of one shot (docs/video/shots.json, "edit"): the opening segment is 8 to 12 s and
// fits in the shot; a zoom is held 3 to 5 s and fits in the shot; noLabels is true or absent.
export function editProblems(s) {
  const e = s?.edit;
  if (e === undefined) return [];
  const name = `shot ${s.id}`;
  if (!e || typeof e !== 'object' || Array.isArray(e)) return [`${name}: "edit" must be an object`];
  const problems = [];
  for (const k of Object.keys(e)) if (!['opening', 'zoom', 'noLabels'].includes(k)) problems.push(`${name}: unknown edit "${k}"`);
  if (e.opening !== undefined) {
    const t = e.opening?.seconds;
    if (!(t >= 8 && t <= 12)) problems.push(`${name}: the opening must be 8 to 12 s, not ${t}`);
    else if (t > s.seconds) problems.push(`${name}: the opening (${t} s) is longer than the shot (${s.seconds} s)`);
    if (!e.opening?.what) problems.push(`${name}: the opening has no "what"`);
  }
  if (e.zoom !== undefined) {
    const h = e.zoom?.holdSeconds;
    if (!(h >= 3 && h <= 5)) problems.push(`${name}: a zoom is held 3 to 5 s, not ${h}`);
    else if (h > s.seconds) problems.push(`${name}: the zoom hold (${h} s) is longer than the shot (${s.seconds} s)`);
    if (!e.zoom?.what) problems.push(`${name}: the zoom has no "what"`);
  }
  if (e.noLabels !== undefined && e.noLabels !== true) problems.push(`${name}: noLabels must be true or absent`);
  return problems;
}

// Text that must never be in a frame: a site address, an email, an account id, an install link,
// a Jira work item key. The demo case names (U01, U04, U12) are not keys.
export const PRIVATE_TEXT = [/atlassian\.net/i, /[\w.+-]+@[\w-]+\.[\w.]+/, /\b[0-9]{6}:[0-9a-f-]{8,}/i, /\b[0-9a-f]{24}\b/i, /developer\.atlassian\.com|\/install\b|installation link/i, /\b[A-Z][A-Z0-9]+-[0-9]+\b/];

// The overlay of one shot ("overlay": kicker, headline, tag): short strings, no private text.
export function overlayProblems(s) {
  const o = s?.overlay;
  if (o === undefined) return [];
  const name = `shot ${s.id}`;
  if (!o || typeof o !== 'object' || Array.isArray(o)) return [`${name}: "overlay" must be an object`];
  const problems = [];
  const max = { kicker: 40, headline: 70, tag: 50 };
  for (const k of Object.keys(o)) if (!(k in max) && k !== 'callouts') problems.push(`${name}: unknown overlay "${k}"`);
  for (const [i, c] of (o.callouts ?? []).entries()) {
    const at = `${name}: callout ${i + 1}`;
    if (!c || typeof c.text !== 'string' || !c.text.trim()) { problems.push(`${at} has no text`); continue; }
    if (c.text.length > 160) problems.push(`${at} is longer than 160 characters`);
    if (PRIVATE_TEXT.some((re) => re.test(c.text))) problems.push(`${at} has text that must not be in a frame`);
    if (!(c.from >= 0 && c.to > c.from + 1 && c.to <= s.seconds)) problems.push(`${at}: from and to must be inside the shot, at least 1 s apart`);
    if (c.place !== undefined && !CALLOUT_PLACES.includes(c.place)) problems.push(`${at}: place must be one of ${CALLOUT_PLACES.join(', ')}`);
  }
  if (o.callouts !== undefined && !Array.isArray(o.callouts)) problems.push(`${name}: callouts must be a list`);
  for (const [k, n] of Object.entries(max)) {
    if (o[k] === undefined) continue;
    if (typeof o[k] !== 'string' || !o[k].trim()) { problems.push(`${name}: overlay ${k} must be a text`); continue; }
    if (o[k].length > n) problems.push(`${name}: overlay ${k} is longer than ${n} characters`);
    if (PRIVATE_TEXT.some((re) => re.test(o[k]))) problems.push(`${name}: overlay ${k} has text that must not be in a frame`);
  }
  if (o.headline && !o.kicker) problems.push(`${name}: a headline needs a kicker`);
  return problems;
}

export const CALLOUT_PLACES = ['bottom-left', 'top-right', 'middle-right'];

// The steps of a card that appear one after another ("reveal": [{ file, at }]): each a full card
// image that fades in at its time, over the card before it. Times rise and are inside the shot.
export function revealProblems(s) {
  if (s?.reveal === undefined) return [];
  const name = `shot ${s.id}`;
  if (s.kind !== 'card' || !Array.isArray(s.reveal) || s.reveal.length === 0) return [`${name}: reveal is a non-empty list, on a card only`];
  const problems = [];
  let last = 0;
  for (const [i, r] of s.reveal.entries()) {
    if (!r?.file) problems.push(`${name}: reveal ${i + 1} has no file`);
    if (!(r?.at > last && r.at < s.seconds)) problems.push(`${name}: reveal ${i + 1} time must rise and be inside the shot`);
    last = r?.at ?? last;
  }
  return problems;
}

// A callout box: a panel text shown over the live panel for a time (the evidence of a verdict).
export function calloutHtml(text, place = 'bottom-left') {
  const pos = { 'bottom-left': 'left:39px;bottom:39px', 'top-right': 'right:39px;top:39px', 'middle-right': 'right:39px;top:420px' }[place];
  const lines = text.split(' · ').map((l) => `<div>${esc(l)}</div>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>callout</title><style>
html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:transparent}
body{font-family:Arial,"Helvetica Neue",Helvetica,sans-serif;-webkit-font-smoothing:antialiased;color:#17181a}
.c{position:absolute;${pos};max-width:820px;background:rgba(255,255,255,.97);border-left:10px solid #1d4ed8;border-radius:10px;padding:18px 28px;font-size:30px;line-height:1.35;box-shadow:0 8px 30px rgba(9,30,66,.35)}
.c div+div{margin-top:8px}
</style></head><body><div class="c">${lines}</div></body></html>
`;
}

// The overlay image of one shot: the kicker and the headline at the top left, the provenance tag
// at the bottom right (the style of the version labels of the 13 Dec cut). Transparent elsewhere.
export function overlayHtml(overlay = {}, part = 'all', style = 'box') {
  const head = overlay.kicker && part !== 'tag'
    ? `<div class="head"><div class="kicker">${esc(overlay.kicker)}</div>${overlay.headline ? `<div class="headline">${esc(overlay.headline)}</div>` : ''}</div>`
    : '';
  const tag = overlay.tag && part !== 'head' ? `<div class="tag">${esc(overlay.tag)}</div>` : '';
  // "caption" (the story film of 14 Dec): the section label is small, the caption is large, both at
  // the bottom left over a dark gradient; the provenance tag is at the top left.
  const css = style === 'caption' ? `.head{position:absolute;left:0;right:0;bottom:0;padding:150px 96px 72px;background:linear-gradient(to top,rgba(9,16,30,.92) 0%,rgba(9,16,30,.78) 55%,rgba(9,16,30,0) 100%)}
.kicker{font-size:24px;font-weight:700;letter-spacing:5px;text-transform:uppercase;color:#8fb8ff}
.headline{font-size:64px;font-weight:800;line-height:1.1;letter-spacing:-1px;margin-top:14px;max-width:1500px}
.tag{position:absolute;left:39px;top:39px;background:rgba(9,16,30,.82);font-size:24px;line-height:1.2;padding:9px 20px;border-radius:8px;color:#e6ecf5}`
    : `.head{position:absolute;left:39px;top:39px;max-width:1100px;background:rgba(23,43,77,.9);border-radius:10px;padding:14px 24px 16px}
.kicker{font-size:22px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:#9fc3ff}
.headline{font-size:34px;line-height:1.2;margin-top:6px}
.tag{position:absolute;right:39px;bottom:39px;background:rgba(23,43,77,.9);font-size:30px;line-height:1.2;padding:10.5px 24.5px;border-radius:10px}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>overlay</title><style>
html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:transparent}
body{font-family:Arial,"Helvetica Neue",Helvetica,sans-serif;-webkit-font-smoothing:antialiased;color:#ffffff}
${css}
</style></head><body>${head}${tag}</body></html>
`;
}

// The manifest values that are set once ("vars", for example the production version) and used in
// the overlay texts as {name}. A value that is not set yet (null) is shown as "[to confirm]"
// in a draft or a silent cut; a final cut stops on it.
export const UNSET = () => '[to confirm]';
export function applyVars(manifest) {
  const vars = manifest?.vars ?? {};
  const unset = new Set();
  const sub = (t) => (typeof t !== 'string' ? t : t.replace(/\{(\w+)\}/g, (m, k) => {
    if (!(k in vars)) return m;
    if (vars[k] === null || vars[k] === '') { unset.add(k); return UNSET(k); }
    return String(vars[k]);
  }));
  const shots = (manifest?.shots ?? []).map((s) => (s.overlay ? { ...s, overlay: { ...s.overlay, kicker: sub(s.overlay.kicker), headline: sub(s.overlay.headline), tag: sub(s.overlay.tag) } } : s))
    .map((s) => { if (s.overlay) for (const k of ['kicker', 'headline', 'tag']) if (s.overlay[k] === undefined) delete s.overlay[k]; return s; });
  return { manifest: { ...manifest, shots }, unset: [...unset] };
}

// The captions of a silent cut: the section label and the caption of each shot, one cue per shot.
export function overlayCaptionsSrt(shots) {
  const cues = [];
  let t = 0;
  for (const s of shots) {
    const text = [s.overlay?.kicker, s.overlay?.headline].filter(Boolean).join(': ');
    if (text) cues.push(`${cues.length + 1}\n${stamp(t)} --> ${stamp(t + s.seconds)}\n${text}\n`);
    t += s.seconds;
  }
  return cues.join('\n');
}

// The cut: which shots, from which source, for how long, and the problems that stop a final cut.
//   find(names)   the first of the file names that exists, or null
//   duration(p)   the length of a media file in seconds, or null
export function planCut(manifest, { find, duration, draft = false, silent = false, maxSeconds = null }) {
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
      if (voiceSeconds) seconds = Math.max(voiceSeconds + 0.5, s.minSeconds ?? 0);
    } else if (live) {
      path = live;
      seconds = Math.max(duration(live) ?? 0, voiceSeconds ?? 0);
    } else if (draft) {
      source = 'placeholder';
      seconds = Math.max(s.seconds, voiceSeconds ?? 0);
    } else {
      problems.push(`shot ${s.id}: live file missing: ${stem(s.file)} (${LIVE_EXT.join(', ')}) in the footage folder`);
    }
    if (!voice && !draft && !silent) problems.push(`shot ${s.id}: voice file missing: ${voiceStem(s)} (${VOICE_EXT.join(', ')}) in the footage folder`);
    shots.push({ id: s.id, source, path, seconds: Math.round(seconds * 100) / 100, voice, voiceSeconds, rows: s.rows, expected: s.file, ...(s.overlay ? { overlay: s.overlay } : {}), ...(s.reveal ? { reveal: s.reveal } : {}) });
    for (const r of s.reveal ?? []) if (!find([r.file])) problems.push(`shot ${s.id}: reveal image missing: ${r.file} (run node scripts/render-cards.mjs)`);
  }
  const total = Math.round(shots.reduce((a, s) => a + s.seconds, 0) * 100) / 100;
  const limit = maxSeconds ?? manifest.targetSeconds + manifest.marginSeconds;
  if (total > limit) {
    problems.push(`total ${clock(total)} (${total} s) is over the limit ${clock(limit)} (${limit} s): ${shots.map((s) => `${s.id} ${s.seconds} s`).join(', ')}`);
  }
  return { shots, total, limit, problems };
}

// The sentences of a voice text. A sentence ends at one of the marks in `ends` only when a space or
// the end of the text comes next, so a version number such as 2.6.0 or a value such as 1.5 s stays
// in one sentence (review of 12 Dec: the captions of draft 5 split "2.6.0" in three).
export function sentencesOf(text, ends = '.!?') {
  const mark = `[${ends.replace(/[\\\]^-]/g, '\\$&')}]`;
  const re = new RegExp(`[\\s\\S]*?(?:${mark}+(?=\\s|$)|$)`, 'g');
  return (String(text ?? '').match(re) ?? []).map((x) => x.trim()).filter(Boolean);
}

// The read-aloud sheet for the person who records the voice (docs/video/READ-ALOUD.md): each shot of
// the main cut and each optional shot, its time window, and its sentences as plain lines. Made by
// `node scripts/final-cut.mjs --read-aloud`; test/final-cut.test.js checks that the file is current.
export function readAloud(manifest, voices, sources = 'docs/VIDEO-SCRIPT.md and docs/video/shots.json') {
  const lines = [
    `# Read-aloud sheet (made from ${sources})`,
    '',
    'Read each block in its time window, at a calm speed. Stop for a short breath between sentences.',
    'Each block must end before the next time; it may end up to 2 s early. Do not add words: each',
    'sentence is a row of docs/CLAIM-REGISTER.md. Optional shots (marked "only if captured") are read',
    'only when that shot is in the cut; they move the later times by their length.',
    '',
    'Record one file for each shot: voice-01.m4a, voice-02.m4a, ... voice-05a.m4a, voice-10.m4a, in a quiet',
    'room, 20 cm to 30 cm from the microphone. The build sets the level to the target of the manifest.',
    '',
  ];
  let t = 0;
  for (const s of manifest.shots) {
    const span = s.optional ? `only if captured, +${s.seconds} s` : `${clock(t)} to ${clock(t + s.seconds)}, ${s.seconds} s`;
    if (!s.optional) t += s.seconds;
    const words = (voices[s.id] ?? '').split(/\s+/).filter(Boolean).length;
    lines.push(`## Shot ${s.id} (${span}; ${words} words)`, '');
    for (const x of sentencesOf(voices[s.id], '.!?')) lines.push(x, '');
  }
  lines.push(`Main cut: ${clock(t)} (${t} s).`, '');
  return lines.join('\n');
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
// the voice (else of the shot) in proportion to the length of the sentence.
export function captionsSrt(shots, voices) {
  const cues = [];
  let t = 0;
  for (const s of shots) {
    const sentences = sentencesOf(voices[s.id], '.!?;');
    const chars = sentences.reduce((a, x) => a + x.length, 0);
    let at = t;
    for (const x of sentences) {
      const len = (Math.min(s.voiceSeconds ?? s.seconds, s.seconds) * x.length) / chars;
      cues.push(`${cues.length + 1}\n${stamp(at)} --> ${stamp(at + len)}\n${x}\n`);
      at += len;
    }
    t += s.seconds;
  }
  return cues.join('\n');
}

// The audio filter of one shot: the voice set to the loudness target, then padded or cut to the
// length of the shot. With no voice the input is silence and is not changed.
export function audioFilter(seconds, { voice = true, lufs = DEFAULT_LUFS } = {}) {
  const norm = voice ? `loudnorm=I=${lufs}:TP=-1.5:LRA=11,` : '';
  return `[1:a]${norm}aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:${seconds}[a]`;
}

// The times with no voice, from the log of ffmpeg silencedetect, and the longest one. A silence
// that is not closed runs to the end of the file (total).
export function silences(log, total) {
  const out = [];
  let start = null;
  for (const line of String(log).split('\n')) {
    const a = /silence_start: (-?[\d.]+)/.exec(line);
    const b = /silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/.exec(line);
    if (a) start = Math.max(0, Number(a[1]));
    if (b) { out.push({ start: start ?? 0, end: Number(b[1]), seconds: Number(b[2]) }); start = null; }
  }
  if (start !== null && total) out.push({ start, end: total, seconds: Math.round((total - start) * 1000) / 1000 });
  const longest = out.reduce((m, x) => (x.seconds > (m?.seconds ?? -1) ? x : m), null);
  return { all: out, longest };
}

// The mark of a timing draft, a small badge for the top right corner (transparent around it).
export function draftBadgeHtml() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>badge</title><style>
html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:transparent}
div{position:absolute;top:28px;right:28px;font-family:-apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif;font-size:40px;font-weight:900;letter-spacing:4px;color:#ffffff;background:rgba(180,35,24,.88);padding:10px 26px;border-radius:8px}
</style></head><body><div>DRAFT</div></body></html>
`;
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

// The video filter of one shot. Input 0 is the picture; inputs 2, 3, ... are the overlay images
// (the draft badge, the story overlay, the steps of a card, the callouts), put on in that order.
// `overlays` is their number, or a list with, for each, null (the whole shot) or the seconds
// [from, to] in which it shows; such an image fades in and out in 0.3 s (to null: it stays). A card
// can get a slow push-in, and each shot a dip from and to black of fadeSeconds.
export function videoFilter(seconds, { still = false, overlays = 0, pushIn = 0, fade = 0 } = {}) {
  const windows = Array.isArray(overlays) ? overlays : Array(overlays).fill(null);
  const d = Number(seconds);
  const fit = 'scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x202124';
  const frames = Math.max(1, Math.round(d * 30));
  const zoom = still && pushIn > 0
    ? `,scale=3840:2160,zoompan=z='1+${pushIn}*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=30`
    : '';
  let chain = `[0:v]${fit}${zoom},fps=30${still ? '' : `,tpad=stop_mode=clone:stop_duration=${d}`}[b0]`;
  let last = 'b0';
  for (const [i, w] of windows.entries()) {
    let src = `${i + 2}:v`;
    if (w) {
      const [a, b] = w;
      const f = b === null ? 0.3 : Math.min(0.3, (b - a) / 2);
      const out = b === null ? '' : `,fade=t=out:st=${Math.round((b - f) * 1000) / 1000}:d=${f}:alpha=1`;
      chain += `;[${src}]format=rgba,fade=t=in:st=${a}:d=${f}:alpha=1${out}[o${i + 1}]`;
      src = `o${i + 1}`;
    }
    chain += `;[${last}][${src}]overlay=0:0[b${i + 1}]`;
    last = `b${i + 1}`;
  }
  const dip = fade > 0 ? `,fade=t=in:st=0:d=${fade},fade=t=out:st=${Math.max(0, Math.round((d - fade) * 1000) / 1000)}:d=${fade}` : '';
  return `${chain};[${last}]format=yuv420p${dip}[v]`;
}

// The join of the shots with a short cross-fade of `d` seconds at each cut (the story film v3: no dip
// to black). Each shot is held `d` seconds longer on its last frame, and the next shot fades in over
// that time from its own first frame, so every shot still starts at the same time as in a plain join
// and the total length does not change. The audio of the shots is joined with no fade.
export function crossfadeFilter(durations, d) {
  const n = durations.length;
  let chain = durations.map((_, i) => `[${i}:v]tpad=stop_mode=clone:stop_duration=${d},settb=AVTB,fps=30[v${i}]`).join(';');
  let last = 'v0';
  let at = 0;
  for (let i = 1; i < n; i += 1) {
    at += Number(durations[i - 1]);
    chain += `;[${last}][v${i}]xfade=transition=fade:duration=${d}:offset=${Math.round(at * 1000) / 1000}[x${i}]`;
    last = `x${i}`;
  }
  const total = Math.round((at + Number(durations[n - 1])) * 1000) / 1000;
  chain += `;[${last}]trim=duration=${total},format=yuv420p[v]`;
  chain += `;${durations.map((_, i) => `[${i}:a]`).join('')}concat=n=${n}:v=0:a=1[a]`;
  return chain;
}

function segment(shot, file, out, { overlays = [], lufs = DEFAULT_LUFS, pushIn = 0, fade = 0 } = {}) {
  // overlays: [{ file, window }], window null or [from, to] in seconds
  const d = String(shot.seconds);
  const still = shot.source !== 'live';
  const args = ['-y', '-v', 'error'];
  args.push(...(still ? ['-loop', '1', '-framerate', '30', '-t', d, '-i', file] : ['-i', file]));
  args.push(...(shot.voice ? ['-i', shot.voice] : ['-f', 'lavfi', '-t', d, '-i', 'anullsrc=r=48000:cl=stereo']));
  for (const o of overlays) args.push('-loop', '1', '-framerate', '30', '-t', d, '-i', o.file);
  const v = videoFilter(d, { still, overlays: overlays.map((o) => o.window ?? null), pushIn: still ? pushIn : 0, fade });
  const a = audioFilter(d, { voice: Boolean(shot.voice), lufs });
  args.push('-filter_complex', `${v};${a}`, '-map', '[v]', '-map', '[a]', '-t', d,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', out);
  run('ffmpeg', args);
}

function main(args) {
  const draft = args.includes('--draft');
  // --silent: the picture only (the story film of 14 Dec: picture first, voice last). No voice file
  // is needed; the captions are the section label and the caption of each shot.
  const silent = args.includes('--silent');
  const checkOnly = args.includes('--check');
  const opt = (name, dflt) => (args.includes(name) ? resolve(args[args.indexOf(name) + 1]) : dflt);
  const footage = opt('--footage', join(root, 'video-footage'));
  const outDir = opt('--out', join(root, 'video-build'));
  const maxSeconds = maxSecondsFrom(args);

  // --manifest and --script select another cut (the story film: docs/video/story-shots.json and
  // docs/video/STORY-SCRIPT.md); --read-aloud-out is then the path of its read-aloud sheet.
  const rel = (p) => p.slice(root.length).replace(/^\/+/, '');
  const manifestPath = opt('--manifest', join(root, 'docs/video/shots.json'));
  const scriptPath = opt('--script', join(root, 'docs/VIDEO-SCRIPT.md'));
  const vared = applyVars(JSON.parse(readFileSync(manifestPath, 'utf8')));
  const manifest = vared.manifest;
  const voices = scriptVoices(readFileSync(scriptPath, 'utf8'));
  if (args.includes('--read-aloud')) {
    const out = opt('--read-aloud-out', join(root, 'docs/video/READ-ALOUD.md'));
    writeFileSync(out, readAloud(manifest, voices, `${rel(scriptPath)} and ${rel(manifestPath)}`));
    console.log(`Written: ${rel(out)}`);
    return 0;
  }
  const rows = registerRows(readFileSync(join(root, 'docs/CLAIM-REGISTER.md'), 'utf8'));
  const tools = ['ffmpeg', 'ffprobe'].filter((t) => !has(t));
  const problems = checkManifest(manifest, { rows, voices: silent ? null : voices });
  if (vared.unset.length && !draft && !silent) problems.push(`not set in the manifest "vars": ${vared.unset.join(', ')} (a final cut needs every value)`);
  if (tools.length) problems.push(`not found on this machine: ${tools.join(', ')} (the build needs ffmpeg and ffprobe)`);

  const find = (names) => names.map((n) => (n.startsWith('docs/') ? join(root, n) : join(footage, n))).find((p) => existsSync(p)) ?? null;
  const plan = planCut(manifest, { find, duration: tools.length ? () => null : probe, draft, silent, maxSeconds });
  problems.push(...plan.problems);
  if (plan.shots.some((s) => s.overlay) && !existsSync(CHROME)) problems.push(`no Chrome at ${CHROME} for the overlays (set $CHROME)`);
  if (draft && plan.shots.some((s) => s.source === 'placeholder') && !existsSync(CHROME)) problems.push(`no Chrome at ${CHROME} for the placeholder frames (set $CHROME)`);

  console.log(`${draft ? 'Timing draft' : silent ? 'Silent cut' : 'Final cut'}${silent && draft ? ' (silent)' : ''}: ${plan.shots.length} shots, ${clock(plan.total)} (limit ${clock(plan.limit)})`);
  for (const s of plan.shots) console.log(`  ${s.id.padEnd(3)} ${s.source.padEnd(11)} ${String(s.seconds).padStart(6)} s  rows ${s.rows.join(', ')}${s.voice ? '' : '  (no voice)'}`);
  if (problems.length) {
    console.error(`\nThe build stops. ${problems.length} problem(s):`);
    for (const p of problems) console.error(`  - ${p}`);
    return 1;
  }
  if (checkOnly) return 0;

  const kind = draft ? 'draft' : silent ? 'silent' : 'final';
  const work = join(outDir, `${kind}-work`);
  mkdirSync(work, { recursive: true });
  const lufs = manifest.loudnessLufs ?? DEFAULT_LUFS;
  let badge = null;
  if (draft) {
    const html = join(work, 'draft-badge.html');
    badge = join(work, 'draft-badge.png');
    writeFileSync(html, draftBadgeHtml());
    run(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
      '--default-background-color=00000000', '--force-device-scale-factor=1', '--window-size=1920,1080', `--screenshot=${badge}`, html]);
  }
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
    const overlays = badge ? [{ file: badge, window: null }] : [];
    const shoot = (html, png) => run(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
      '--default-background-color=00000000', '--force-device-scale-factor=1', '--window-size=1920,1080', `--screenshot=${png}`, html]);
    for (const r of s.reveal ?? []) overlays.push({ file: join(root, r.file), window: [r.at, null] });
    for (const [k, c] of (s.overlay?.callouts ?? []).entries()) {
      const html = join(work, `callout-${s.id}-${k}.html`);
      const png = join(work, `callout-${s.id}-${k}.png`);
      writeFileSync(html, calloutHtml(c.text, c.place));
      shoot(html, png);
      overlays.push({ file: png, window: [c.from, Math.min(c.to, s.seconds)] });
    }
    if (s.overlay) {
      const head = manifest.headSeconds;
      const parts = head ? [['head', [0, Math.min(head, s.seconds)]], ['tag', null]] : [['all', null]];
      for (const [part, window] of parts) {
        const html = join(work, `overlay-${s.id}-${part}.html`);
        const png = join(work, `overlay-${s.id}-${part}.png`);
        writeFileSync(html, overlayHtml(s.overlay, part, manifest.overlayStyle ?? 'box'));
        run(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
          '--default-background-color=00000000', '--force-device-scale-factor=1', '--window-size=1920,1080', `--screenshot=${png}`, html]);
        overlays.push({ file: png, window });
      }
    }
    const seg = join(work, `seg-${String(i).padStart(2, '0')}.mp4`);
    // --silent: the voice files only set the length of a shot (the same timing as the voiced cut); no audio.
    segment(silent ? { ...s, voice: null } : s, file, seg, { overlays, lufs, pushIn: s.reveal ? 0 : manifest.cardPushIn ?? 0, fade: manifest.crossfadeSeconds ? 0 : manifest.fadeSeconds ?? 0 });
    list.push(`file '${seg.replace(/'/g, "'\\''")}'`);
  }
  writeFileSync(join(work, 'list.txt'), `${list.join('\n')}\n`);
  const srt = join(outDir, draft ? 'draft-captions.srt' : silent ? 'silent-captions.srt' : 'captions.srt');
  writeFileSync(srt, silent ? overlayCaptionsSrt(plan.shots) : captionsSrt(plan.shots, voices));
  writeFileSync(join(outDir, draft ? 'draft-plan.json' : silent ? 'silent-plan.json' : 'cut-plan.json'), `${JSON.stringify({ draft, silent, total: plan.total, shots: plan.shots.map(({ path, voice, ...s }) => s) }, null, 2)}\n`);
  const video = join(outDir, draft ? `draft-${silent ? 'silent-' : ''}timing-NOT-EVIDENCE.mp4` : silent ? 'silent-cut.mp4' : 'final-cut.mp4');
  const cross = manifest.crossfadeSeconds ?? 0;
  if (cross > 0) {
    const segs = plan.shots.map((_, i) => join(work, `seg-${String(i).padStart(2, '0')}.mp4`));
    const joined = join(work, 'joined.mp4');
    run('ffmpeg', ['-y', '-v', 'error', ...segs.flatMap((p) => ['-i', p]), '-filter_complex', crossfadeFilter(plan.shots.map((s) => s.seconds), cross),
      '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', joined]);
    run('ffmpeg', ['-y', '-v', 'error', '-i', joined, '-i', srt,
      '-map', '0', '-map', '1', '-c', 'copy', '-c:s', 'mov_text', '-metadata:s:s:0', 'language=eng', video]);
  } else {
    run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(work, 'list.txt'), '-i', srt,
      '-map', '0', '-map', '1', '-c', 'copy', '-c:s', 'mov_text', '-metadata:s:s:0', 'language=eng', video]);
  }
  const length = probe(video) ?? 0;
  const loud = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', video, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).stderr;
  const lufsOut = [...String(loud).matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)?.[1] ?? '?';
  const quiet = silences(spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', video, '-af', 'silencedetect=noise=-40dB:d=0.3', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).stderr, length);
  console.log(`\nWritten: ${video} (${clock(length)}, ${Math.round(length * 100) / 100} s) and ${srt}`);
  console.log(`Integrated loudness: ${lufsOut} LUFS (target ${lufs}). Longest time with no voice: ${quiet.longest ? `${quiet.longest.seconds} s at ${clock(quiet.longest.start)}` : 'none'}.`);
  return 0;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
