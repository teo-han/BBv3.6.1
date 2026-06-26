import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VisualRng } from '../js/render/visualRng.js';

const a = new VisualRng(1234);
const b = new VisualRng(1234);
const c = new VisualRng(4321);
const seqA = Array.from({ length: 8 }, () => a.next());
const seqB = Array.from({ length: 8 }, () => b.next());
const seqC = Array.from({ length: 8 }, () => c.next());
assert.deepEqual(seqA, seqB, 'same seed should produce same visual sequence');
assert.notDeepEqual(seqA, seqC, 'different seeds should produce different visual sequence');
assert.ok(seqA.every((value) => value >= 0 && value < 1), 'visual RNG values should be [0,1)');

for (const file of ['js/render/particlePool.js', 'js/render/effectsLayer.js']) {
  const text = readFileSync(file, 'utf8');
  assert.doesNotMatch(text, /Math\.random/, `${file} should use VisualRng instead of Math.random`);
}
console.log('visual-rng-v35 passed');
