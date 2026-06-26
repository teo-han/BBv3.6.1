import { boardToMask, boardHashMask } from '../engine/boardMask.js';
import { adaptivePressure, targetSetDifficulty, selectTargetPolicy } from '../engine/blockDdaPolicy.js';
import { generateTray as generateTrayV2 } from '../engine/blockPieceGenerator.js';
import { bestHint as bestHintV2 } from '../engine/blockHintSolver.js';
import { canPlaceWholeSet as canPlaceWholeSetV2, simulateBestSequence as simulateBestSequenceV2 } from '../engine/blockSearch.js';
import { analyzeMask, analyzeFast } from '../engine/blockAnalyzer.js';
import { DDA_TUNING } from '../engine/blockTuning.js';
import { hashDailySeed, hashGameSeed } from './rng.js';
import {
  FLOW_MIN_COMBO_RATE, FLOW_MIN_CLEAR_RATE,
  FLOW_MIN_MASTERY, FLOW_MIN_BOARD_HEALTH,
} from './constants.js';

// ── Remote tuning state ────────────────────────────────────────────────────
let _activeTuning = { ...DDA_TUNING };

export function applyRemoteTuning(overrides = {}) {
  const safe = {};
  for (const key of Object.keys(DDA_TUNING)) {
    if (key in overrides && typeof overrides[key] === 'number') {
      const v = overrides[key];
      if (Number.isFinite(v) && v >= 0 && v <= 100) safe[key] = v;
    }
  }
  _activeTuning = { ...DDA_TUNING, ...safe };
  return _activeTuning;
}

export function resetTuning() { _activeTuning = { ...DDA_TUNING }; }
export function getActiveTuning() { return _activeTuning; }

// ── Temel DDA fonksiyonları ────────────────────────────────────────────────
export function pressureFor(metrics, player) { return adaptivePressure(metrics, player); }
export function targetDifficulty(profile, pressure, player) { return targetSetDifficulty(profile, pressure, player); }

// ── Daily seed determinizm fix ────────────────────────────────────────────
export function generateTray(board, player, profile, settings) {
  if (player.runKind === 'daily' || player.mode === 'daily') {
    const mask = boardToMask(board);
    const dailySeed = hashDailySeed(player.dailySeed, player.dailyDate, player.setCounter, boardHashMask(mask));
    return generateTrayV2(board, { ...player, _forceSeed: dailySeed }, profile, settings);
  }
  return generateTrayV2(board, player, profile, settings);
}

// ── Frame drop önleme ─────────────────────────────────────────────────────
export function pregenerateNextTray(board, player, profile, settings) {
  try { return generateTray(board, player, profile, settings); }
  catch { return null; }
}

// ── Hint sistemi ───────────────────────────────────────────────────────────
export function bestHint(board, pieces) { return bestHintV2(board, pieces); }
export function canPlaceWholeSet(board, shapes) { return canPlaceWholeSetV2(boardToMask(board), shapes); }
export function simulateBestSequence(board, shapes, depth = 3) { return simulateBestSequenceV2(boardToMask(board), shapes, depth); }
export function analyzeForDda(board, shapes = []) { return analyzeMask(boardToMask(board), shapes); }

// ── Flow State tespiti ─────────────────────────────────────────────────────
export function detectFlowState(player, metrics = {}) {
  const recentCombo = (player.recentComboHistory ?? []).slice(-5);
  const recentClear = (player.recentClearHistory ?? []).slice(-5);
  if (recentCombo.length < 3 || recentClear.length < 3) return { isFlowing: false, flowIntensity: 0 };
  const avgCombo = average(recentCombo);
  const avgClear = average(recentClear);
  const mastery = player.masteryScore ?? 0;
  const boardOk = (metrics.boardHealth ?? 0) > FLOW_MIN_BOARD_HEALTH;
  const isFlowing = avgCombo >= FLOW_MIN_COMBO_RATE && avgClear >= FLOW_MIN_CLEAR_RATE && mastery >= FLOW_MIN_MASTERY && (player.drought ?? 0) === 0 && boardOk;
  const flowIntensity = isFlowing ? Math.min(1, avgCombo * 0.40 + avgClear * 0.30 + mastery * 0.20 + (boardOk ? 0.10 : 0)) : 0;
  return { isFlowing, flowIntensity };
}

