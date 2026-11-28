import { createCanvas, loadFonts, measure, wrap } from './text.mjs';
import { icon, iconSvg } from './icons.mjs';

const F = loadFonts();
const W = 1000;

const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function svg({ w = W, h, title, canvas, body, defs = '' }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escAttr(title)}"><title>${escAttr(title)}</title><defs>${canvas.defs()}${defs}</defs>${body}</svg>\n`;
}

const dots = (t) => `<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="${t.dot}"/></pattern>`;

const label = (c, t, str, x, y, fill = t.dim) =>
  c.text(F.mono, str.toUpperCase(), { x, y, size: 12, tracking: 2.4, fill });

function paragraph(c, font, str, { x, y, size, lineHeight, width, fill }) {
  const lines = wrap(font, str, size, width);
  const out = lines.map((line, i) => c.text(font, line, { x, y: y + i * lineHeight, size, fill })).join('');
  return { out, bottom: y + (lines.length - 1) * lineHeight };
}

function chips(c, t, items, { x, y, maxX, font = F.mono, size = 11, tracking = 1.2, h = 26, padX = 10, iconSize = 0 }) {
  let cx = x;
  let cy = y;
  const out = [];
  for (const [text, slug] of items) {
    const hasIcon = iconSize && icon(slug);
    const tw = measure(font, text, size, tracking);
    const cw = padX + (hasIcon ? iconSize + 9 : 0) + tw + padX;
    if (cx + cw > maxX && cx > x) {
      cx = x;
      cy += h + 10;
    }
    out.push(`<rect x="${cx}" y="${cy}" width="${cw.toFixed(1)}" height="${h}" rx="${h / 3.5}" fill="${t.chip}" stroke="${t.border}"/>`);
    let tx = cx + padX;
    if (hasIcon) {
      out.push(iconSvg(slug, { x: tx, y: cy + (h - iconSize) / 2, size: iconSize, fill: t.muted }));
      tx += iconSize + 9;
    }
    out.push(c.text(font, text, { x: tx, y: cy + h / 2 + size * 0.36, size, tracking, fill: t.muted }));
    cx += cw + 10;
  }
  return { out: out.join(''), bottom: cy + h };
}

export function banner(t, p, photo) {
  const c = createCanvas();
  const H = 480;
  const [x0, x1, y0, y1, R, r] = [640, 940, 48, H - 24, 150, 24];
  const arch = `M${x0 + r} ${y0} H${x1 - r} A${r} ${r} 0 0 1 ${x1} ${y0 + r} V${y1 - R} A${R} ${R} 0 0 1 ${x0} ${y1 - R} V${y0 + r} A${r} ${r} 0 0 1 ${x0 + r} ${y0} Z`;

  const words = p.headlineWords.join(' · ').toUpperCase();
  let wordSize = 48;
  while (measure(F.display, words, wordSize, 1) > 540) wordSize -= 1;

  const pillText = `${p.availability} · ${p.location}`.toUpperCase();
  const pillW = 40 + measure(F.mono, pillText, 11, 1.6) + 16;

  const badgeSpots = [[604, 104], [912, 172], [598, 300], [906, 352]];
  const badges = p.badges.map((slug, i) => {
    const [bx, by] = badgeSpots[i];
    return `<rect x="${bx}" y="${by}" width="52" height="52" rx="14" fill="${t.chip}" stroke="${t.border}"/>${iconSvg(slug, { x: bx + 13, y: by + 13, size: 26, fill: t.text })}`;
  }).join('');

  const body = [
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="20" fill="${t.bg}" stroke="${t.border}"/>`,
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="20" fill="url(#dots)"/>`,
    label(c, t, `${p.handle}  —  ${p.headline.join(' ')}`, 48, 70),
    c.text(F.display, p.headline[0].toUpperCase(), { x: 44, y: 196, size: 132, fill: t.text }),
    c.text(F.display, p.headline[1].toUpperCase(), { x: 44, y: 312, size: 132, fill: t.text }),
    c.text(F.display, words, { x: 46, y: 370, size: wordSize, tracking: 1, stroke: t.muted, strokeWidth: 1.1 }),
    label(c, t, p.tagline, 48, 404, t.muted),
    `<rect x="48" y="424" width="${pillW.toFixed(1)}" height="30" rx="15" fill="${t.chip}" stroke="${t.border}"/>`,
    `<circle cx="66" cy="439" r="4" fill="${t.live}"/>`,
    c.text(F.mono, pillText, { x: 80, y: 443, size: 11, tracking: 1.6, fill: t.text }),
    `<path d="${arch}" fill="${t.panel}" stroke="${t.border}"/>`,
    `<image href="${photo}" x="565" y="${y1 - 600}" width="450" height="600" clip-path="url(#arch)" preserveAspectRatio="xMidYMax meet"/>`,
    badges,
  ].join('');

  const defs = `${dots(t)}<clipPath id="arch"><path d="${arch}"/></clipPath>`;
  return svg({ h: H, title: `${p.name}, ${p.headline.join(' ')}. ${p.headlineWords.join(', ')}. ${p.availability}, ${p.location}.`, canvas: c, body, defs });
}

