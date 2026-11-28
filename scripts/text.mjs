import { readFileSync } from 'node:fs';
import opentype from 'opentype.js';

const FONT_FILES = {
  display: 'BebasNeue-Regular.ttf',
  mono: 'JetBrainsMono-Medium.ttf',
  body: 'Inter-Regular.ttf',
  bodyMedium: 'Inter-Medium.ttf',
};

export function loadFonts() {
  const fonts = {};
  for (const [key, file] of Object.entries(FONT_FILES)) {
    const buf = readFileSync(new URL(`../fonts/${file}`, import.meta.url));
    fonts[key] = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    if (key.startsWith('body')) delete fonts[key].tables.gsub;
  }
  return fonts;
}

const spacing = (size, tracking) => ({ letterSpacing: tracking / size });

export function measure(font, text, size, tracking = 0) {
  if (!text) return 0;
  return font.getAdvanceWidth(text, size, spacing(size, tracking)) - tracking;
}

export function textPath(font, text, { x, y, size, tracking = 0, anchor = 'start', fill, stroke, strokeWidth, opacity }) {
  const width = measure(font, text, size, tracking);
  const left = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
  const d = font.getPath(text, left, y, size, spacing(size, tracking)).toPathData(1);
  const attrs = [
    fill ? `fill="${fill}"` : 'fill="none"',
    stroke && `stroke="${stroke}"`,
    strokeWidth && `stroke-width="${strokeWidth}"`,
    opacity && `opacity="${opacity}"`,
  ].filter(Boolean).join(' ');
  return `<path d="${d}" ${attrs}/>`;
}

export function wrap(font, text, size, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of text.trim().split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(font, next, size) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}
