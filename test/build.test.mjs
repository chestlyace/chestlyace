import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { loadFonts } from '../scripts/text.mjs';

const root = new URL('../', import.meta.url);
const dir = new URL('assets/', root);
let files;

before(() => {
  execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: root });
  files = readdirSync(dir).filter((f) => f.endsWith('.svg'));
});

const read = (f) => readFileSync(new URL(f, dir), 'utf8');

test('images draw text as shapes and load nothing from outside', () => {
  for (const f of files) {
    const s = read(f).replace(/href="data:[^"]+"/g, 'href="data:"');
    assert.doesNotMatch(s, /<text[\s>]/, f);
    assert.doesNotMatch(s, /<image[^>]+href="http/, f);
    assert.doesNotMatch(s, /NaN|undefined/, f);
  }
});

test('every dark image has a light twin and light ones never use dark-theme text colour', () => {
  for (const f of files.filter((f) => f.endsWith('-dark.svg'))) {
    const light = f.replace('-dark.svg', '-light.svg');
    assert.ok(files.includes(light), light);
    assert.doesNotMatch(read(light), /#f5f5f7/i, light);
  }
});

test('README only points at images that exist', () => {
  const readme = readFileSync(new URL('README.md', root), 'utf8');
  const refs = [...readme.matchAll(/(?:src|srcset)="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(refs.length >= 20);
  for (const ref of refs) assert.ok(existsSync(new URL(ref, root)), ref);
  assert.doesNotMatch(readme, /github-readme-stats|capsule-render|readme-typing-svg|shields\.io/);
});

test('all images together stay under 1 MB', () => {
  const total = files.reduce((sum, f) => sum + statSync(new URL(f, dir)).size, 0);
  assert.ok(total < 1024 * 1024, `${Math.round(total / 1024)} KB`);
});

test('every character in the copy exists in the font that draws it', () => {
  const fonts = loadFonts();
  const content = readFileSync(new URL('content.json', root), 'utf8');
  const copy = [...new Set(content.replace(/[\\"{}[\],:\n]/g, ''))];
  const extras = { display: ['·'], mono: ['—', '·', '→', '↗'], body: [], bodyMedium: ['↗'] };
  for (const [name, font] of Object.entries(fonts)) {
    const missing = [...copy, ...extras[name]].filter((ch) => ch.trim() && font.charToGlyphIndex(ch) === 0 && font.charToGlyphIndex(ch.toUpperCase()) === 0);
    assert.deepEqual(missing, [], name);
  }
});
