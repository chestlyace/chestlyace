import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCanvas, loadFonts, measure, wrap } from '../scripts/text.mjs';

const fonts = loadFonts();

test('wrap keeps every line inside the width', () => {
  const long = 'Reckot runs your whole event in one place: the page, tickets, Mobile Money and card payments, check-in, promotion and payouts. '.repeat(4);
  const lines = wrap(fonts.body, long, 18, 500);
  assert.ok(lines.length > 3);
  for (const line of lines) assert.ok(measure(fonts.body, line, 18) <= 500, line);
  assert.equal(lines.join(' '), long.trim().replace(/\s+/g, ' '));
});

test('canvas draws each glyph once and reuses it', () => {
  const canvas = createCanvas();
  const g = canvas.text(fonts.display, 'ENGINEER', { x: 10, y: 100, size: 96, fill: '#fff' });
  assert.match(g, /^<g fill="#fff">/);
  assert.equal((g.match(/<use /g) ?? []).length, 8);
  assert.doesNotMatch(g, /NaN/);
  const defs = canvas.defs();
  assert.equal((defs.match(/<path id=/g) ?? []).length, 5);
  assert.doesNotMatch(defs, /NaN/);
});

test('anchor middle centres the text on x', () => {
  const canvas = createCanvas();
  const w = measure(fonts.mono, 'ABOUT', 14, 2);
  const g = canvas.text(fonts.mono, 'ABOUT', { x: 500, y: 20, size: 14, tracking: 2, anchor: 'middle' });
  const firstX = Number(g.match(/translate\(([\d.-]+)/)[1]);
  assert.ok(Math.abs(firstX - (500 - w / 2)) < 0.2, String(firstX));
});

test('spaces produce no glyph reference', () => {
  const canvas = createCanvas();
  const g = canvas.text(fonts.body, 'a b', { x: 0, y: 0, size: 10 });
  assert.equal((g.match(/<use /g) ?? []).length, 2);
});
