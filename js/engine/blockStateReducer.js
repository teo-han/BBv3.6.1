import { generateTray } from './blockPieceGenerator.js';
import { bestHint } from './blockHintSolver.js';
import { calculateScoreGain } from './blockScoringPolicy.js';
import { awardBoosts, applyBomb, applyLaser } from './blockBoostEngine.js';
import { analyzeBoard } from './blockAnalyzer.js';
import { adaptivePressure } from './blockDdaPolicy.js';
import { hasAnyMove, placeAndClear } from './blockRules.js';
import { makeTelemetrySnapshot } from './blockTelemetry.js';
import { appendManyRecent, appendRecent, derivePlayerModel, trayDifficulty, traySignature } from './blockPlayerModel.js';
import { boardToMask } from './boardMask.js';
import { placementEvalsMask } from './blockAnalyzer.js';
import { updateClearStreak, updateComboStreak, streakBoostReward } from '../core/streakEngine.js';
import { detectFlowState, detectFrustration, computeImprovementTrend } from '../core/dda.js';
import { xpGainForAction } from '../core/constants.js';

export function reduceDrop(state, action, services) {
  const { pieceIndex, row, col } = action;
  const piece = state.tray[pieceIndex];
  if (state.status !== 'playing' || !piece?.shape) return { state, effects: [] };
  const now = Date.now();
  const timeSinceLastMove = now - (state.lastMoveTimestamp ?? now);
  const hesitationSignal = timeSinceLastMove > 8000 ? 1 : timeSinceLastMove > 4000 ? 0.5 : 0;

  // Undo snapshot before mutation
  const undoSnapshot = {
    board: state.board.map(r => [...r]),
    tray: state.tray.map(p => p ? { ...p, shape: p.shape } : null),
    score: state.score, combo: state.combo, lines: state.lines,
    moves: state.moves, drought: state.drought,
    boosters: state.boosters ? { ...state.boosters } : undefined,
  };

  let placement;
  try {
    placement = placeAndClear(state.board, piece.shape, row, col, piece.color + 1);
  } catch {
    const invalid = state.invalid + 1;
    const breakCombo = services.settings?.breakComboOnInvalid ?? true;
    const next = deriveStatus({
      ...state, invalid, combo: breakCombo ? 0 : state.combo, hint: null,
      lastMoveTimestamp: now,
      hesitationHistory: appendRecent(state.hesitationHistory ?? [], hesitationSignal, 10),
      recentInvalidDrops: appendRecent(state.recentInvalidDrops, 1, 12),
      message: services.i18n.t('invalidDrop'),
    }, services.i18n);
    return { state: next, effects: [{ type: 'sound', id: 'bad' }, { type: 'event', name: 'invalid' }] };
  }

  const remainingTrayShapes = state.tray.map((p, index) => index === pieceIndex ? null : p?.shape).filter(Boolean);
  const comboMetrics = analyzeBoard(placement.board, remainingTrayShapes);
  const comboHeat = comboHeatFromRemainingTray(placement, comboMetrics);
  const gained = calculateScoreGain({
    placedCells: piece.shape.size, lines: placement.lineCount,
    comboBeforeMove: state.combo, perfectClear: placement.perfectClear,
    comboHeat, mode: state.mode,
    moveTimeSec: timeSinceLastMove < 30000 ? timeSinceLastMove / 1000 : null,
    setIndex: state.setCounter,
  });
  const tray = state.tray.slice();
  tray[pieceIndex] = null;
  const nextCombo = placement.lineCount > 0 ? state.combo + 1 : 0;

  // Streak updates
  const streak = updateClearStreak(state.streak ?? initStreak(), placement.lineCount);
  const comboStreak = updateComboStreak(streak, nextCombo);
  const multiplier = (services.settings?.streakBonus !== false && comboStreak.activeMultiplier > 1.0)
    ? comboStreak.activeMultiplier : 1.0;
  const adjustedGain = Math.round(gained * multiplier);

  // Check streak boost rewards
  const boostRewards = streakBoostReward(comboStreak, (state.moves ?? 0) + 1);

  let next = {
    ...state,
    board: placement.board,
    tray,
    score: state.score + adjustedGain,
    lines: state.lines + placement.lineCount,
    moves: state.moves + 1,
    combo: nextCombo,
    bestCombo: Math.max(state.bestCombo, nextCombo),
    drought: placement.lineCount > 0 ? 0 : state.drought + 1,
    invalid: 0,
    hint: null,
    lastClears: placement.clearCells,
    floatingText: floatingTextFor(placement, adjustedGain, nextCombo),
    visualEffectId: (state.visualEffectId ?? 0) + (placement.clearCells.length || placement.lineCount > 0 || placement.perfectClear ? 1 : 0),
    message: messageFor(placement, services.i18n),
    lastTraySignature: traySignature(state.tray),
    lastMoveTimestamp: now,
    undoSnapshot: (services.settings?.undoEnabled || services.settings?.boosters) ? undoSnapshot : null,
    hesitationHistory: appendRecent(state.hesitationHistory ?? [], hesitationSignal, 10),
    streak: comboStreak,
    recentClearHistory: appendRecent(state.recentClearHistory, placement.lineCount > 0 ? 1 : 0, 12),
    moveQualityHistory: appendRecent(state.moveQualityHistory, moveQuality(placement, comboMetrics), 12),
    recentInvalidDrops: appendRecent(state.recentInvalidDrops, 0, 12),
    recentComboHistory: appendRecent(state.recentComboHistory, nextCombo > 1 ? 1 : 0, 12),
    recentValidMoveHistory: appendRecent(state.recentValidMoveHistory, comboMetrics.legalPlacements ?? 0, 12),
    recentDangerHistory: appendRecent(state.recentDangerHistory, comboMetrics.danger ?? 0, 12),
    nearDeathCount: (state.nearDeathCount ?? 0) + ((comboMetrics.danger > 0.78 || (comboMetrics.legalPlacements ?? 99) <= 4) ? 1 : 0),
    // XP tracking
    xp: (state.xp ?? 0) + xpGainForAction({
      lines: placement.lineCount, combo: nextCombo,
      perfectClear: placement.perfectClear,
      isLevelComplete: false, isDaily: state.runKind === 'daily',
    }),
  };

  if (services.settings.boosters) {
    let boostState = awardBoosts(next.boosters, {
      lines: placement.lineCount, combo: next.combo,
      totalLines: next.lines, level: next.level, mode: next.mode,
    });
    // Apply streak boost rewards
    if (boostRewards) {
      for (const [type, count] of Object.entries(boostRewards)) {
        boostState = { ...boostState, [type]: Math.min((boostState[type] ?? 0) + count, 8) };
      }
    }
    next.boosters = boostState;
  }

  if (next.tray.every((p) => !p?.shape)) {
    next.setCounter += 1;
    next.tray = generateTray(next.board, derivePlayerModel(next), next.profile, services.settings);
    next.recentShapeNames = appendManyRecent(state.recentShapeNames, next.tray.map((p) => p?.shape?.name).filter(Boolean), 18);
    next.recentTrayDifficulty = appendRecent(state.recentTrayDifficulty, trayDifficulty(next.tray), 12);
  }

  next = deriveStatus(next, services.i18n);
  const effects = [
    { type: 'sound', id: soundForPlacement(placement, next.status) },
    { type: 'save' },
    { type: 'event', name: 'place' },
  ];
  if (boostRewards) effects.push({ type: 'streak_reward', rewards: boostRewards });

  return {
    state: next,
    effects,
    telemetry: makeTelemetrySnapshot(next, comboMetrics, { action: 'drop', lines: placement.lineCount, scoreGain: adjustedGain, combo: next.combo, multiplier }),
  };
}

