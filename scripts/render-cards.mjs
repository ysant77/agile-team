// The video cards as 1920x1080 images, made from the text of docs/video/*.md (the part
// between the two "---" lines), with the source line of the text file at the bottom. Dark text on
// a light ground, one accent colour for the key figures (the bold words), the verdict words as
// coloured labels like the panel lozenges, system fonts only, no logo and no image from outside. It writes docs/video/cards/<name>.html and, when a Chrome or Chromium
// browser is found, docs/video/cards/<name>.png by a headless screenshot.
//   node scripts/render-cards.mjs            (browser at the default macOS path, or $CHROME)
//   node scripts/render-cards.mjs --html     (HTML only)
// The browser runs with no network use: the page has no link to any other file.

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const CARDS = ['opening-card', 'figures-card', 'advice-card', 'end-card', 'pain-card', 'how-card', 'try-card'];
// Cards whose diagram rows are steps that the film shows one after another: <name>-step<k>.png
// shows rows 1 to k (the later rows are hidden but keep their place, so the layout does not move).
export const STEP_CARDS = { 'how-card': 3 };
const dir = new URL('../docs/video/', import.meta.url);
const out = new URL('../docs/video/cards/', import.meta.url);

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/`(.+?)`/g, '$1');

// The card text: the lines between the first two lines that are only "---".
export function cardText(md) {
  const lines = md.split('\n');
  const marks = lines.map((l, i) => (l.trim() === '---' ? i : -1)).filter((i) => i >= 0);
  if (marks.length < 2) throw new Error('a card needs two "---" lines');
  return lines.slice(marks[0] + 1, marks[1]).join('\n').trim();
}

// The source line: the paragraph after the second "---" that starts with "Source:" or "Sources:".
export function cardSource(md) {
  const lines = md.split('\n');
  const marks = lines.map((l, i) => (l.trim() === '---' ? i : -1)).filter((i) => i >= 0);
  const rest = lines.slice(marks[1] + 1).join('\n').split(/\n\s*\n/).map((b) => b.trim());
  const src = rest.find((b) => /^Sources?:/.test(b));
  return src ? src.replace(/\s*\n\s*/g, ' ') : null;
}

// The three verdict words, as the panel shows them (Lozenge appearance success, removed, moved).
export const VERDICT_LABELS = { Supported: 'supported', Contradicted: 'contradicted', 'Cannot verify': 'cannot' };
const verdictRow = (line) => {
  const words = line.split('·').map((w) => w.trim());
  return words.length > 1 && words.every((w) => VERDICT_LABELS[w]) ? words : null;
};

// A diagram row: boxes "[...]" joined by "→" (the verdict path: solid boxes and arrows) or by "·"
// (boxes beside the path: dashed). A single box is a box beside the path. The other lines of the
// paragraph are the caption of the row. Returns null for any other line.
const BOX = /^\[([^\]]+)\]$/;
export function boxRow(line) {
  for (const [sep, kind] of [['→', 'path'], ['·', 'aside']]) {
    const parts = line.split(sep).map((w) => w.trim());
    if (parts.every((p) => BOX.test(p)) && (parts.length > 1 || kind === 'aside')) return { kind, boxes: parts.map((p) => BOX.exec(p)[1]) };
  }
  return null;
}

// A figure line: "{18 of 24} label". A paragraph of figure lines is a grid of large numerals, each
// with its short label under it. Returns null for any other line.
export function statLine(line) {
  const m = /^\{([^}]+)\}\s+(\S.*)$/.exec(line);
  return m ? { value: m[1].trim(), label: m[2].trim() } : null;
}

