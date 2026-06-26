import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync('css/main.css', 'utf8');
const scheduler = readFileSync('js/render/animationScheduler.js', 'utf8');
const effects = readFileSync('js/render/effectsLayer.js', 'utf8');
assert.match(css, /prefers-reduced-motion:\s*reduce/);
assert.match(scheduler, /setReducedMotion/);
assert.match(effects, /prefers-reduced-motion/);
console.log('reduced-motion.v31 passed');
