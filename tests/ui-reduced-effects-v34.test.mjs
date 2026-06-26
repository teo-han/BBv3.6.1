import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { effectBudget, particleCountForTier } from '../js/render/effectTiers.js';

const low = effectBudget({ effects: 'low' });
const normal = effectBudget({ effects: 'normal' });
const reduced = effectBudget({ effects: 'normal', reducedMotion: true });
assert.ok(low.particles < normal.particles);
assert.equal(low.shake, false);
assert.equal(reduced.particles, 0);
assert.equal(particleCountForTier('combo', reduced), 0);
const css = readFileSync('css/main.css', 'utf8');
assert.match(css, /data-effects="low"/);
assert.match(css, /data-motion="reduced"/);
assert.match(css, /animation-duration:\s*\.16s !important/);
console.log('ui-reduced-effects-v34 passed');