// Paragraphs (blank line apart; lines of one paragraph keep their breaks), tables of "|" lines.
// A paragraph that is all bold is the title; one that is all italic is a note in smaller type.
export function cardHtml(text, source = null, { shownRows = null } = {}) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  let first = true;
  const body = blocks.map((b) => {
    const raw = b.split('\n');
    if (raw.every((l) => l.trim().startsWith('|'))) {
      const rows = raw.filter((l) => !/^\|\s*-/.test(l.trim())).map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
      const [head, ...rest] = rows;
      return `<table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rest.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    }
    const stats = raw.map((l) => statLine(l.trim()));
    if (stats.every(Boolean)) {
      first = false;
      return `<div class="stats" style="grid-template-columns:repeat(${stats.length},1fr)">${stats.map((s) => `<div class="stat"><span class="num">${inline(s.value)}</span><span class="what">${inline(s.label)}</span></div>`).join('')}</div>`;
    }
    const row = boxRow(raw[0].trim());
    if (row) {
      first = false;
      const join = row.kind === 'path' ? '<span class="arrow">→</span>' : '';
      const caption = raw.slice(1).map((l) => l.trim()).filter(Boolean).join(' ');
      return `<div class="row ${row.kind}"><div class="boxes">${row.boxes.map((b) => `<span class="box">${inline(b)}</span>`).join(join)}</div>${caption ? `<p class="caption">${inline(caption)}</p>` : ''}</div>`;
    }
    // A line break after a full stop, a question mark or a closing "*" is kept; any other break is
    // a soft wrap of the source text and becomes a space.
    const lines = [];
    for (const l of raw.map((x) => x.trim())) {
      if (lines.length && !/[.?!:)*]$/.test(lines[lines.length - 1])) lines[lines.length - 1] += ` ${l}`;
      else lines.push(l);
    }
    const title = lines.length === 1 ? /^\*\*([^*]+)\*\*\s*(\(.*\))?$/.exec(lines[0]) : null;
    if (title && first) {
      first = false;
      return `<h1>${inline(title[1])}</h1>${title[2] ? `<p class="sub">${inline(title[2])}</p>` : ''}`;
    }
    const verdicts = lines.length === 1 ? verdictRow(lines[0]) : null;
    if (verdicts) {
      first = false;
      return `<p class="labels">${verdicts.map((w) => `<span class="label ${VERDICT_LABELS[w]}">${esc(w)}</span>`).join('')}</p>`;
    }
    const allItalic = lines.every((l) => /^\*[^*].*\*$/.test(l));
    const html = lines.map(inline).join('<br>');
    first = false;
    return `<p${allItalic ? ' class="note"' : ''}>${html}</p>`;
  }).join('\n');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>card</title><style>
html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:#f6f5f1;color:#17181a}
body{font-family:-apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif;position:relative;box-sizing:border-box;padding:0 150px 110px;display:flex;flex-direction:column;justify-content:center;border-top:14px solid #1d4ed8}
main{}
h1{font-size:96px;line-height:1.05;margin:0 0 44px;font-weight:800;letter-spacing:-2px;padding-left:36px;border-left:12px solid #1d4ed8;margin-left:-48px}
p{font-size:42px;line-height:1.36;margin:0 0 30px;color:#26282c}
strong{font-weight:700;color:#1d4ed8}
p.sub{font-size:32px;color:#5b5f66;margin:-24px 0 48px}
p.note{font-size:38px;color:#3f4349;margin:0 0 12px;font-style:italic}
p.note em{font-style:italic}
table{border-collapse:collapse;font-size:34px;margin:0 0 36px;font-variant-numeric:tabular-nums}
th,td{padding:11px 56px 11px 0;text-align:left;border-bottom:2px solid #d9d6cc}
th{font-size:26px;color:#5b5f66;font-weight:600;white-space:nowrap}
p.labels{display:flex;gap:28px;margin:8px 0 48px}
.label{display:inline-block;font-size:40px;font-weight:800;text-transform:uppercase;letter-spacing:1px;padding:10px 26px;border-radius:8px}
.label.supported{background:#dcfff1;color:#164b35}
.label.contradicted{background:#ffeceb;color:#ae2e24}
.label.cannot{background:#fff7d6;color:#7f5f01}
div.stats{display:grid;gap:34px 80px;margin:0 0 44px}
.stat{display:flex;flex-direction:column}
.num{font-size:118px;line-height:1;font-weight:800;letter-spacing:-3px;color:#1d4ed8;font-variant-numeric:tabular-nums}
.what{font-size:36px;line-height:1.25;color:#3f4349;margin-top:10px}
div.row{margin:0 0 40px}
div.boxes{display:flex;align-items:center;gap:22px;flex-wrap:wrap}
.box{display:inline-block;font-size:38px;font-weight:700;padding:18px 34px;border-radius:12px}
.row.path .box{border:4px solid #1d4ed8;color:#17181a;background:#ffffff}
.row.aside .box{border:4px dashed #8a8e95;color:#3f4349;background:transparent;font-weight:600}
.arrow{font-size:48px;color:#1d4ed8;font-weight:700}
p.caption{font-size:32px;color:#5b5f66;margin:14px 0 0;font-style:italic}
footer{position:absolute;left:150px;right:150px;bottom:48px;font-size:22px;color:#7a7e85;border-top:2px solid #d9d6cc;padding-top:18px}
${shownRows ? `div.row:nth-of-type(n+${shownRows + 1}){visibility:hidden}\n` : ''}</style></head><body>
<main>
${body}
</main>
${source ? `<footer>${inline(source)}</footer>\n` : ''}</body></html>
`;
}

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  mkdirSync(out, { recursive: true });
  const jobs = CARDS.flatMap((name) => [[name, name, null],
    ...Array.from({ length: (STEP_CARDS[name] ?? 1) - 1 }, (_, i) => [name, `${name}-step${i + 1}`, i + 1])]);
  for (const [card, name, shownRows] of jobs) {
    const md = readFileSync(new URL(`${card}.md`, dir), 'utf8');
    const html = cardHtml(cardText(md), cardSource(md), { shownRows });
    const htmlFile = new URL(`${name}.html`, out);
    writeFileSync(htmlFile, html);
    if (process.argv.includes('--html') || !existsSync(CHROME)) { console.log(`${name}.html`); continue; }
    const png = fileURLToPath(new URL(`${name}.png`, out));
    const r = spawnSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
      '--force-device-scale-factor=1', '--window-size=1920,1080', `--screenshot=${png}`, fileURLToPath(htmlFile)], { encoding: 'utf8', timeout: 60000 });
    console.log(name, r.status === 0 && existsSync(png) ? 'png written' : `png failed: ${r.status} ${r.stderr?.slice(0, 300)}`);
  }
}
