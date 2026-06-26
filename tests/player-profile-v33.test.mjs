import assert from 'node:assert/strict';
import { derivePlayerModel } from '../js/engine/blockPlayerModel.js';

const safe = derivePlayerModel({
  level: 35,
  mode: 'level',
  moves: 30,
  lines: 2,
  drought: 5,
  invalid: 2,
  bestCombo: 0,
  profile: { targetLines: 28, targetCombo: 3 },
  recentClearHistory: [0, 0, 0, 0, 0, 1],
  recentComboHistory: [0, 0, 0, 0],
  moveQualityHistory: [0.18, 0.24, 0.30],
  recentInvalidDrops: [1, 1, 0, 1],
  recentValidMoveHistory: [3, 4, 2],
  recentDangerHistory: [0.82, 0.79]
});
assert.equal(safe.playerStyle, 'safe');
assert.equal(safe.recentFailRiskCount >= 3, true);
assert.equal(safe.masteryScore < 0.5, true);
assert.equal(safe.averageValidMoves < 5, true);

const aggressive = derivePlayerModel({
  level: 70,
  mode: 'endless',
  moves: 60,
  lines: 70,
  drought: 0,
  invalid: 0,
  bestCombo: 8,
  profile: { targetLines: 999, targetCombo: 4 },
  recentClearHistory: [1, 1, 1, 0, 1, 1],
  recentComboHistory: [1, 1, 0, 1, 1, 0],
  moveQualityHistory: [0.78, 0.84, 0.72, 0.81],
  recentInvalidDrops: [0, 0, 0, 0],
  recentValidMoveHistory: [18, 24, 22, 26],
  recentDangerHistory: [0.48, 0.55, 0.58]
});
assert.equal(aggressive.playerStyle, 'aggressive');
assert.equal(aggressive.masteryScore > safe.masteryScore, true);
assert.equal(aggressive.riskPreference > 0.2, true);
assert.equal(aggressive.recentComboRate > 0.45, true);

const balanced = derivePlayerModel({
  level: 25,
  mode: 'level',
  moves: 24,
  lines: 14,
  drought: 1,
  invalid: 0,
  bestCombo: 2,
  profile: { targetLines: 24, targetCombo: 2 },
  recentClearHistory: [1, 0, 0, 1, 0, 1],
  recentComboHistory: [0, 1, 0, 0, 1],
  moveQualityHistory: [0.49, 0.56, 0.52],
  recentValidMoveHistory: [11, 15, 12],
  recentDangerHistory: [0.52, 0.56, 0.50]
});
assert.equal(balanced.playerStyle, 'balanced');
assert.equal(Number.isFinite(balanced.scoreVelocity), true);
console.log('player-profile-v33 passed');
