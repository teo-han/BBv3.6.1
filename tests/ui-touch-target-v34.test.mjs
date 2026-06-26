import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync('css/main.css', 'utf8');
const html = readFileSync('index.html', 'utf8');
for (const selector of ['.icon-button', '.primary-button', '.secondary-button', '.booster-button', '.tab-button']) {
  assert.match(css, new RegExp(selector.replace('.', '\\.') + '[\\s\\S]*?var\\(--touch-target\\)'));
}
assert.match(css, /outline:\s*3px solid var\(--board-focus-ring\)/);
assert.match(html, /aria-label="Ayarlar"/);
assert.match(html, /aria-label="8x8 blok tahtası"/);
assert.match(html, /aria-label="Yerleştirilecek parçalar"/);
console.log('ui-touch-target-v34 passed');
