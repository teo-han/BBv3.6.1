import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clearClassForTier, clearDurationForTier, clearTier, effectBudget, particleCountForTier } from '../js/render/effectTiers.js';

assert.equal(clearTier({ lines: 1 }), 'single');
assert.equal(clearTier({ lines: 2 }), 'combo');
assert.equal(clearTier({ lines: 3 }), 'rainbow');
assert.equal(clearTier({ combo: 5 }), 'rainbow');
assert.equal(clearTier({ perfect: true }), 'perfect');
assert.equal(clearClassForTier('perfect'), 'perfect-clear-cell');
assert.ok(clearDurationForTier('rainbow') > clearDurationForTier('single'));
assert.ok(particleCountForTier('rainbow', effectBudget({ effects: 'low' })) < particleCountForTier('rainbow', effectBudget({ effects: 'normal' })));
assert.equal(particleCountForTier('perfect', effectBudget({ reducedMotion: true })), 0);

const css = readFileSync('css/main.css', 'utf8');
const renderer = readFileSync('js/render/renderer.js', 'utf8');
const effects = readFileSync('js/render/effectsLayer.js', 'utf8');
assert.match(css, /perfect-clear-cell/);
assert.match(css, /result-card/);
assert.match(renderer, /clearTier/);
assert.match(effects, /effectBudget/);
console.log('ui-feedback-tiers-v34 passed');
