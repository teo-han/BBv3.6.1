import assert from 'node:assert/strict';
import { analyzeBoard, comboSetupScore, countTinyPockets, hasEmptySquare } from '../js/core/analyzer.js';
import { createEmptyBoard } from '../js/core/rules.js';
import { SHAPES } from '../js/core/shapes.js';

const empty = createEmptyBoard();
const emptyMetrics = analyzeBoard(empty, SHAPES.slice(0, 6));
assert.equal(emptyMetrics.emptyCount, 64);
assert.equal(emptyMetrics.reserve3x3, true);
assert.equal(emptyMetrics.danger >= 0 && emptyMetrics.danger <= 1, true);
assert.equal(hasEmptySquare(empty, 3), true);

const tense = createEmptyBoard();
for (let c = 0; c < 7; c++) tense[0][c] = 1;
for (let r = 1; r < 8; r++) tense[r][7] = 1;
const tenseMetrics = analyzeBoard(tense, SHAPES.slice(0, 12));
assert.equal(tenseMetrics.oneAwayLines >= 2, true);
assert.equal(tenseMetrics.comboOpportunity > emptyMetrics.comboOpportunity, true);
assert.equal(comboSetupScore(tense) > 0, true);

const pocket = createEmptyBoard();
for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) pocket[r][c] = 1;
pocket[4][4] = 0;
assert.equal(countTinyPockets(pocket), 1);
console.log('analyzer.v2 passed');
