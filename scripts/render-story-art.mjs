// The cards and composed illustrations of the story film (14 Dec 2026, docs/video/story-v3-shots.json)
// as 1920x1080 images: docs/video/story/<name>.html and, by a headless browser screenshot,
// docs/video/story/<name>.png. Dark ground, one blue accent, the verdict colours of the panel,
// system fonts, inline SVG only: no logo, no photo, no image from outside, no network use.
// The lower 300 px stay quiet: the caption of each beat is drawn there by scripts/final-cut.mjs.
// No version number is written on any card (the production version is set once, in the manifest).
//   node scripts/render-story-art.mjs            (browser at the default macOS path, or $CHROME)
//   node scripts/render-story-art.mjs --html     (HTML only)

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const out = new URL('../docs/video/story/', import.meta.url);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const C = { bg: '#0b1220', bg2: '#101a2e', ink: '#e8edf5', mute: '#8b98ad', dim: '#4a5872', blue: '#4c8dff', green: '#2fbf7f', red: '#f0625a', amber: '#e5b931', card: '#ffffff', line: '#22314d' };

export function page(body, extraCss = '') {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>story</title><style>
html,body{margin:0;width:1920px;height:1080px;overflow:hidden}
body{background:radial-gradient(1400px 900px at 30% 25%,${C.bg2} 0%,${C.bg} 70%);color:${C.ink};font-family:-apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;position:relative}
.label{font-size:24px;font-weight:700;letter-spacing:5px;text-transform:uppercase;color:${C.blue}}
.big{font-size:150px;font-weight:800;letter-spacing:-5px;line-height:1;color:${C.ink};font-variant-numeric:tabular-nums}
.lede{font-size:52px;font-weight:700;line-height:1.18;letter-spacing:-.5px}
.sub{font-size:32px;line-height:1.4;color:${C.mute}}
.loz{display:inline-block;font-size:30px;font-weight:800;letter-spacing:1px;text-transform:uppercase;padding:9px 20px;border-radius:8px}
.loz.s{background:#dcfff1;color:#164b35}.loz.c{background:#ffeceb;color:#ae2e24}.loz.u{background:#fff7d6;color:#7f5f01}
.mono{font-family:"SF Mono",Menlo,Consolas,monospace}
${extraCss}
</style></head><body>${body}</body></html>
`;
}

// A plain work item, drawn (not a screen): type, a summary bar, the status, the AC line and chips.
function ticket({ x, y, w, status = 'DONE', ac = true, chips = true, scale = 1 }) {
  return `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;transform:scale(${scale});transform-origin:top left;background:${C.card};border-radius:18px;padding:40px 44px;box-shadow:0 30px 80px rgba(0,0,0,.45);color:#17181a">
  <div style="display:flex;align-items:center;gap:16px"><span style="width:30px;height:30px;border-radius:6px;background:#e5493a;display:inline-block"></span><span style="font-size:26px;font-weight:700;color:#44546f">Bug</span>
  <span style="margin-left:auto;font-size:24px;font-weight:800;letter-spacing:1px;background:#dcfff1;color:#164b35;padding:8px 18px;border-radius:6px">${esc(status)}</span></div>
  <div style="height:26px;width:78%;background:#dfe3ea;border-radius:6px;margin:30px 0 14px"></div>
  <div style="height:18px;width:92%;background:#eef0f4;border-radius:5px;margin:0 0 10px"></div>
  <div style="height:18px;width:64%;background:#eef0f4;border-radius:5px;margin:0 0 26px"></div>
  ${ac ? `<div class="mono" style="font-size:24px;background:#f4f5f7;border-radius:8px;padding:14px 18px;color:#2c3e5d">AC1 | statement | test_passes(test_name)</div>` : ''}
  ${chips ? `<div style="display:flex;gap:14px;margin-top:26px"><span style="font-size:24px;font-weight:700;background:#efe6ff;color:#5e4db2;padding:8px 18px;border-radius:999px">PR merged</span><span style="font-size:24px;font-weight:700;background:#dcfff1;color:#164b35;padding:8px 18px;border-radius:999px">CI passed</span></div>` : ''}
</div>`;
}

// 1. Today: a person at a board, bugs moving to Done (composed illustration).
function today() {
  const col = (x, title, n, done) => {
    const cards = Array.from({ length: n }, (_, i) => `<rect x="${x + 18}" y="${250 + i * 92}" width="300" height="74" rx="10" fill="#ffffff"/>
      <rect x="${x + 38}" y="${270 + i * 92}" width="${150 + ((i * 53) % 90)}" height="14" rx="5" fill="#d6dbe4"/>
      <rect x="${x + 38}" y="${296 + i * 92}" width="60" height="12" rx="5" fill="${done ? '#bfe9d3' : '#e3e6ec'}"/>
      ${done ? `<circle cx="${x + 290}" cy="${287 + i * 92}" r="15" fill="${C.green}"/><path d="M${x + 282} ${287 + i * 92} l6 6 l11 -12" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>` : ''}`).join('');
    return `<rect x="${x}" y="180" width="336" height="${90 + Math.max(n, 1) * 92}" rx="14" fill="#eef1f6"/><text x="${x + 20}" y="222" font-size="22" font-weight="700" fill="#44546f" letter-spacing="2">${title}</text>${cards}`;
  };
  return page(`<svg width="1920" height="1080" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
  <defs><radialGradient id="glow" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#2a4a86" stop-opacity=".55"/><stop offset="1" stop-color="#0b1220" stop-opacity="0"/></radialGradient></defs>
  <rect width="1920" height="1080" fill="url(#glow)"/>
  <g transform="translate(470,40)">
    <rect x="-24" y="-24" width="1180" height="700" rx="26" fill="#1b2438"/>
    <rect x="0" y="0" width="1132" height="652" rx="12" fill="#f7f8fa"/>
    <rect x="0" y="0" width="1132" height="120" rx="12" fill="#ffffff"/><rect x="40" y="44" width="260" height="30" rx="8" fill="#dfe3ea"/><rect x="900" y="44" width="190" height="30" rx="15" fill="#e9edf3"/>
    ${col(30, 'TO DO', 2, false)}${col(398, 'IN PROGRESS', 1, false)}${col(766, 'DONE', 4, true)}
    <rect x="530" y="676" width="72" height="90" fill="#1b2438"/><rect x="420" y="760" width="292" height="22" rx="10" fill="#1b2438"/>
  </g>
  <g fill="#05080f">
    <ellipse cx="330" cy="900" rx="250" ry="180"/>
    <rect x="80" y="900" width="500" height="300"/>
    <circle cx="330" cy="640" r="122"/>
    <rect x="288" y="730" width="84" height="90"/>
  </g>
  <path d="M212 590 a122 122 0 0 1 228 -30" stroke="#3a5a99" stroke-width="6" fill="none" opacity=".7"/>
</svg>`);
}

// 5. The reviewer accepts done (composed illustration).
function accept() {
  return page(`${ticket({ x: 360, y: 110, w: 860 })}
  <div style="position:absolute;left:1380px;top:300px;display:flex;flex-direction:column;gap:22px">
    <div style="font-size:34px;font-weight:800;background:${C.blue};color:#fff;padding:22px 38px;border-radius:12px;box-shadow:0 18px 40px rgba(76,141,255,.35)">Accept as done &#10003;</div>
    <div class="sub" style="font-size:28px;margin-top:70px">Merged. Green. Looks done.</div>
  </div>
  <svg style="position:absolute;left:1640px;top:345px" width="60" height="80" viewBox="0 0 24 32"><path d="M2 2 L2 26 L8 20 L12 30 L16 28 L12 18 L20 18 Z" fill="#fff" stroke="#05080f" stroke-width="1.5"/></svg>`);
}

// 6 to 9. The gaps: four questions appear one by one beside the drawn work item.
export const GAPS = ['Does the test fail before the fix?', 'Is the CI report from this commit?', 'Who recorded the criteria?', 'Who signs off a money rule?'];
function gaps(k) {
  const items = GAPS.map((q, i) => `<div style="display:flex;align-items:center;gap:26px;margin:0 0 34px;opacity:${i < k ? (i === k - 1 ? 1 : 0.42) : 0}">
    <span style="flex:none;width:62px;height:62px;border-radius:50%;border:4px solid ${i === k - 1 ? C.amber : C.dim};color:${i === k - 1 ? C.amber : C.mute};font-size:36px;font-weight:800;display:flex;align-items:center;justify-content:center">?</span>
    <span style="font-size:44px;font-weight:700;line-height:1.15;color:${i === k - 1 ? C.ink : C.mute}">${esc(q)}</span></div>`).join('');
  return page(`${ticket({ x: 110, y: 120, w: 760 })}<div style="position:absolute;left:1000px;top:150px;width:830px"><div class="label" style="margin-bottom:40px">Not on the screen</div>${items}</div>`);
}

// 10. The test passes on the broken code too (composed illustration of case U04, row 31).
function broken() {
  const run = (title, sub) => `<div style="flex:1;background:${C.card};color:#17181a;border-radius:18px;padding:40px 44px;box-shadow:0 30px 80px rgba(0,0,0,.45)">
    <div style="font-size:26px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:#44546f">${title}</div>
    <div style="font-size:28px;color:#626f86;margin:8px 0 34px">${sub}</div>
    <div class="mono" style="font-size:28px;background:#f4f5f7;border-radius:8px;padding:16px 20px;color:#2c3e5d">the regression test</div>
    <div style="display:flex;align-items:center;gap:18px;margin-top:30px"><span style="width:56px;height:56px;border-radius:50%;background:${C.green};display:flex;align-items:center;justify-content:center"><svg width="30" height="30" viewBox="0 0 24 24"><path d="M4 12 l5 5 l11 -12" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg></span><span style="font-size:48px;font-weight:800;color:#164b35">passed</span></div></div>`;
  return page(`<div style="position:absolute;left:150px;right:150px;top:110px;display:flex;gap:70px">${run('Old code', 'the broken version, before the fix')}${run('New code', 'after the fix, merged')}</div>
  <div style="position:absolute;left:150px;right:150px;top:600px;display:flex;align-items:center;gap:22px"><span style="width:14px;height:64px;background:${C.red};border-radius:4px"></span><span class="lede" style="font-size:42px">Both pass, so the test does not show the fix.</span></div>`);
}

// 11. Green CI was not sufficient (row 30).
function greenCi() {
  return page(`<div style="position:absolute;left:180px;top:150px;width:1560px">
  <div class="label">Blind sets 6 to 9</div>
  <div style="display:flex;align-items:flex-end;gap:56px;margin-top:30px"><div class="big" style="font-size:240px;color:${C.blue}">30</div>
  <div class="lede" style="padding-bottom:28px">selected cases had green CI,<br>and the right answer was not Supported.</div></div>
  <div class="sub" style="margin-top:40px">Selected cases (wrong or high-stake changes), not a rate over all changes.</div></div>`);
}

// 12. The app arrives (title).
function title() {
  return page(`<div style="position:absolute;left:180px;top:200px;width:1560px">
  <div class="label">A Forge app for Jira</div>
  <div style="font-size:150px;font-weight:800;letter-spacing:-5px;line-height:1;margin-top:26px">Agile team verifier</div>
  <div class="lede" style="color:${C.mute};font-weight:600;margin-top:40px">A done claim, checked against the evidence.</div>
  <div style="margin-top:56px;display:flex;gap:22px"><span class="loz s">Supported</span><span class="loz c">Contradicted</span><span class="loz u">Cannot verify</span></div></div>`);
}

// 28. The loop, drawn in six steps: claim, evidence, named checks, verdict and the person, the
// agents beside the path, the audit chain.
function loop(step) {
  const show = (n) => (step >= n ? 1 : 0);
  const box = (x, y, w, h, head, body, accent = C.blue) => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="#ffffff"/><rect x="${x}" y="${y}" width="10" height="${h}" rx="5" fill="${accent}"/>
    <text x="${x + 34}" y="${y + 50}" font-size="30" font-weight="800" fill="#17181a">${head}</text>${body.map((l, i) => `<text x="${x + 34}" y="${y + 92 + i * 34}" font-size="23" fill="#44546f">${esc(l)}</text>`).join('')}</g>`;
  const arrow = (x1, x2, y) => `<path d="M${x1} ${y} H${x2 - 14}" stroke="${C.blue}" stroke-width="5"/><path d="M${x2 - 18} ${y - 12} L${x2} ${y} L${x2 - 18} ${y + 12} Z" fill="${C.blue}"/>`;
  const y = 330;
  const g = (n, body) => `<g opacity="${show(n)}">${body}</g>`;
  const path = `
    ${g(1, box(70, y, 270, 190, 'Claim', ['claim: done', 'on the work item']))}
    ${g(2, arrow(340, 400, y + 95) + box(400, y, 430, 190, 'Evidence', ['test runs on base and head', 'CI report on the right commit', 'PR link, criteria, sign-off']))}
    ${g(3, arrow(830, 890, y + 95) + box(890, y, 300, 190, 'Named checks', ['each with its result', 'and its reason']))}
    ${g(4, `${arrow(1190, 1250, y + 95)}
    <g><rect x="1250" y="${y}" width="290" height="190" rx="18" fill="#ffffff"/><rect x="1250" y="${y}" width="10" height="190" rx="5" fill="${C.blue}"/><text x="1284" y="${y + 50}" font-size="30" font-weight="800" fill="#17181a">Verdict</text>
      <rect x="1284" y="${y + 70}" width="190" height="30" rx="6" fill="#dcfff1"/><text x="1296" y="${y + 92}" font-size="19" font-weight="800" fill="#164b35">SUPPORTED</text>
      <rect x="1284" y="${y + 108}" width="210" height="30" rx="6" fill="#ffeceb"/><text x="1296" y="${y + 130}" font-size="19" font-weight="800" fill="#ae2e24">CONTRADICTED</text>
      <rect x="1284" y="${y + 146}" width="210" height="30" rx="6" fill="#fff7d6"/><text x="1296" y="${y + 168}" font-size="19" font-weight="800" fill="#7f5f01">CANNOT VERIFY</text></g>
    ${arrow(1540, 1600, y + 95)}
    <g><rect x="1600" y="${y}" width="250" height="190" rx="18" fill="${C.blue}"/><text x="1634" y="${y + 60}" font-size="32" font-weight="800" fill="#ffffff">A person</text><text x="1634" y="${y + 100}" font-size="32" font-weight="800" fill="#ffffff">decides</text><text x="1634" y="${y + 146}" font-size="22" fill="#dbe7ff">merge or close</text></g>`)}`;
  const agents = `<g opacity="${show(5)}">
    <rect x="890" y="70" width="960" height="150" rx="18" fill="none" stroke="${C.mute}" stroke-width="3" stroke-dasharray="12 10"/>
    <text x="924" y="118" font-size="26" font-weight="800" fill="${C.ink}">Rovo agents assist</text>
    <text x="924" y="160" font-size="23" fill="${C.mute}">Agile PM: drafts a ticket a pipeline can check</text>
    <text x="924" y="194" font-size="23" fill="${C.mute}">Agile Code Reviewer: advice · Agile Team Lead: an opinion when PRs compete</text>
    <path d="M1725 220 V${y - 8}" stroke="${C.mute}" stroke-width="4" stroke-dasharray="10 9"/><path d="M1713 ${y - 22} L1725 ${y - 4} L1737 ${y - 22} Z" fill="${C.mute}"/>
    <rect x="1540" y="252" width="160" height="44" rx="22" fill="#2a1d14"/><text x="1557" y="281" font-size="20" font-weight="700" fill="${C.amber}">not counted</text>
    <path d="M1040 220 V${y - 8}" stroke="${C.dim}" stroke-width="4" stroke-dasharray="4 10"/><rect x="1004" y="256" width="72" height="40" rx="20" fill="${C.bg}" stroke="${C.dim}" stroke-width="3"/><path d="M1026 268 l28 16 M1054 268 l-28 16" stroke="${C.red}" stroke-width="4"/>
  </g>`;
  const chain = `<g opacity="${show(6)}">
    <path d="M1725 ${y + 190} V${y + 250} H205 V${y + 204}" stroke="${C.blue}" stroke-width="4" fill="none" stroke-dasharray="2 0"/><path d="M193 ${y + 218} L205 ${y + 198} L217 ${y + 218} Z" fill="${C.blue}"/>
    <text x="770" y="${y + 226}" font-size="23" font-weight="700" fill="${C.blue}">fix the change or the test, then claim again</text>
    ${Array.from({ length: 9 }, (_, i) => `<rect x="${250 + i * 150}" y="${y + 300}" width="112" height="56" rx="10" fill="#15213a" stroke="#3b5aa0" stroke-width="3"/><text x="${280 + i * 150}" y="${y + 336}" font-size="19" fill="#9fb4d8">event</text>${i < 8 ? `<path d="M${362 + i * 150} ${y + 328} H${400 + i * 150}" stroke="#3b5aa0" stroke-width="4"/>` : ''}`).join('')}
    <text x="250" y="${y + 410}" font-size="25" fill="${C.mute}">Every verdict, approval, link and sign-off is an event in a hash chain that the monitor page checks.</text>
  </g>`;
  return page(`<svg width="1920" height="1080" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg" font-family="-apple-system,Helvetica Neue,Arial,sans-serif">
  <text x="70" y="140" font-size="24" font-weight="700" letter-spacing="5" fill="${C.blue}">THE LOOP</text>
  <text x="70" y="200" font-size="44" font-weight="800" fill="${C.ink}">Code checks. People decide.</text>
  ${path}${agents}${chain}</svg>`);
}

// 29. Weak tests can still pass (row 7).
function weak() {
  const li = (t) => `<div style="display:flex;gap:22px;align-items:baseline;margin:0 0 22px"><span style="width:16px;height:16px;border-radius:4px;background:${C.amber};flex:none;transform:translateY(-6px)"></span><span style="font-size:40px;line-height:1.25">${esc(t)}</span></div>`;
  return page(`<div style="position:absolute;left:180px;top:120px;width:1560px">
  <div class="label">A measured limit</div>
  <div class="lede" style="font-size:72px;margin:26px 0 44px">Weak tests still pass: a test that</div>
  ${li('checks only part of the criterion,')}${li('computes its expected value with the code it tests,')}${li('or expects a wrong value.')}
  <div class="sub" style="margin-top:30px;font-size:36px">The app does not read the text of the criteria.</div></div>`);
}

// 30a and 30b. Blind set 9 (rows 22, 34, 24): two beats, one fact each.
function set9() {
  return page(`<div style="position:absolute;left:180px;top:150px;width:1560px">
  <div class="label">Blind set 9 · 24 cases</div>
  <div style="display:flex;align-items:flex-end;gap:56px;margin-top:30px"><div class="big" style="font-size:240px;color:${C.blue}">19<span style="font-size:120px;color:${C.mute};letter-spacing:-2px"> of 24</span></div>
  <div class="lede" style="padding-bottom:30px">right,<br>each with the reason</div></div>
  <div class="sub" style="margin-top:40px">18 of 24 by the automated scorer; 19 with one documented hand correction.</div></div>`);
}
function unsafe() {
  return page(`<div style="position:absolute;left:180px;top:150px;width:1560px">
  <div class="label">Blind set 9 · 24 cases</div>
  <div style="display:flex;align-items:flex-end;gap:56px;margin-top:30px"><div class="big" style="font-size:240px;color:${C.red}">4</div>
  <div class="lede" style="padding-bottom:30px">wrong changes<br>were Supported.</div></div>
  <div class="sub" style="margin-top:40px">The app checks after the merge and does not block a merge.</div></div>`);
}

// 31. The closing question. 32. The end card (row 33).
function question() {
  return page(`<div style="position:absolute;inset:0 0 260px 0;display:flex;align-items:center;justify-content:center"><div style="font-size:150px;font-weight:800;letter-spacing:-5px">Is done really done?</div></div>`);
}
// The end card shows its three lines one after another (step 1 to 3), in time with the voice.
function end(step = 3) {
  const o = (n) => `opacity:${step >= n ? 1 : 0}`;
  return page(`<div style="position:absolute;left:180px;top:170px;width:1560px">
  <div class="label">Agile team verifier</div>
  <div style="font-size:86px;font-weight:800;letter-spacing:-2px;line-height:1.12;margin-top:30px">Named checks establish the evidence.<br><span style="color:${C.mute};${o(2)}">Agents assist the team.</span><br><span style="color:${C.blue};${o(3)}">People keep the final decision.</span></div>
  <div class="sub" style="margin-top:50px">Install link and demo cases: in the entry.</div></div>`);
}

export const ART = {
  'today': today, 'accept': accept, 'gaps-1': () => gaps(1), 'gaps-2': () => gaps(2), 'gaps-3': () => gaps(3), 'gaps-4': () => gaps(4),
  'broken': broken, 'green-ci': greenCi, 'title': title, ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((k) => [`loop-${k}`, () => loop(k)])),
  'weak': weak, 'set9': set9, 'unsafe': unsafe, 'question': question, 'end': () => end(3), 'end-1': () => end(1), 'end-2': () => end(2),
};

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  mkdirSync(out, { recursive: true });
  const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  for (const [name, make] of Object.entries(ART)) {
    if (only.length && !only.includes(name)) continue;
    const htmlFile = new URL(`${name}.html`, out);
    writeFileSync(htmlFile, make());
    if (process.argv.includes('--html') || !existsSync(CHROME)) { console.log(`${name}.html`); continue; }
    const png = fileURLToPath(new URL(`${name}.png`, out));
    const r = spawnSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
      '--force-device-scale-factor=1', '--window-size=1920,1080', `--screenshot=${png}`, fileURLToPath(htmlFile)], { encoding: 'utf8', timeout: 60000 });
    console.log(name, r.status === 0 && existsSync(png) ? 'png written' : `png failed: ${r.status} ${r.stderr?.slice(0, 300)}`);
  }
}
