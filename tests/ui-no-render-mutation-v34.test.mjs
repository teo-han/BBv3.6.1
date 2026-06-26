import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const renderer = readFileSync('js/render/renderer.js', 'utf8');
assert.doesNotMatch(renderer, /state\.board\s*=/);
assert.doesNotMatch(renderer, /state\.tray\s*=/);
assert.doesNotMatch(renderer, /state\.lastClears\s*=/);
assert.doesNotMatch(renderer, /state\.floatingText\s*=/);
assert.match(renderer, /this\.effects\.scheduler\.after/);
console.log('ui-no-render-mutation-v34 passed');
