import assert from 'node:assert/strict';
import { computeAssistNeed, computeBoardPressure, computeMasteryPush, computePlayerPressure, selectTargetPolicy, targetSetDifficulty } from '../js/engine/blockDdaPolicy.js';

const easyMetrics = {
  fillRatio: 0.10,
  legalPlacements: 70,
  reserve3x3: 1,
  comboOpportunity: 0.68,
  twoStepComboPotential: 0.62,
  clearPlacements: 6,
  deadPocketPenalty: 0.04,
  fragmentationScore: 0.08,
  boardHealthScore: 0.82,
  routeDiversity: 0.70
};
const dangerMetrics = {
  fillRatio: 0.82,
  legalPlacements: 3,
  reserve3x3: 0,
  comboOpportunity: 0.18,
  twoStepComboPotential: 0.12,
  clearPlacements: 0,
  deadPocketPenalty: 0.78,
  fragmentationScore: 0.72,
  boardHealthScore: 0.14,
  routeDiversity: 0.05
};
const safePlayer = {
  level: 45,
  mode: 'level',
  moves: 40,
  lines: 4,
  drought: 5,
  invalid: 2,
  bestCombo: 0,
  targetLines: 40,
  targetCombo: 3,
  playerStyle: 'safe',
  averageMoveQuality: 0.25,
  recentClearRate: 0.08,
  recentComboRate: 0,
  recentFailRiskCount: 4,
  masteryScore: 0.12,
  riskPreference: 0.12
};
const strongPlayer = {
  level: 70,
  mode: 'endless',
  moves: 120,
  lines: 90,
  drought: 0,
  invalid: 0,
  bestCombo: 8,
  targetLines: 999,
  targetCombo: 4,
  playerStyle: 'aggressive',
  averageMoveQuality: 0.82,
  recentClearRate: 0.70,
  recentComboRate: 0.55,
  recentFailRiskCount: 0,
  masteryScore: 0.78,
  riskPreference: 0.58
};
const profile = { difficulty: 0.62, targetLines: 40, targetCombo: 3 };

assert.equal(computeBoardPressure(dangerMetrics) > computeBoardPressure(easyMetrics), true);
assert.equal(computePlayerPressure(safePlayer) > computePlayerPressure(strongPlayer), true);
assert.equal(computeAssistNeed(dangerMetrics, safePlayer) > computeAssistNeed(easyMetrics, strongPlayer), true);
assert.equal(computeMasteryPush(easyMetrics, strongPlayer) > computeMasteryPush(dangerMetrics, safePlayer), true);

const safetyPolicy = selectTargetPolicy(dangerMetrics, safePlayer, profile, { dda: true });
assert.equal(safetyPolicy.targetMode, 'safety');
assert.equal(safetyPolicy.assistNeed > 0.68, true);
assert.equal(safetyPolicy.largePieceAllowance < 0.4, true);
assert.equal(safetyPolicy.wholeSetGuarantee, 'strict');

const skillPolicy = selectTargetPolicy(easyMetrics, strongPlayer, profile, { dda: true });
assert.equal(skillPolicy.targetMode, 'skill');
assert.equal(skillPolicy.masteryPush > safetyPolicy.masteryPush, true);
assert.equal(skillPolicy.largePieceAllowance > safetyPolicy.largePieceAllowance, true);

const offPolicy = selectTargetPolicy(dangerMetrics, safePlayer, profile, { dda: false });
assert.equal(offPolicy.targetMode, 'balanced');
assert.equal(offPolicy.assistNeed, 0);
assert.equal(offPolicy.masteryPush, 0);
assert.equal(offPolicy.wholeSetGuarantee, 'strict');

assert.equal(targetSetDifficulty(profile, skillPolicy.pressure, strongPlayer) > targetSetDifficulty(profile, safetyPolicy.pressure, safePlayer), true);
console.log('dda-policy-v33 passed');
