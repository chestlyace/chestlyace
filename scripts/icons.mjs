import * as simpleIcons from 'simple-icons';

export function icon(slug) {
  if (!slug) return null;
  const key = `si${slug.charAt(0).toUpperCase()}${slug.slice(1)}`;
  const found = simpleIcons[key];
  return found ? { path: found.path, title: found.title } : null;
}

export function iconSvg(slug, { x, y, size, fill }) {
  const found = icon(slug);
  if (!found) return '';
  return `<path transform="translate(${x} ${y}) scale(${size / 24})" d="${found.path}" fill="${fill}"/>`;
}
