import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';
import { themes } from './theme.mjs';
import { about, banner, button, compactCard, contactHeader, featuredCard, sectionHeader, stack } from './render.mjs';

const root = new URL('../', import.meta.url);
const content = JSON.parse(readFileSync(new URL('content.json', root)));
const MIME = { '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png' };
const dataUri = (path) => `data:${MIME[extname(path)]};base64,${readFileSync(new URL(path, root)).toString('base64')}`;
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');

const photo = dataUri('src/img/hero.webp');
const { profile, work, contact } = content;

const assets = {
  banner: (t) => banner(t, profile, photo),
  about: (t) => about(t, content.about, profile),
  'work-header': (t) => sectionHeader(t, '02', 'Selected work', 'Projects'),
  ...Object.fromEntries(work.featured.map((p, i) => [`work-${slug(p.title)}`, (t) => featuredCard(t, p, i + 1, dataUri(p.image))])),
  ...Object.fromEntries(work.more.map((p) => [`work-${slug(p.title)}`, (t) => compactCard(t, p)])),
  'stack-header': (t) => sectionHeader(t, '03', 'Skills', 'Stack'),
  stack: (t) => stack(t, content.stack),
  contact: (t) => contactHeader(t, contact),
  ...Object.fromEntries(contact.links.map((l) => [`btn-${slug(l.label)}`, (t) => button(t, l.label, l.primary)])),
};

const assetsDir = new URL('assets/', root);
rmSync(assetsDir, { recursive: true, force: true });
mkdirSync(assetsDir);
for (const [name, render] of Object.entries(assets)) {
  for (const [mode, t] of Object.entries(themes)) writeFileSync(new URL(`${name}-${mode}.svg`, assetsDir), render(t));
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const pic = (name, alt, size = 'width="100%"') =>
  `<picture><source media="(prefers-color-scheme: dark)" srcset="assets/${name}-dark.svg"><img src="assets/${name}-light.svg" alt="${esc(alt)}" ${size}></picture>`;
const linked = (url, inner) => `<a href="${url}">${inner}</a>`;

const projects = [...work.featured, ...work.more];
const readme = [
  linked('https://chestlyace.me', pic('banner', `${profile.name}, ${profile.headline.join(' ')}. ${profile.headlineWords.join(', ')}. ${profile.availability}, ${profile.location}.`)),
  pic('about', `About. ${content.about.quote} ${content.about.body.join(' ')}`),
  pic('work-header', 'Selected work'),
  ...projects.map((p) => linked(p.url, pic(`work-${slug(p.title)}`, `${p.title}, ${p.category}. ${p.summary}`))),
  pic('stack-header', 'Stack'),
  pic('stack', `Stack: ${content.stack.flatMap((g) => g.items.map(([n]) => n)).join(', ')}`),
  pic('contact', `${contact.headline.join(' ')}. ${contact.note}`),
  `<p>\n${contact.links.map((l) => linked(l.url, pic(`btn-${slug(l.label)}`, l.label, 'height="48"'))).join('\n')}\n</p>`,
  `<sub>Also: ${contact.elsewhere.map((l) => `<a href="${l.url}">${l.label.toLowerCase()}</a>`).join(' · ')}</sub>`,
];

writeFileSync(new URL('README.md', root), `${readme.join('\n\n')}\n`);
console.log(`built ${Object.keys(assets).length * 2} images and README.md`);
