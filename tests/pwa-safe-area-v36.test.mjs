import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const css = readFileSync('css/main.css', 'utf8');
const manifest = readFileSync('manifest.webmanifest', 'utf8');
const main = readFileSync('js/main.js', 'utf8');

assert.match(html, /rel="manifest" href="manifest\.webmanifest"/);
assert.match(html, /viewport-fit=cover/);
assert.match(html, /name="theme-color" content="#2068D8"/);
assert.match(manifest, /"display"\s*:\s*"standalone"/);
assert.match(manifest, /"display_override"\s*:\s*\["fullscreen",\s*"standalone"\]/);
assert.match(manifest, /"orientation"\s*:\s*"portrait"/);
assert.match(css, /env\(safe-area-inset-top/);
assert.match(css, /env\(safe-area-inset-bottom/);
assert.match(main, /meta\[name="theme-color"\]/);
console.log('pwa-safe-area-v36 passed');
