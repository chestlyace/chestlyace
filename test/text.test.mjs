import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadFonts, measure, textPath, wrap } from '../scripts/text.mjs';

const fonts = loadFonts();

test('wrap keeps every line inside the width', () => {
  const long = 'Reckot runs your whole event in one place: the page, tickets, Mobile Money and card payments, check-in, promotion and payouts. '.repeat(4);
  const lines = wrap(fonts.body, long, 18, 500);
  assert.ok(lines.length > 3);
  for (const line of lines) assert.ok(measure(fonts.body, line, 18) <= 500, line);
  assert.equal(lines.join(' '), long.trim().replace(/\s+/g, ' '));
});

test('textPath returns a filled path with no NaN', () => {
  const p = textPath(fonts.display, 'SOFTWARE', { x: 10, y: 100, size: 96, fill: '#fff' });
  assert.match(p, /^<path d="M/);
  assert.doesNotMatch(p, /NaN/);
  assert.match(p, /fill="#fff"/);
});

test('anchor middle centres the text on x', () => {
  const w = measure(fonts.mono, 'ABOUT', 14, 2);
  const start = textPath(fonts.mono, 'ABOUT', { x: 500, y: 20, size: 14, tracking: 2, anchor: 'middle' });
  const firstX = Number(start.match(/d="M([\d.-]+)/)[1]);
  assert.ok(firstX >= 500 - w / 2 - 1 && firstX < 500, String(firstX));
});
