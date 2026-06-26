import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { computeBoardSize, cssToLogicalPoint, fitsGameplayViewport, normalizeDpr } from '../js/ui/layoutMetrics.js';

assert.equal(normalizeDpr(0), 1);
assert.equal(normalizeDpr(7), 4);
const small = computeBoardSize({ viewportWidth: 360, viewportHeight: 740 });
const large = computeBoardSize({ viewportWidth: 430, viewportHeight: 932 });
assert.ok(small >= 280 && small <= 352, `small board ${small}`);
assert.ok(large >= small, `large ${large} should be >= small ${small}`);
assert.ok(fitsGameplayViewport({ viewportWidth: 390, viewportHeight: 844 }));
const point = cssToLogicalPoint({ clientX: 60, clientY: 80 }, { left: 20, top: 30, width: 200 }, 400, 3);
assert.deepEqual({ x: point.x, y: point.y, dpr: point.dpr }, { x: 80, y: 100, dpr: 3 });

const css = readFileSync('css/main.css', 'utf8');
const main = readFileSync('js/main.js', 'utf8');
assert.match(css, /100dvh/);
assert.match(css, /100svh/);
assert.match(main, /requestAnimationFrame\(\(\) => renderAll\(\)\)/);
console.log('ui-dpr-v34 passed');
