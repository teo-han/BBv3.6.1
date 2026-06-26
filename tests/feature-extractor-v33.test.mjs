import assert from 'node:assert/strict';
import { createEmptyBoard } from '../js/core/rules.js';
import { SHAPES } from '../js/core/shapes.js';
import { extractBoardFeatures } from '../js/engine/blockFeatureExtractor.js';

const empty = createEmptyBoard();
const emptyFeatures = extractBoardFeatures(empty, SHAPES.slice(0, 10));
assert.equal(emptyFeatures.occupancyRatio, 0);
assert.equal(emptyFeatures.emptyCount, 64);
assert.ok(emptyFeatures.validMoveCount > 0);
assert.ok(emptyFeatures.centerOpenness > 0.99);
assert.ok(emptyFeatures.boardHealthScore > 0.75);

const packed = createEmptyBoard();
for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) packed[r][c] = 1;
packed[7][7] = 0;
const danger = extractBoardFeatures(packed, SHAPES.slice(0, 10));
assert.ok(danger.occupancyRatio > 0.95);
assert.ok(danger.deadZoneRisk > 0.5);
assert.ok(danger.boardHealthScore < emptyFeatures.boardHealthScore);
assert.ok(danger.pieceFitEntropy >= 0 && danger.pieceFitEntropy <= 1);
console.log('feature-extractor-v33 passed');
