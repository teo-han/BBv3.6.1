import assert from 'node:assert/strict';
import { boardToBitMask, canPlace, cloneBoard, createEmptyBoard, placeAndClear, previewLines, validateBoard } from '../js/core/rules.js';
import { SHAPES } from '../js/core/shapes.js';

const dot = SHAPES.find((s) => s.name === 'dot');
const h2 = SHAPES.find((s) => s.name === 'h2');
const board = createEmptyBoard();
assert.equal(validateBoard(board), true);
assert.equal(canPlace(board, h2, 7, 6), true);
assert.equal(canPlace(board, h2, 7, 7), false);

for (let c = 0; c < 7; c++) board[0][c] = 1;
const preview = previewLines(board, dot, 0, 7);
assert.deepEqual(preview.rows, [0]);
const result = placeAndClear(board, dot, 0, 7, 2);
assert.equal(result.lineCount, 1);
assert.equal(result.clearCells.length, 8);
assert.equal(result.board[0].every((cell) => cell === 0), true);

const cross = createEmptyBoard();
for (let c = 0; c < 7; c++) cross[0][c] = 1;
for (let r = 1; r < 8; r++) cross[r][7] = 1;
const crossResult = placeAndClear(cross, dot, 0, 7, 3);
assert.equal(crossResult.lineCount, 2);
assert.equal(crossResult.clearCells.length, 15, 'row/column intersection must be counted once');

const cloned = cloneBoard(crossResult.board);
cloned[0][0] = 9;
assert.notEqual(cloned[0][0], crossResult.board[0][0]);
assert.equal(boardToBitMask(createEmptyBoard()).length, 8);
console.log('rules.v2 passed');
