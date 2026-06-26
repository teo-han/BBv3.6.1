import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync('css/main.css', 'utf8');
const html = readFileSync('index.html', 'utf8');

assert.match(css, /\.mode-card\s*\{/);
assert.match(css, /min-height:\s*clamp\(82px,\s*10dvh,\s*98px\)/);
assert.match(css, /\.theme-card\s*\{/);
assert.match(css, /min-height:\s*clamp\(86px,\s*10\.8dvh,\s*96px\)/);
assert.match(css, /\.mode-chip-row/);
assert.match(css, /\.mode-chip/);
assert.match(html, /class="mode-chip-row"/);
console.log('ui-mode-card-density-v36 passed');
