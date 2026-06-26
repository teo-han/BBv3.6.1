import assert from 'node:assert/strict';
import { createEmptyBoard } from '../js/core/rules.js';
import { SHAPES } from '../js/core/shapes.js';
import { boardToMask } from '../js/engine/boardMask.js';
import { analyzeForPreview } from '../js/engine/blockAnalyzer.js';

const dot = SHAPES.find((s) => s.name === 'dot');
const h2 = SHAPES.find((s) => s.name === 'h2');
const h3 = SHAPES.find((s) => s.name === 'h3');
const board = createEmptyBoard();
for (let c = 0; c < 7; c++) board[0][c] = 1;
const single = analyzeForPreview(boardToMask(board), dot, 0, 7, [h2, h3]);
assert.equal(single.valid, true);
assert.equal(single.isSingleClear, true);
assert.equal(single.projectedLineCount, 1);
assert.ok(Number.isFinite(single.comboHeat));
assert.ok(Number.isFinite(single.snapConfidence));

for (let r = 1; r < 8; r++) board[r][7] = 1;
board[0][7] = 0;
const multi = analyzeForPreview(boardToMask(board), dot, 0, 7, [h2]);
assert.equal(multi.valid, true);
assert.equal(multi.isMultiClear, true);
assert.equal(multi.projectedLineCount, 2);
assert.equal(multi.reason === 'clear' || multi.reason === 'rainbow', true);

const invalid = analyzeForPreview(boardToMask(board), h3, 0, 6, []);
assert.equal(invalid.valid, false);
assert.ok(['outside', 'blocked'].includes(invalid.reason));
assert.equal(invalid.isRainbowCandidate, false);
console.log('preview-v33 passed');
