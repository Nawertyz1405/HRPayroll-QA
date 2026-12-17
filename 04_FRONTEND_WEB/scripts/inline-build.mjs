import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const index = new URL('index.html', dist);
let html = readFileSync(index, 'utf8');
const inlined = [];
for (const { pattern, extension, tag } of [
  { pattern: /<script type="module" crossorigin src="(\/[^"]+\.js)"><\/script>/g, extension: 'js', tag: 'script' },
  { pattern: /<link rel="stylesheet" crossorigin href="(\/[^"]+\.css)">/g, extension: 'css', tag: 'style' },
]) {
  const matches = [...html.matchAll(pattern)];
  if (matches.length !== 1) throw new Error(`Expected one Vite ${extension} entry in index.html`);
  const [element, path] = matches[0];
  const asset = new URL(path.slice(1), dist);
  const source = readFileSync(asset, 'utf8');
  if (!source || new RegExp(`</${tag}`, 'i').test(source)) throw new Error(`Cannot safely inline ${path}`);
  const open = tag === 'script' ? '<script type="module">' : '<style>';
  html = html.replace(element, () => `${open}\n${source}\n</${tag}>`);
  inlined.push(asset);
}
if (/<link\b[^>]*rel="modulepreload"/i.test(html)) throw new Error('The build must emit a single JavaScript entry');
writeFileSync(index, html);
for (const asset of inlined) unlinkSync(asset);
console.log('Inlined frontend JavaScript and CSS in dist/index.html');
