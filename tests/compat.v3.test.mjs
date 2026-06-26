import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createEmptyBoard, placeAndClear } from '../js/core/rules.js';
import { placementEvals } from '../js/core/analyzer.js';
import { SHAPES } from '../js/core/shapes.js';

const board = createEmptyBoard();
const h2 = SHAPES.find((s) => s.name === 'h2');
const result = placeAndClear(board, h2, 0, 0, 4);
assert.equal(result.board[0][0], 4);
assert.equal(result.board[0][1], 4);
const evals = placementEvals(board, h2);
assert.ok(evals[0].result.board, 'public analyzer eval keeps board-shaped result');
const sourceText = ['index.html', 'js', 'css']
  .flatMap((root) => fs.statSync(root).isDirectory() ? fs.readdirSync(root, { recursive: true }).map((name) => `${root}/${name}`) : [root])
  .filter((name) => /\.(js|html|css)$/i.test(name))
  .map((name) => fs.readFileSync(name, 'utf8'))
  .join('\n')
  .toLowerCase();
for (const forbidden of ['admob', 'adsbygoogle', 'rewardedad', 'showad', 'revivecallback']) assert.equal(sourceText.includes(forbidden), false, `forbidden monetization token found: ${forbidden}`);
console.log('compat.v3 passed');