export function about(t, a, p) {
  const c = createCanvas();
  const parts = [label(c, t, '01  —  About', 0, 30)];

  const quoteLines = wrap(F.display, a.quote.toUpperCase(), 62, 940);
  quoteLines.forEach((line, i) => parts.push(c.text(F.display, line, { x: 0, y: 100 + i * 60, size: 62, fill: t.text })));
  const top = 100 + (quoteLines.length - 1) * 60 + 64;

  let y = top + 8;
  for (const para of a.body) {
    const block = paragraph(c, F.body, para, { x: 0, y, size: 17, lineHeight: 28, width: 560, fill: t.muted });
    parts.push(block.out);
    y = block.bottom + 44;
  }
  const leftBottom = y - 44;

  const rows = [
    ['Role', p.headline.join(' ')],
    ['Focus', p.headlineWords.join(' · ')],
    ['Based in', p.location],
    ['Status', p.availability],
  ];
  rows.forEach(([k, v], i) => {
    const ry = top - 12 + i * 52;
    parts.push(`<rect x="640" y="${ry}" width="360" height="1" fill="${t.border}"/>`);
    parts.push(label(c, t, k, 640, ry + 32));
    const vx = k === 'Status' ? 772 : 756;
    if (k === 'Status') parts.push(`<circle cx="760" cy="${ry + 27}" r="4" fill="${t.live}"/>`);
    parts.push(c.text(F.bodyMedium, v, { x: vx, y: ry + 32, size: 15, fill: t.text }));
  });
  const rightBottom = top - 12 + rows.length * 52;

  const H = Math.max(leftBottom, rightBottom) + 24;
  return svg({ h: H, title: `About. ${a.quote} ${a.body.join(' ')}`, canvas: c, body: parts.join('') });
}

export function sectionHeader(t, num, name, title) {
  const c = createCanvas();
  const body = label(c, t, `${num}  —  ${name}`, 0, 40) + c.text(F.display, title.toUpperCase(), { x: 0, y: 128, size: 88, fill: t.text });
  return svg({ h: 148, title, canvas: c, body });
}

export function featuredCard(t, p, index, image) {
  const c = createCanvas();
  const pad = 28;
  const [ix, iy, iw, ih] = [pad, pad, 520, 273];
  const parts = [
    `<image href="${image}" x="${ix}" y="${iy}" width="${iw}" height="${ih}" clip-path="url(#shot)" preserveAspectRatio="xMidYMid slice"/>`,
    `<rect x="${ix + 0.5}" y="${iy + 0.5}" width="${iw - 1}" height="${ih - 1}" rx="12" fill="none" stroke="${t.border}"/>`,
  ];
  p.facts.forEach((fact, i) => {
    const fy = iy + ih + 40 + i * 28;
    parts.push(c.text(F.mono, '→', { x: ix, y: fy, size: 13, fill: t.accent }));
    parts.push(c.text(F.mono, fact.toUpperCase(), { x: ix + 24, y: fy, size: 12, tracking: 1.4, fill: t.muted }));
  });
  const leftBottom = iy + ih + 40 + (p.facts.length - 1) * 28;

  const rx = 584;
  const rw = W - pad - rx;
  parts.push(label(c, t, `0${index} · ${p.category}`, rx, 54, t.accent));
  parts.push(c.text(F.display, p.title.toUpperCase(), { x: rx - 2, y: 126, size: 76, fill: t.text }));
  const summary = paragraph(c, F.body, p.summary, { x: rx, y: 166, size: 16, lineHeight: 25, width: rw, fill: t.muted });
  parts.push(summary.out);
  const stack = chips(c, t, p.stack.map((s) => [s.toUpperCase()]), { x: rx, y: summary.bottom + 22, maxX: W - pad });
  parts.push(stack.out);
  const host = new URL(p.url).host.replace(/^www\./, '');
  const linkY = stack.bottom + 42;
  const linkText = `Visit ${host}  ↗`.toUpperCase();
  parts.push(c.text(F.mono, linkText, { x: rx, y: linkY, size: 12, tracking: 2, fill: t.text }));
  parts.push(`<rect x="${rx}" y="${linkY + 9}" width="${measure(F.mono, linkText, 12, 2).toFixed(1)}" height="1.5" fill="${t.accent}"/>`);

  const H = Math.max(leftBottom, linkY + 10) + pad + 8;
  const bg = `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="20" fill="${t.panel}" stroke="${t.border}"/>`;
  const defs = `<clipPath id="shot"><rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" rx="12"/></clipPath>`;
  return svg({ h: H, title: `${p.title}, ${p.category}. ${p.summary} ${p.facts.join(', ')}. Built with ${p.stack.join(', ')}. ${p.url}`, canvas: c, body: bg + parts.join(''), defs });
}

