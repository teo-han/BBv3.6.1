import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const renderer = readFileSync('js/render/renderer.js', 'utf8');
const effects = readFileSync('js/render/effectsLayer.js', 'utf8');
const state = readFileSync('js/engine/blockStateReducer.js', 'utf8');
const main = readFileSync('js/main.js', 'utf8');
assert.doesNotMatch(renderer, /state\.floatingText\s*=/);
assert.doesNotMatch(renderer, /state\.lastClears\s*=/);
assert.match(renderer, /scheduler\.after/);
assert.match(renderer, /visualEffectId/);
assert.match(effects, /settings\.effects === 'low'/);
assert.match(effects, /intensity/);
assert.match(state, /comboHeatFromRemainingTray/);
assert.match(state, /moveQualityHistory/);
assert.doesNotMatch(main, /\n\ti18n\.apply/);
console.log('cleanup-v32 passed');