// ── Frustration tespiti ────────────────────────────────────────────────────
export function detectFrustration(player) {
  const drought = player.drought ?? 0;
  const invalidRate = player.recentInvalidRate ?? 0;
  const failRisk = player.recentFailRiskCount ?? 0;
  const hesitation = average(player.hesitationHistory ?? [], 0);
  const decliningQuality = (player.improvementTrend ?? 0) < -0.20;
  const signals = { longDrought: drought >= 4, highInvalidRate: invalidRate > 0.35, highFailRisk: failRisk >= 3, hesitating: hesitation > 0.6, decliningQuality, multipleRestarts: (player.sessionRestarts ?? 0) >= 2 };
  const signalCount = Object.values(signals).filter(Boolean).length;
  const isFrustrated = signalCount >= 2;
  const frustrationScore = Math.min(1, drought * 0.06 + invalidRate * 0.25 + (failRisk / 8) * 0.20 + hesitation * 0.18 + (decliningQuality ? 0.15 : 0) + (player.sessionRestarts ?? 0) * 0.08);
  return { isFrustrated, frustrationScore, signals, recommendation: isFrustrated ? 'force_assist' : frustrationScore > 0.35 ? 'lean_assist' : 'normal' };
}

// ── İyileşme trendi ──────────────────────────────────────────────────────
export function computeImprovementTrend(moveQualityHistory = []) {
  const hist = moveQualityHistory.filter(v => Number.isFinite(v));
  if (hist.length < 6) return 0;
  const recent = hist.slice(-4);
  const earlier = hist.slice(-8, -4);
  if (!earlier.length) return 0;
  const rAvg = average(recent);
  const eAvg = average(earlier);
  return Math.max(-1, Math.min(1, (rAvg - eAvg) * 5));
}

// ── DDA kalibrasyon raporu ──────────────────────────────────────────────
export function ddaCalibrationReport(board, shapes, player, profile) {
  const mask = boardToMask(board);
  const metrics = analyzeMask(mask, shapes);
  const policy = selectTargetPolicy(metrics, player, profile ?? {}, { dda: true });
  const flow = detectFlowState(player, analyzeFast(mask));
  const frust = detectFrustration(player);
  const trend = computeImprovementTrend(player.moveQualityHistory);
  return {
    timestamp: Date.now(), level: player.level, mode: player.mode, moves: player.moves,
    policy: { pressure: policy.pressure, assistNeed: policy.assistNeed, masteryPush: policy.masteryPush, targetMode: policy.targetMode, difficulty: targetSetDifficulty(profile ?? {}, policy.pressure, player) },
    board: { danger: metrics.danger, boardHealth: metrics.boardHealth, fillRatio: metrics.fillRatio, comboOpportunity: metrics.comboOpportunity, legalPlacements: metrics.legalPlacements, reserve3x3: metrics.reserve3x3, fragmentationScore: metrics.fragmentationScore },
    player: { style: player.playerStyle, mastery: player.masteryScore, clearRate: player.recentClearRate, comboRate: player.recentComboRate, drought: player.drought, improvementTrend: trend },
    states: { isFlowState: flow.isFlowing, flowIntensity: flow.flowIntensity, isFrustrated: frust.isFrustrated, frustrationScore: frust.frustrationScore, activeTuning: _activeTuning !== DDA_TUNING ? 'remote_override' : 'default' },
  };
}

// ── Basınç özeti (UI için) ──────────────────────────────────────────────
export function pressureSummary(board, shapes, player) {
  const mask = boardToMask(board);
  const metrics = analyzeMask(mask, shapes);
  const policy = selectTargetPolicy(metrics, player, {}, { dda: true });
  const fast = analyzeFast(mask);
  const flow = detectFlowState(player, fast);
  const frust = detectFrustration(player);
  return { pressure: policy.pressure, assistNeed: policy.assistNeed, masteryPush: policy.masteryPush, targetMode: policy.targetMode, isFlowState: flow.isFlowing, isFrustrated: frust.isFrustrated, boardHealth: fast.boardHealth, danger: fast.danger, comboOpportunity: fast.comboOpportunity };
}

function average(arr, fallback = 0) {
  const f = (arr ?? []).filter(v => Number.isFinite(v));
  return f.length ? f.reduce((a, b) => a + b, 0) / f.length : fallback;
}
