import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const css = readFileSync('css/main.css', 'utf8');
const renderer = readFileSync('js/render/renderer.js', 'utf8');

assert.match(css, /--board-size:\s*min\(94vw,\s*54dvh,\s*440px\)/);
assert.match(css, /board-wrap/);
assert.match(css, /grid-template-columns:\s*repeat\(8,\s*1fr\)/);
assert.match(css, /touch-action:\s*none/);
assert.match(css, /@supports \(height:\s*100svh\)/);
assert.match(css, /max-width:\s*420px/);
assert.match(css, /max-width:\s*360px/);
assert.match(html, /id="boardWrap"/);
assert.match(html, /id="tray"/);
assert.match(renderer, /blockSkinForTheme/);
assert.match(renderer, /this\.settings/);
console.log('ui-layout-v34 passed');
