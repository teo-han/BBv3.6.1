import assert from 'node:assert/strict';
import { boardToBitMask, createEmptyBoard } from '../js/core/rules.js';
import { SHAPES } from '../js/core/shapes.js';
import { canPlaceWholeSet, simulateBestSequence } from '../js/core/dda.js';

const board = createEmptyBoard();
const set = [SHAPES.find((s) => s.name === 'h3'), SHAPES.find((s) => s.name === 'v3'), SHAPES.find((s) => s.name === 'square2')];
assert.equal(canPlaceWholeSet(board, set), true);
const sim = simulateBestSequence(board, set, 3);
assert.equal(sim.playable, true);
assert.equal(sim.danger >= 0 && sim.danger <= 1, true);
assert.equal(sim.openArea > 0, true);

const mask = boardToBitMask(board);
assert.equal(mask instanceof Uint8Array, true);
console.log('simulation.v2 passed');
