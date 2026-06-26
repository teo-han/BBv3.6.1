import assert from 'node:assert/strict';
import { appendManyRecent, derivePlayerModel, trayDifficulty, traySignature } from '../js/engine/blockPlayerModel.js';
import { SHAPES } from '../js/core/shapes.js';

const safe = derivePlayerModel({ level: 20, mode: 'level', score: 0, moves: 20, lines: 0, drought: 4, invalid: 1, bestCombo: 0, profile: { targetLines: 20, targetCombo: 2 }, recentClearHistory: [0,0,0,0], moveQualityHistory: [0.2,0.3] });
assert.equal(safe.playerStyle, 'safe');
const aggressive = derivePlayerModel({ level: 40, mode: 'endless', score: 4000, moves: 20, lines: 20, drought: 0, invalid: 0, bestCombo: 5, profile: { targetLines: 999, targetCombo: 3 }, recentClearHistory: [1,1,1,0], moveQualityHistory: [0.8,0.76] });
assert.equal(aggressive.playerStyle, 'aggressive');
assert.deepEqual(appendManyRecent(['a'], ['b', null, 'c'], 2), ['b', 'c']);
const tray = [{ shape: SHAPES[0] }, { shape: SHAPES[1] }, { shape: SHAPES[2] }];
assert.match(traySignature(tray), /\|/);
assert.equal(trayDifficulty(tray) > 0, true);
console.log('player-model.v32 passed');
