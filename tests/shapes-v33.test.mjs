import assert from 'node:assert/strict';
import { SHAPES, shapesForLevel } from '../js/core/shapes.js';

assert.equal(SHAPES.length, 46, 'V3.6 extended pool: 37 original + 9 new shapes (corner5d, hook4a-d, plus5, z5a-b, t5u)');
const names = new Set();
for (const shape of SHAPES) {
  assert.ok(shape.name && !names.has(shape.name), `shape name must be unique: ${shape.name}`);
  names.add(shape.name);
  assert.ok(shape.cells.length > 0, `${shape.name} must contain cells`);
  const cells = new Set();
  for (const cell of shape.cells) {
    assert.ok(Number.isInteger(cell.row) && Number.isInteger(cell.col), `${shape.name} cells must use integer coordinates`);
    assert.ok(cell.row >= 0 && cell.col >= 0, `${shape.name} cells must be normalized non-negative`);
    const key = `${cell.row},${cell.col}`;
    assert.ok(!cells.has(key), `${shape.name} must not duplicate cells`);
    cells.add(key);
  }
  assert.equal(shape.width, Math.max(...shape.cells.map((cell) => cell.col)) + 1);
  assert.equal(shape.height, Math.max(...shape.cells.map((cell) => cell.row)) + 1);
  assert.equal(shape.size, shape.cells.length);
  assert.equal(shape.official, false, 'reference pool must not be marked as official Hungry Studio data');
  assert.ok(Number.isFinite(shape.difficulty), `${shape.name} must have difficulty metadata`);
  assert.ok(Number.isFinite(shape.risk), `${shape.name} must have risk metadata`);
  assert.ok(Number.isFinite(shape.comboAffinity), `${shape.name} must have combo metadata`);
}
assert.ok(shapesForLevel(1).every((shape) => shape.size <= 4), 'early levels must remain approachable');
assert.equal(shapesForLevel(1).some((shape) => shape.name === 'square3'), false, 'square3 remains gated out of early levels');
assert.equal(shapesForLevel(80).some((shape) => shape.name === 'square3'), true, 'late levels include heavy pieces');
console.log('shapes-v33 passed');
