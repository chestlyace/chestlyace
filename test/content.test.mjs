import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { icon } from '../scripts/icons.mjs';

const content = JSON.parse(readFileSync(new URL('../content.json', import.meta.url)));

const allLinks = (value) =>
  typeof value === 'string'
    ? /^(https?:|mailto:)/.test(value) ? [value] : []
    : Object.values(value ?? {}).flatMap(allLinks);

test('links are https, mailto or wa.me and none point to retired places', () => {
  const links = allLinks(content);
  assert.ok(links.length > 5);
  for (const link of links) {
    assert.match(link, /^(https:\/\/|mailto:)/, link);
    assert.doesNotMatch(link, /\/\/(www\.)?chestlyace\.online|gmail\.com|codepen\.io|\/\/x\.com/, link);
  }
});

test('every project has what a card needs', () => {
  const projects = [...content.work.featured, ...content.work.more];
  assert.deepEqual(content.work.featured.map((p) => p.title), ['Reckot', 'MamaSafe']);
  for (const p of projects) {
    for (const key of ['title', 'category', 'summary', 'url']) assert.ok(p[key], `${p.title}.${key}`);
    assert.ok(p.stack.length >= 3, `${p.title}.stack`);
  }
  for (const p of content.work.featured) assert.ok(p.image, `${p.title}.image`);
});

test('icon lookup returns paths and null for brands simple-icons lacks', () => {
  assert.match(icon('react').path, /^M/);
  assert.equal(icon('aws'), null);
  assert.equal(icon(null), null);
});
