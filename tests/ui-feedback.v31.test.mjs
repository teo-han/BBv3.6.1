import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const renderer = readFileSync('js/render/renderer.js', 'utf8');
const css = readFileSync('css/main.css', 'utf8');
assert.match(renderer, /analyzeForPreview/);
assert.match(renderer, /preview-rainbow-clear/);
assert.match(renderer, /EffectsLayer/);
assert.match(css, /rainbow-clear-cell/);
assert.match(css, /spark-particle/);
assert.match(css, /preview-combo-heat/);
console.log('ui-feedback.v31 passed');