// ── Undo ──────────────────────────────────────────────────────────────────
export function reduceUndo(state, services) {
  if (state.status !== 'playing' || !state.undoSnapshot) return { state, effects: [] };
  const snap = state.undoSnapshot;
  const next = {
    ...state,
    board: snap.board, tray: snap.tray,
    score: snap.score, combo: snap.combo, lines: snap.lines,
    moves: snap.moves, drought: snap.drought,
    boosters: snap.boosters ? { ...snap.boosters, undo: Math.max(0, (snap.boosters.undo ?? 0) - 1) } : state.boosters,
    undoSnapshot: null,
    hint: null, message: services.i18n.t('undoUsed'),
  };
  return { state: next, effects: [{ type: 'sound', id: 'boost' }, { type: 'save' }, { type: 'event', name: 'undo' }] };
}

// ── Pause / Resume ─────────────────────────────────────────────────────
export function reducePause(state) {
  if (state.status !== 'playing') return { state, effects: [] };
  return { state: { ...state, status: 'paused', pausedAt: Date.now() }, effects: [{ type: 'sound', id: 'pause' }] };
}

export function reduceResume(state) {
  if (state.status !== 'paused') return { state, effects: [] };
  const pausedMs = Date.now() - (state.pausedAt ?? Date.now());
  return { state: { ...state, status: 'playing', pausedAt: null, totalPausedMs: (state.totalPausedMs ?? 0) + pausedMs }, effects: [{ type: 'sound', id: 'resume' }] };
}