export function compactCard(t, p) {
  const c = createCanvas();
  const pad = 28;
  const rx = 360;
  const parts = [
    label(c, t, p.category, pad, 54),
    c.text(F.display, p.title.toUpperCase(), { x: pad - 1, y: 112, size: 52, fill: t.text }),
    c.text(F.mono, '↗', { x: W - pad, y: 58, size: 22, anchor: 'end', fill: t.muted }),
  ];
  const summary = paragraph(c, F.body, p.summary, { x: rx, y: 54, size: 15, lineHeight: 24, width: 560, fill: t.muted });
  parts.push(summary.out);
  const stackY = summary.bottom + 34;
  parts.push(c.text(F.mono, p.stack.join(' · ').toUpperCase(), { x: rx, y: stackY, size: 11, tracking: 1.6, fill: t.dim }));

  const H = Math.max(112, stackY) + pad + 4;
  const bg = `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="20" fill="${t.panel}" stroke="${t.border}"/>`;
  return svg({ h: H, title: `${p.title}, ${p.category}. ${p.summary} Built with ${p.stack.join(', ')}. ${p.url}`, canvas: c, body: bg + parts.join('') });
}

export function stack(t, groups) {
  const c = createCanvas();
  const parts = [];
  let y = 0;
  for (const group of groups) {
    parts.push(label(c, t, group.label, 0, y + 26));
    const row = chips(c, t, group.items, { x: 160, y, maxX: W, font: F.bodyMedium, size: 15, tracking: 0, h: 40, padX: 12, iconSize: 18 });
    parts.push(row.out);
    y = row.bottom + 30;
  }
  const H = y - 30 + 2;
  const title = `Stack. ${groups.map((g) => `${g.label}: ${g.items.map(([n]) => n).join(', ')}`).join('. ')}.`;
  return svg({ h: H, title, canvas: c, body: parts.join('') });
}

export function contactHeader(t, contact) {
  const c = createCanvas();
  const headline = contact.headline.join(' ').toUpperCase();
  let size = 104;
  while (measure(F.display, headline, size) > W) size -= 2;
  const parts = [
    label(c, t, '04  —  Contact', 0, 40),
    c.text(F.display, headline, { x: 0, y: 60 + size * 0.86, size, fill: t.text }),
  ];
  const noteY = 60 + size * 0.86 + 48;
  const note = paragraph(c, F.body, contact.note, { x: 0, y: noteY, size: 18, lineHeight: 28, width: 760, fill: t.muted });
  parts.push(note.out);
  return svg({ h: Math.ceil(note.bottom + 16), title: `${contact.headline.join(' ')}. ${contact.note}`, canvas: c, body: parts.join('') });
}

export function button(t, text, primary = false) {
  const c = createCanvas();
  const content = `${text}  ↗`;
  const w = Math.ceil(measure(F.bodyMedium, content, 16) + 48);
  const h = 48;
  const bg = primary
    ? `<rect x="0" y="0" width="${w}" height="${h}" rx="24" fill="${t.accent}"/>`
    : `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="23.5" fill="${t.panel}" stroke="${t.border}"/>`;
  const label = c.text(F.bodyMedium, content, { x: w / 2, y: 30, size: 16, anchor: 'middle', fill: primary ? t.onAccent : t.text });
  return svg({ w, h, title: text, canvas: c, body: bg + label });
}
