import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS } from '../js/core/constants.js';
import { initialBoosts, zeroBoosts } from '../js/engine/blockBoostEngine.js';
import { calculateScoreGain } from '../js/engine/blockScoringPolicy.js';

assert.equal(DEFAULT_SETTINGS.boosters, false, 'boosters must be off by default');
assert.deepEqual(initialBoosts(false), zeroBoosts());
assert.deepEqual(initialBoosts(true), { hint: 2, shuffle: 1, laser: 0, bomb: 0, undo: 0, rowClear: 0, colClear: 0, freeze: 0 });
assert.equal(calculateScoreGain({ placedCells: 4, lines: 0, comboBeforeMove: 0, perfectClear: false, comboHeat: 0.5, mode: 'level' }) > 24, true);
assert.equal(calculateScoreGain({ placedCells: 4, lines: 2, comboBeforeMove: 1, perfectClear: false, comboHeat: 0, mode: 'endless' }) > calculateScoreGain({ placedCells: 4, lines: 0, comboBeforeMove: 0, perfectClear: false, comboHeat: 0, mode: 'endless' }), true);
console.log('state.v2 passed');
