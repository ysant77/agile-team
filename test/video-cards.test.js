// The video cards (docs/video/cards/) are made from the text of docs/video/*.md by
// scripts/render-cards.mjs. The committed HTML must equal a fresh build, so a card never shows a
// figure that its text file does not have, and the page loads nothing from outside.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CARDS, cardHtml, cardText } from '../scripts/render-cards.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

for (const name of CARDS) {
  test(`card ${name}: the committed HTML equals a build from docs/video/${name}.md`, () => {
    assert.equal(read(`docs/video/cards/${name}.html`), cardHtml(cardText(read(`docs/video/${name}.md`))));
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
