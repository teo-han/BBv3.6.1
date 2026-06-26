import assert from 'node:assert/strict';
import { runBotSuiteV35 } from './bots-v35.mjs';

const suite = runBotSuiteV35({ gamesPerBot: 1, moves: 40, dda: true, levelBase: 24 });
assert.equal(suite.games, 6, 'standard smoke should cover 18 games, not a 3-4 move token probe');
assert.ok(suite.averageMovesBeforeGameOver >= 24, `average moves too low: ${suite.averageMovesBeforeGameOver.toFixed(2)}`);
assert.ok(suite.medianMoves >= 28, `median moves too low: ${suite.medianMoves}`);
assert.ok(suite.earlyDeathRate <= 0.18, `earlyDeathRate too high: ${suite.earlyDeathRate.toFixed(3)}`);
assert.equal(suite.zeroMoveTrayCount, 0, `zero-move trays should never appear, got ${suite.zeroMoveTrayCount}`);
assert.ok(suite.wholePlayableHandRatio >= 0.96, `whole playable hand ratio low: ${suite.wholePlayableHandRatio.toFixed(3)}`);
assert.ok(suite.averageValidMoves >= 6, `average valid move count low: ${suite.averageValidMoves.toFixed(2)}`);
console.log(`long-run-smoke-v35 passed (${suite.games} games, avg ${suite.averageMovesBeforeGameOver.toFixed(1)} moves, early ${(suite.earlyDeathRate * 100).toFixed(1)}%, whole ${suite.wholePlayableHandRatio.toFixed(3)})`);
