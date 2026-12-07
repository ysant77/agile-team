// The video cards (docs/video/cards/) are made from the text of docs/video/*.md by
// scripts/render-cards.mjs. The committed HTML must equal a fresh build, so a card never shows a
// figure that its text file does not have, and the page loads nothing from outside.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CARDS, cardHtml, cardSource, cardText } from '../scripts/render-cards.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

for (const name of CARDS) {
  test(`card ${name}: the committed HTML equals a build from docs/video/${name}.md`, () => {
    const md = read(`docs/video/${name}.md`);
    assert.equal(read(`docs/video/cards/${name}.html`), cardHtml(cardText(md), cardSource(md)));
  });
  test(`card ${name}: no link, image, script or font from outside`, () => {
    const html = read(`docs/video/cards/${name}.html`);
    assert.doesNotMatch(html, /https?:|<img|<script|<link|url\(|@import/i);
    assert.match(html, /width:1920px;height:1080px/);
  });
}

test('the card text is only the part between the two "---" lines', () => {
  assert.equal(cardText('# head\n\n---\n\n**Title**\n\nLine.\n\n---\n\nSource: x'), '**Title**\n\nLine.');
  assert.throws(() => cardText('no marks'));
});

test('a soft wrap of the source text is a space; a break after a full stop stays', () => {
  const html = cardHtml('**T**\n\nOne line\nwraps here.\nNew line.');
  assert.match(html, /<p>One line wraps here\.<br>New line\.<\/p>/);
});

test('each card has its source line at the bottom', () => {
  for (const name of CARDS) {
    const md = read(`docs/video/${name}.md`);
    const src = cardSource(md);
    assert.match(src, /^Sources?: /, name);
    assert.match(read(`docs/video/cards/${name}.html`), /<footer>Sources?: /, name);
  }
});

test('the verdict words of the end card are three coloured labels', () => {
  const html = read('docs/video/cards/end-card.html');
  assert.match(html, /<span class="label supported">Supported<\/span><span class="label contradicted">Contradicted<\/span><span class="label cannot">Cannot verify<\/span>/);
  assert.doesNotMatch(cardHtml('**T**\n\nSupported · Maybe'), /class="label/);
});

test('one accent colour: the bold words, the top rule and the title bar share it', () => {
  const html = read('docs/video/cards/opening-card.html');
  const colours = new Set(html.match(/#1d4ed8/g));
  assert.equal(colours.size, 1);
  assert.match(html, /strong\{[^}]*color:#1d4ed8/);
});

test('the card texts make no claim of a stop, a prevention, tamper-proofing or a guarantee', () => {
  for (const name of CARDS) {
    const text = cardText(read(`docs/video/${name}.md`));
    assert.doesNotMatch(text, /stopped|prevent|tamper|guarantee|proves|\bsafe\b/i, name);
  }
});

test('the figures card keeps the misses and the qualifications on the screen', () => {
  const text = cardText(read('docs/video/figures-card.md'));
  assert.match(text, /^\{18 of 24\} set 9, by the automated scorer$/m);
  assert.match(text, /^\{19 of 24\} set 9, with one documented hand correction$/m);
  assert.match(text, /^\{4 of 24\} set 9: wrong changes that got Supported \(unsafe\)$/m);
  // The 18 of 30 is a paragraph of its own: it is not set 9 and it is not pooled with it.
  assert.match(text, /\n\n\{18 of 30\} selected green-CI cases in sets 6 to 9 did not get Supported; 12 of 30 did\n\n/);
  assert.match(text, /weak tests, an unsafe output that no test exercises, a criterion changed after the commit/);
  assert.match(text, /several builds, not a pooled rate/);
  assert.match(text, /verifies after the merge/);
  assert.match(text, /does not block a merge/);
});

test('the end card says that people keep the final decision', () => {
  assert.match(cardText(read('docs/video/end-card.md')), /Named checks establish the evidence\. Agents assist the team\. People keep the final decision\./);
});

test('the advice card shows the verdict path, the advice and the research apart, with their labels', () => {
  const html = read('docs/video/cards/advice-card.html');
  assert.match(html, /<div class="row path"><div class="boxes"><span class="box">Named checks<\/span><span class="arrow">→<\/span><span class="box">Verdict<\/span><span class="arrow">→<\/span><span class="box">A person decides<\/span><\/div>/);
  assert.match(html, /<div class="row aside">[^]*PM agent[^]*Team lead agent[^]*Reviewer agent[^]*<p class="caption"><em>advice, not counted in the verdict<\/em><\/p>/);
  assert.match(html, /<span class="box">Autonomous repair team<\/span><\/div><p class="caption"><em>research, not in this release<\/em><\/p>/);
});

test('the figures card shows its four figures as large numerals with labels', () => {
  const html = read('docs/video/cards/figures-card.html');
  const nums = [...html.matchAll(/<span class="num">([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(nums, ['18 of 24', '19 of 24', '4 of 24', '18 of 30']);
  // Set 9 is one row of three; the 18 of 30 is a row of its own.
  assert.match(html, /<div class="stats" style="grid-template-columns:repeat\(3,1fr\)">(?:(?!<\/div><\/div>)[^])*18 of 24/);
  assert.match(html, /<div class="stats" style="grid-template-columns:repeat\(1,1fr\)"><div class="stat"><span class="num">18 of 30</);
  // The notes are large enough to read on a laptop screen (38 px on 1920, 25 px on 1280).
  assert.match(html, /p\.note\{font-size:38px/);
  assert.match(html, /\.num\{font-size:118px/);
});

test('a figure line is "{value} label"; any other paragraph stays text', async () => {
  const { statLine } = await import('../scripts/render-cards.mjs');
  assert.deepEqual(statLine('{18 of 24} set 9'), { value: '18 of 24', label: 'set 9' });
  assert.equal(statLine('18 of 24 set 9'), null);
  assert.equal(statLine('{18 of 24}'), null);
  assert.doesNotMatch(cardHtml('**T**\n\n{1} a\nplain line.'), /class="stats"/);
});

test('a diagram row needs boxes on every part', async () => {
  const { boxRow } = await import('../scripts/render-cards.mjs');
  assert.deepEqual(boxRow('[A] → [B]'), { kind: 'path', boxes: ['A', 'B'] });
  assert.deepEqual(boxRow('[A] · [B]'), { kind: 'aside', boxes: ['A', 'B'] });
  assert.deepEqual(boxRow('[A]'), { kind: 'aside', boxes: ['A'] });
  assert.equal(boxRow('[A] → B'), null);
  assert.equal(boxRow('Supported · Contradicted'), null);
});
