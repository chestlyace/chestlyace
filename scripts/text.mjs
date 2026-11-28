import { readFileSync } from 'node:fs';
import opentype from 'opentype.js';

const FONT_FILES = {
  display: 'BebasNeue-Regular.ttf',
  mono: 'JetBrainsMono-Medium.ttf',
  body: 'Inter-Regular.ttf',
  bodyMedium: 'Inter-Medium.ttf',
};

const GLYPH_UNITS = 1000;

export function loadFonts() {
  const fonts = {};
  for (const [key, file] of Object.entries(FONT_FILES)) {
    const buf = readFileSync(new URL(`../fonts/${file}`, import.meta.url));
    const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    if (key.startsWith('body')) delete font.tables.gsub;
    font.key = key;
    fonts[key] = font;
  }
  return fonts;
}

const spacing = (size, tracking) => ({ letterSpacing: tracking / size });

export function measure(font, text, size, tracking = 0) {
  if (!text) return 0;
  return font.getAdvanceWidth(text, size, spacing(size, tracking)) - tracking;
}

export function wrap(font, text, size, maxWidth, tracking = 0) {
  const lines = [];
  let line = '';
  for (const word of text.trim().split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(font, next, size, tracking) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function createCanvas() {
  const glyphs = new Map();
  const r = (n) => Math.round(n * 10) / 10;

  function text(font, str, { x, y, size, tracking = 0, anchor = 'start', fill, stroke, strokeWidth, opacity }) {
    const width = measure(font, str, size, tracking);
    const left = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
    const scale = size / GLYPH_UNITS;
    const uses = [];
    font.forEachGlyph(str, left, y, size, spacing(size, tracking), (glyph, gx, gy) => {
      if (!glyph.path?.commands?.length) return;
      const id = `${font.key[0]}${font.key.length}${glyph.index}`;
      if (!glyphs.has(id)) glyphs.set(id, glyph.getPath(0, 0, GLYPH_UNITS).toPathData(0));
      uses.push(`<use href="#${id}" transform="translate(${r(gx)} ${r(gy)}) scale(${scale})"/>`);
    });
    const attrs = [
      `fill="${fill ?? 'none'}"`,
      stroke && `stroke="${stroke}"`,
      strokeWidth && `stroke-width="${r(strokeWidth / scale)}"`,
      opacity && `opacity="${opacity}"`,
    ].filter(Boolean).join(' ');
    return `<g ${attrs}>${uses.join('')}</g>`;
  }

  function defs() {
    return [...glyphs].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join('');
  }

  return { text, defs };
}
