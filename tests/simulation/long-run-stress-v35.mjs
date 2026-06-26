import assert from 'node:assert/strict';
import { runBotSuiteV35 } from './bots-v35.mjs';

const on = runBotSuiteV35({ gamesPerBot: 2, moves: 60, dda: true, levelBase: 35 });
const off = runBotSuiteV35({ gamesPerBot: 1, moves: 60, dda: false, levelBase: 35 });
assert.equal(on.games, 12);
assert.equal(off.games, 6);
assert.equal(on.zeroMoveTrayCount, 0);
assert.equal(off.zeroMoveTrayCount, 0);
assert.ok(on.wholePlayableHandRatio >= 0.94, `stress DDA on whole hand ${on.wholePlayableHandRatio}`);
assert.ok(off.wholePlayableHandRatio >= 0.88, `stress DDA off whole hand ${off.wholePlayableHandRatio}`);
assert.ok(on.averageMovesBeforeGameOver >= 36, `stress avg too low ${on.averageMovesBeforeGameOver}`);
console.log(`long-run-stress-v35 passed (on ${on.games} games avg ${on.averageMovesBeforeGameOver.toFixed(1)}, off ${off.games} games avg ${off.averageMovesBeforeGameOver.toFixed(1)}, on p95 ${on.generatorP95Ms.toFixed(2)}ms, worst ${on.generatorWorstMs.toFixed(2)}ms)`);