export function reduceHint(state, services) {
  if (!services.settings.boosters || state.boosters.hint <= 0 || state.status !== 'playing') return { state, effects: [] };
  const hint = bestHint(state.board, state.tray);
  if (!hint) return { state: { ...state, message: services.i18n.t('noHint') }, effects: [{ type: 'sound', id: 'bad' }, { type: 'event', name: 'boost' }], telemetry: makeTelemetrySnapshot(state, state.metrics, { action: 'hint', found: false }) };
  const next = { ...state, boosters: { ...state.boosters, hint: Math.max(0, state.boosters.hint - 1) }, hint, message: hint.reasonKey ? services.i18n.t(hint.reasonKey) : services.i18n.t('hintReady') };
  return { state: next, effects: [{ type: 'sound', id: 'boost' }, { type: 'save' }, { type: 'event', name: 'boost' }], telemetry: makeTelemetrySnapshot(next, state.metrics, { action: 'hint', found: true }) };
}

export function reduceShuffle(state, services) {
  if (!services.settings.boosters || state.boosters.shuffle <= 0 || state.status !== 'playing') return { state, effects: [] };
  const player = derivePlayerModel({ ...state, setCounter: state.setCounter + 17, drought: Math.max(state.drought, 2) });
  const tray = generateTray(state.board, player, state.profile, services.settings);
  const next = deriveStatus({ ...state, tray, setCounter: state.setCounter + 1, combo: 0, hint: null, boosters: { ...state.boosters, shuffle: Math.max(0, state.boosters.shuffle - 1) }, message: services.i18n.t('shuffleUsed'), recentShapeNames: appendManyRecent(state.recentShapeNames, tray.map((p) => p?.shape?.name).filter(Boolean), 18), recentTrayDifficulty: appendRecent(state.recentTrayDifficulty, trayDifficulty(tray), 12) }, services.i18n);
  return { state: next, effects: [{ type: 'sound', id: 'boost' }, { type: 'save' }, { type: 'event', name: 'boost' }], telemetry: makeTelemetrySnapshot(next, next.metrics, { action: 'shuffle' }) };
}

export function reduceBoost(state, type, services) {
  if (!services.settings.boosters || state.status !== 'playing' || state.boosters[type] <= 0) return { state, effects: [] };
  const result = type === 'laser' ? applyLaser(state.board) : type === 'bomb' ? applyBomb(state.board) : null;
  if (!result || result.cleared <= 0) {
    return { state: { ...state, message: services.i18n.t('noBoostTarget') }, effects: [{ type: 'sound', id: 'bad' }, { type: 'event', name: 'boost' }] };
  }
  const nextBoosters = { ...state.boosters, [type]: Math.max(0, state.boosters[type] - 1) };
  let next = { ...state, board: result.board, score: state.score + result.scoreGain, combo: 0, hint: null, boosters: nextBoosters, lastClears: result.cells, floatingText: `+${result.scoreGain}`, visualEffectId: (state.visualEffectId ?? 0) + 1, message: services.i18n.t(`${type}Used`) };
  next = deriveStatus(next, services.i18n);
  // Refresh metrics after board change
  next = deriveRuntimeState(next);
  return { state: next, effects: [{ type: 'sound', id: 'bigClear' }, { type: 'save' }, { type: 'event', name: 'boost' }], telemetry: makeTelemetrySnapshot(next, next.metrics, { action: type, cleared: result.cleared, scoreGain: result.scoreGain }) };
}

export function deriveStatus(state, i18n) {
  let next = { ...state };
  if (next.status !== 'playing') return next;
  if (next.mode === 'level') {
    const linesReached = next.lines >= (next.profile?.targetLines ?? Infinity);
    const scoreReached = next.score >= (next.profile?.targetScore ?? Infinity);
    if (linesReached || scoreReached) {
      next.status = 'complete';
      next.message = i18n.t('levelComplete');
      next.completionReason = linesReached ? 'lines' : 'score';
    }
  }
  if (next.tray.length === 0 || !hasAnyMove(next.board, next.tray)) {
    if (next.status === 'playing') {
      next.status = 'gameOver';
      next.message = i18n.t('gameOver');
    }
  }
  return next;
}

