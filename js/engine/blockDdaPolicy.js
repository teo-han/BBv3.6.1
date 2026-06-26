import { DDA_TUNING } from './blockTuning.js';
import { analyzeMask } from './blockAnalyzer.js';

export function computeBoardPressure(metrics) {
  const legalPlacements = metrics.legalPlacements ?? metrics.validMoveCount ?? 0;
  const legalScarcity = legalPlacements <= 0 ? 1 : 1 - Math.min(1, legalPlacements / 84);
  const moveStarvation = legalPlacements < 10 ? (10 - legalPlacements) / 10 : 0;
  const noReserve = metrics.reserve3x3 || metrics.reserve3x3Count > 0 ? 0 : 1;
  const fragmentation = metrics.fragmentationScore ?? metrics.deadZoneRisk ?? 0;
  const deadPocket = metrics.deadPocketPenalty ?? metrics.deadZoneRisk ?? 0;
  const boardHealthRelief = metrics.boardHealthScore ?? metrics.boardHealth ?? 0;
  return clamp(
    (metrics.fillRatio ?? metrics.occupancyRatio ?? 0) * 0.22 +
    fragmentation * 0.18 +
    deadPocket * 0.18 +
    legalScarcity * 0.18 +
    moveStarvation * 0.12 +
    noReserve * 0.08 -
    (metrics.clearPotential ?? metrics.oneMoveClearPotential ?? 0) * 0.07 -
    (metrics.comboOpportunity ?? 0) * 0.08 -
    boardHealthRelief * 0.04
  );
}

export function computePlayerPressure(player) {
  const drought = Math.min(1, (player.comboDrought ?? player.drought ?? 0) / 5);
  const invalid = clamp(player.recentInvalidRate ?? Math.min(1, (player.invalid ?? 0) / 3));
  const lowMoveQuality = clamp(1 - (player.averageMoveQuality ?? 0.5));
  const lowClearRate = clamp(0.5 - (player.recentClearRate ?? 0.25));
  const lowComboRate = clamp(0.35 - (player.recentComboRate ?? 0));
  const nearDeath = Math.min(1, (player.recentFailRiskCount ?? player.nearDeathCount ?? 0) / 4);
  return clamp(drought * 0.23 + invalid * 0.17 + lowMoveQuality * 0.22 + lowClearRate * 0.11 + lowComboRate * 0.08 + nearDeath * 0.15);
}

export function computeSessionPressure(player, metrics = {}) {
  const progress = player.mode === 'endless'
    ? Math.min(1, (player.moves ?? 0) / 160) * 0.42
    : Math.min(1, (player.lines ?? 0) / Math.max(1, player.targetLines ?? 1));
  const fatigue = player.mode === 'endless' ? Math.min(DDA_TUNING.endlessFatigueCap, (player.moves ?? 0) / 900) : 0;
  const masteryRelief = metrics.clearPlacements >= 5 && metrics.comboOpportunity >= 0.62 ? DDA_TUNING.masteryClearRelief
    : metrics.twoStepComboPotential >= 0.55 && (player.drought ?? 0) === 0 ? DDA_TUNING.masterySetupRelief
    : 0;
  const masteryPush = computeMasteryPush(metrics, player) * -0.08;
  return clamp(fatigue + (1 - progress) * 0.05 - masteryRelief + masteryPush);
}

export function computeAssistNeed(metrics, player) {
  const boardPressure = computeBoardPressure(metrics);
  const playerPressure = computePlayerPressure(player);
  const legalPlacements = metrics.legalPlacements ?? metrics.validMoveCount ?? 0;
  const lowRoutes = (metrics.routeDiversity ?? metrics.pieceFitEntropy ?? 0.5) < 0.22 ? 0.12 : 0;
  const reserveMissing = metrics.reserve3x3 || metrics.reserve3x3Count > 0 ? 0 : 0.08;
  return clamp(boardPressure * 0.48 + playerPressure * 0.36 + (legalPlacements <= 6 ? 0.18 : 0) + lowRoutes + reserveMissing);
}

export function computeMasteryPush(metrics, player) {
  const mastery = player.masteryScore ?? 0;
  const style = player.playerStyle === 'aggressive' ? 0.14 : player.playerStyle === 'safe' ? -0.08 : 0;
  const boardSafe = (metrics.boardHealthScore ?? metrics.boardHealth ?? 0.5) > 0.58 ? 0.09 : -0.06;
  const combo = Math.min(0.18, (player.recentComboRate ?? 0) * 0.32 + Math.min(0.12, (player.bestCombo ?? 0) / 50));
  const clear = Math.min(0.12, (player.recentClearRate ?? 0) * 0.22);
  const droughtPenalty = Math.min(0.16, (player.drought ?? 0) * 0.04);
  return clamp(mastery * 0.42 + style + boardSafe + combo + clear - droughtPenalty);
}

