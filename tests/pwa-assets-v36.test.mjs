import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const manifest = JSON.parse(readFileSync('manifest.webmanifest', 'utf8'));
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.scope, './');
assert.ok(manifest.icons.some((icon) => icon.sizes === '192x192' && icon.purpose === 'any'));
assert.ok(manifest.icons.some((icon) => icon.sizes === '512x512' && icon.purpose === 'any'));
assert.ok(manifest.icons.some((icon) => icon.sizes === '192x192' && icon.purpose === 'maskable'));
assert.ok(manifest.icons.some((icon) => icon.sizes === '512x512' && icon.purpose === 'maskable'));
for (const icon of manifest.icons) {
  assert.ok(existsSync(icon.src), `missing icon: ${icon.src}`);
  assert.ok(statSync(icon.src).size > 1000, `icon too small: ${icon.src}`);
}
for (const file of ['sw.js', 'offline.html', '.nojekyll', 'browserconfig.xml', 'assets/icons/apple-touch-icon.png']) {
  assert.ok(existsSync(file), `missing PWA file: ${file}`);
}
const html = readFileSync('index.html', 'utf8');
assert.match(html, /rel="manifest" href="manifest\.webmanifest"/);
assert.match(html, /apple-touch-icon/);
const main = readFileSync('js/main.js', 'utf8');
assert.match(main, /import '\.\/services\/pwa\.js';/);
const sw = readFileSync('sw.js', 'utf8');
assert.match(sw, /self\.addEventListener\('install'/);
assert.match(sw, /self\.addEventListener\('fetch'/);
assert.match(sw, /offline\.html/);
console.log('pwa-assets-v36 passed');