export function deriveRuntimeState(state) {
  const shapes = state.tray.map((piece) => piece?.shape).filter(Boolean);
  const metrics = analyzeBoard(state.board, shapes);
  const model = derivePlayerModel(state);
  const pressure = adaptivePressure(metrics, model);
  const flow = detectFlowState(model, metrics);
  const frust = detectFrustration(model);
  const trend = computeImprovementTrend(state.moveQualityHistory);
  return {
    ...state, pressure, metrics,
    playerStyle: model.playerStyle, masteryScore: model.masteryScore,
    riskPreference: model.riskPreference, recentFailRiskCount: model.recentFailRiskCount,
    averageValidMoves: model.averageValidMoves, recentComboRate: model.recentComboRate,
    isFlowState: flow.isFlowing, flowIntensity: flow.flowIntensity,
    isFrustrated: frust.isFrustrated, frustrationScore: frust.frustrationScore,
    improvementTrend: trend,
  };
}

// ── Game over analizi ─────────────────────────────────────────────────────
export function deriveGameOverAnalysis(state) {
  const shapes = state.tray.map(p => p?.shape).filter(Boolean);
  if (!shapes.length) return null;
  const mask = boardToMask(state.board);
  const analysis = { couldHavePlaced: [], bestMissedMove: null };
  for (let i = 0; i < state.tray.length; i++) {
    const piece = state.tray[i];
    if (!piece?.shape) continue;
    const evals = placementEvalsMask(mask, piece.shape, 3);
    if (evals.length) {
      analysis.couldHavePlaced.push({ pieceIndex: i, topEval: evals[0] });
      if (!analysis.bestMissedMove || evals[0].score > analysis.bestMissedMove.score) {
        analysis.bestMissedMove = { pieceIndex: i, ...evals[0] };
      }
    }
  }
  return analysis;
}

// ── Yardımcı fonksiyonlar ─────────────────────────────────────────────────
function initStreak() {
  return { currentClearStreak: 0, bestClearStreak: 0, activeMultiplier: 1.0,
    currentComboStreak: 0, bestComboStreak: 0,
    dailyStreak: 0, longestDailyStreak: 0, lastPlayDate: null,
    totalDaysPlayed: 0, lastStreakBreakDate: null };
}

function comboHeatFromRemainingTray(placement, comboMetrics) {
  return Math.max(0, Math.min(1,
    Math.min(1, placement.lineCount / 3) * 0.30 +
    (comboMetrics.clearPotential ?? comboMetrics.oneMoveClearPotential ?? 0) * 0.22 +
    (comboMetrics.twoStepComboPotential ?? 0) * 0.24 +
    (comboMetrics.futureSpaceScore ?? comboMetrics.largestEmptyRegionRatio ?? 0) * 0.14 -
    (comboMetrics.deadPocketPenalty ?? 0) * 0.10));
}

function moveQuality(placement, metrics) {
  return Math.max(0, Math.min(1,
    Math.min(1, placement.lineCount / 3) * 0.35 +
    (metrics.comboOpportunity ?? 0) * 0.24 +
    (metrics.boardHealth ?? 0.5) * 0.26 +
    (metrics.futureSpaceScore ?? 0) * 0.15));
}

function soundForPlacement(result, status) {
  if (status === 'complete') return 'win';
  if (status === 'gameOver') return 'gameOver';
  if (result.lineCount >= 2 || result.perfectClear) return 'bigClear';
  if (result.lineCount > 0) return 'clear';
  return 'place';
}

function floatingTextFor(result, gained, combo) {
  if (result.perfectClear) return `PERFECT +${gained}`;
  if (result.lineCount >= 3) return `MEGA +${gained}`;
  if (combo > 1 && result.lineCount > 0) return `COMBO x${combo}`;
  if (result.lineCount > 0) return `+${gained}`;
  return '';
}

function messageFor(result, i18n) {
  if (result.perfectClear) return i18n.t('perfect');
  if (result.lineCount >= 3) return i18n.t('mega');
  if (result.lineCount > 0) return i18n.t('clear');
  return i18n.t('setup');
}

// Backward-compatible names
export const handleDrop = reduceDrop;
export const requestHint = reduceHint;
export function applyBoost(state, type) { return type === 'laser' ? applyLaser(state.board) : type === 'bomb' ? applyBomb(state.board) : null; }