export function adaptivePressure(metrics, player) {
  return clamp(
    computeBoardPressure(metrics) * DDA_TUNING.boardPressureWeight +
    computePlayerPressure(player) * DDA_TUNING.playerPressureWeight +
    computeSessionPressure(player, metrics) * DDA_TUNING.sessionPressureWeight -
    (metrics.comboOpportunity ?? 0) * DDA_TUNING.comboOpportunityRelief * 0.25 -
    (metrics.twoStepComboPotential ?? 0) * DDA_TUNING.twoStepRelief * 0.25
  );
}

export function targetSetDifficulty(profile, pressure, player) {
  const base = 5.2 + (profile.difficulty ?? 0.2) * 18.0;
  const pressureRelief = pressure * 8.2;
  const droughtRelief = Math.min(4, player.drought ?? 0) * 1.05;
  const comboConfidence = Math.min(1.35, (player.bestCombo ?? 0) / Math.max(1, profile.targetCombo ?? 1));
  const masteryPush = comboConfidence >= 1 && (player.drought ?? 0) === 0 ? 2.1 : 0;
  const profilePush = (player.masteryScore ?? 0) * 1.7 + (player.riskPreference ?? 0) * 0.7;
  const stylePush = player.playerStyle === 'aggressive' ? 1.1 : player.playerStyle === 'safe' ? -1.0 : 0;
  const latePush = player.mode === 'endless'
    ? Math.min(1, (player.moves ?? 0) / 95) * 4.5
    : Math.min(1, (player.lines ?? 0) / Math.max(1, profile.targetLines ?? 1)) * 2.2;
  return clampRange(base - pressureRelief - droughtRelief + masteryPush + profilePush + stylePush + latePush, 3.2, 34);
}

export function shouldForceComboFriendly(metrics, player, profile) {
  return (player.drought ?? 0) >= 1 ||
    metrics.comboOpportunity < 0.46 ||
    metrics.twoStepComboPotential < 0.38 ||
    (player.mode === 'level' && (player.bestCombo ?? 0) < (profile.targetCombo ?? 1));
}

export function selectTargetPolicy(metrics, player, profile = {}, settings = { dda: true }) {
  if (settings?.dda === false) {
    return {
      pressure: adaptivePressure(metrics, player),
      targetMode: 'balanced',
      assistNeed: 0,
      masteryPush: 0,
      wholeSetGuarantee: 'strict',
      largePieceAllowance: 0.42,
      comboBridgeAllowance: 0.36,
      randomnessTemperature: 1.0,
      repetitionPenaltyWeight: 0.55
    };
  }

  const pressure = adaptivePressure(metrics, player);
  const assistNeed = computeAssistNeed(metrics, player);
  const masteryPush = computeMasteryPush(metrics, player);
  const wantsCombo = shouldForceComboFriendly(metrics, player, profile);
  const legalPlacements = metrics.legalPlacements ?? metrics.validMoveCount ?? 0;
  let mode = 'balanced';
  if (assistNeed > 0.68 || pressure > 0.72 || legalPlacements <= 4 || !(metrics.reserve3x3 || metrics.reserve3x3Count > 0)) mode = 'safety';
  else if (wantsCombo && assistNeed < 0.78) mode = 'combo';
  else if (masteryPush > 0.58 && pressure < 0.50 && player.playerStyle !== 'safe') mode = 'skill';

  const largePieceAllowance = clamp(0.25 + masteryPush * 0.42 - assistNeed * 0.34 + (mode === 'skill' ? 0.18 : 0));
  const comboBridgeAllowance = clamp(0.35 + (wantsCombo ? 0.30 : 0) + assistNeed * 0.12 - (mode === 'skill' ? 0.08 : 0));
  const randomnessTemperature = clampRange(0.82 + (mode === 'skill' ? 0.20 : 0) - assistNeed * 0.18 + (settings?.dda ? 0 : 0.08), 0.62, 1.18);
  const wholeSetGuarantee = selectWholeSetGuaranteeLevel(settings, pressure, mode);

  return {
    pressure,
    targetMode: mode,
    assistNeed,
    masteryPush,
    wholeSetGuarantee,
    largePieceAllowance,
    comboBridgeAllowance,
    randomnessTemperature,
    repetitionPenaltyWeight: clamp(0.62 + assistNeed * 0.30 + masteryPush * 0.18)
  };
}

export function targetMode(metrics, pressure, player, profile) {
  const policy = selectTargetPolicy({ ...metrics }, { ...player }, profile, { dda: true });
  if (pressure > 0.72 || metrics.legalPlacements <= 4 || !metrics.reserve3x3) return 'safety';
  return policy.targetMode;
}

export function selectWholeSetGuaranteeLevel(settings, pressure, mode) {
  if (settings?.dda === false) return 'strict';
  if (mode === 'skill' && pressure < 0.42) return 'soft';
  return 'strict';
}

export function pressureForBoard(maskRows, shapes, player) {
  return adaptivePressure(analyzeMask(maskRows, shapes), player);
}

function clamp(v) { return Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0)); }
function clampRange(v, min, max) { return Math.max(min, Math.min(max, Number.isFinite(v) ? v : min)); }
