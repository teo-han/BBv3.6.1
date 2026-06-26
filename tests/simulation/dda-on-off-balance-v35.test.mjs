import assert from 'node:assert/strict';
import { runBotSuiteV35 } from './bots-v35.mjs';

const on = runBotSuiteV35({ gamesPerBot: 1, moves: 40, dda: true, levelBase: 42 });
const off = runBotSuiteV35({ gamesPerBot: 1, moves: 40, dda: false, levelBase: 42 });
assert.equal(on.games, 6);
assert.equal(off.games, 6);
assert.equal(on.zeroMoveTrayCount, 0);
assert.equal(off.zeroMoveTrayCount, 0);
assert.ok(on.wholePlayableHandRatio >= 0.95, `DDA on whole-hand ratio low ${on.wholePlayableHandRatio.toFixed(3)}`);
assert.ok(off.wholePlayableHandRatio >= 0.90, `DDA off safety should still be legal ${off.wholePlayableHandRatio.toFixed(3)}`);
assert.ok(on.earlyDeathRate <= Math.max(0.20, off.earlyDeathRate + 0.10), `DDA on should not create more unfair early deaths: on ${on.earlyDeathRate}, off ${off.earlyDeathRate}`);
assert.ok(on.averageMovesBeforeGameOver >= off.averageMovesBeforeGameOver - 10, `DDA on average moves unexpectedly worse: on ${on.averageMovesBeforeGameOver}, off ${off.averageMovesBeforeGameOver}`);
assert.ok(on.generatorWorstMs < 280, `DDA generator worst too high ${on.generatorWorstMs.toFixed(2)}ms`);
console.log(`dda-on-off-balance-v35 passed (on avg ${on.averageMovesBeforeGameOver.toFixed(1)}, off avg ${off.averageMovesBeforeGameOver.toFixed(1)}, on early ${(on.earlyDeathRate * 100).toFixed(1)}%, off early ${(off.earlyDeathRate * 100).toFixed(1)}%)`);
