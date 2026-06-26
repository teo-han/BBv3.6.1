import assert from 'node:assert/strict';
import { createEmptyBoard } from '../js/core/rules.js';
import { levelProfile } from '../js/core/levels.js';
import { SHAPES } from '../js/core/shapes.js';
import { canPlaceWholeSet } from '../js/core/dda.js';
import {
  buildCandidateHands,
  buildGenerationSnapshot,
  fallbackPlayableHand,
  generateTray,
  scoreHandDeep,
  scoreHandFast,
  selectBestHand,
  toGenerationMode
} from '../js/engine/blockPieceGenerator.js';

function corridorBoard() {
  const board = createEmptyBoard();
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (c < 5 && !(r % 2 === 0 && c === 4)) board[r][c] = 1;
  return board;
}

const profile = levelProfile(42, 'level');
const assistPlayer = { level: 42, mode: 'level', setCounter: 11, score: 1200, moves: 58, lines: 12, drought: 5, invalid: 3, bestCombo: 1, targetLines: profile.targetLines, targetCombo: profile.targetCombo, playerStyle: 'safe', averageMoveQuality: 0.26, recentInvalidRate: 0.50, recentFailRiskCount: 4 };
const assistSnapshot = buildGenerationSnapshot(corridorBoard(), assistPlayer, profile, { dda: true, boosters: false });
assert.equal(assistSnapshot.generationMode, 'assist');
const assistCandidates = buildCandidateHands(assistSnapshot);
assert.ok(assistCandidates.length >= 8, 'assist generation should build a meaningful candidate list');
const ranked = assistCandidates.map((set) => ({ set, score: scoreHandFast(set, assistSnapshot) })).sort((a, b) => b.score - a.score).slice(0, 6);
const selected = selectBestHand(ranked, assistSnapshot) ?? fallbackPlayableHand(assistSnapshot);
assert.equal(selected.length, 3);
assert.equal(canPlaceWholeSet(corridorBoard(), selected), true, 'selected assist hand must be whole-set playable');
assert.ok(selected.some((shape) => shape.size <= 3 || shape.tag === 'rescue' || shape.tag === 'gap'), 'assist hand should include at least one flexible rescue/gap piece');
assert.ok(scoreHandDeep(selected, assistSnapshot) > Number.NEGATIVE_INFINITY);

const board = createEmptyBoard();
board[0][0] = 1; board[2][2] = 1; board[4][4] = 1;
const pressureProfile = levelProfile(88, 'level');
const pressurePlayer = { level: 88, mode: 'level', setCounter: 19, score: 9000, moves: 120, lines: 70, drought: 0, invalid: 0, bestCombo: 8, targetLines: pressureProfile.targetLines, targetCombo: pressureProfile.targetCombo, playerStyle: 'aggressive', masteryScore: 0.92, riskPreference: 0.62, averageMoveQuality: 0.82, recentComboRate: 0.55, recentClearRate: 0.62 };
const pressureSnapshot = buildGenerationSnapshot(board, pressurePlayer, pressureProfile, { dda: true, boosters: false });
const pressureTray = generateTray(board, pressurePlayer, pressureProfile, { dda: true, boosters: false }).map((piece) => piece.shape);
assert.equal(pressureTray.length, 3);
assert.equal(canPlaceWholeSet(board, pressureTray), true, 'pressure mode must not produce unfair instant death');
assert.ok(pressureTray.reduce((sum, shape) => sum + shape.difficulty, 0) >= 4.0, 'high mastery tray should keep meaningful difficulty');

assert.equal(toGenerationMode('safety', {}, {}, {}), 'assist');
assert.equal(toGenerationMode('skill', {}, {}, { playerStyle: 'aggressive' }), 'pressure');
assert.equal(toGenerationMode('combo', {}, {}, {}), 'neutral');
assert.ok(SHAPES.length >= 37);
console.log('generator-v33 passed');
