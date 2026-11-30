// The three video cards as 1920x1080 images, made from the text of docs/video/*.md (the part
// between the two "---" lines). Dark text on a light ground, system fonts only, no logo and no
// image from outside. It writes docs/video/cards/<name>.html and, when a Chrome or Chromium
// browser is found, docs/video/cards/<name>.png by a headless screenshot.
//   node scripts/render-cards.mjs            (browser at the default macOS path, or $CHROME)
//   node scripts/render-cards.mjs --html     (HTML only)
// The browser runs with no network use: the page has no link to any other file.

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const CARDS = ['opening-card', 'figures-card', 'end-card'];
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

// Paragraphs (blank line apart; lines of one paragraph keep their breaks), tables of "|" lines.
// A paragraph that is all bold is the title; one that is all italic is a note in smaller type.
export function cardHtml(text) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  let first = true;
  const body = blocks.map((b) => {
    const raw = b.split('\n');
    if (raw.every((l) => l.trim().startsWith('|'))) {
      const rows = raw.filter((l) => !/^\|\s*-/.test(l.trim())).map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
      const [head, ...rest] = rows;
      return `<table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rest.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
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
    const allItalic = lines.every((l) => /^\*[^*].*\*$/.test(l));
    const html = lines.map(inline).join('<br>');
    first = false;
    return `<p${allItalic ? ' class="note"' : ''}>${html}</p>`;
  }).join('\n');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>card</title><style>
html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:#f6f5f1;color:#17181a}
body{font-family:-apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif;display:flex;flex-direction:column;justify-content:center;padding:0 150px;box-sizing:border-box}
h1{font-size:84px;line-height:1.1;margin:0 0 48px;font-weight:700;letter-spacing:-1px}
h1 + p, p{font-size:44px;line-height:1.35;margin:0 0 34px}
strong{font-weight:700}
p.sub{font-size:34px;color:#3d4045;margin:-28px 0 44px}
p.note{font-size:32px;color:#3d4045;margin:0 0 14px}
table{border-collapse:collapse;font-size:34px;margin:0 0 40px;font-variant-numeric:tabular-nums}
th,td{padding:12px 34px 12px 0;text-align:left;border-bottom:2px solid #c9c7bf}
th{font-size:28px;color:#3d4045;font-weight:600}
</style></head><body>
${body}
</body></html>
`;
}

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  mkdirSync(out, { recursive: true });
  for (const name of CARDS) {
    const html = cardHtml(cardText(readFileSync(new URL(`${name}.md`, dir), 'utf8')));
    const htmlFile = new URL(`${name}.html`, out);
    writeFileSync(htmlFile, html);
    if (process.argv.includes('--html') || !existsSync(CHROME)) { console.log(`${name}.html`); continue; }
    const png = fileURLToPath(new URL(`${name}.png`, out));
    const r = spawnSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
      '--force-device-scale-factor=1', '--window-size=1920,1080', `--screenshot=${png}`, fileURLToPath(htmlFile)], { encoding: 'utf8', timeout: 60000 });
    console.log(name, r.status === 0 && existsSync(png) ? 'png written' : `png failed: ${r.status} ${r.stderr?.slice(0, 300)}`);
  }
}
