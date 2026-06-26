export function derivePlayerModel(state = {}) {
  const clears = state.recentClearHistory ?? [];
  const qualities = state.moveQualityHistory ?? [];
  const combos = state.recentComboHistory ?? [];
  const invalidDrops = state.recentInvalidDrops ?? [];
  const validMoves = state.recentValidMoveHistory ?? [];
  const dangers = state.recentDangerHistory ?? [];

  const recentClears = clears.slice(-10);
  const recentQuality = qualities.slice(-10);
  const recentCombos = combos.slice(-10);
  const recentInvalids = invalidDrops.slice(-10);
  const recentValidMoves = validMoves.slice(-10);
  const recentDangers = dangers.slice(-10);

  const clearRate = average(recentClears, fallbackClearRate(state));
  const comboRate = average(recentCombos, Math.min(1, (state.bestCombo ?? 0) / Math.max(2, (state.moves ?? 1) * 0.35)));
  const avgMoveQuality = average(recentQuality, fallbackMoveQuality(state, clearRate));
  const invalidRate = average(recentInvalids, Math.min(1, (state.invalid ?? 0) / 3));
  const averageValidMoves = average(recentValidMoves, state.metrics?.legalPlacements ?? 12);
  const dangerAverage = average(recentDangers, state.metrics?.danger ?? 0.45);
  const failRiskCount = countFailRisk(recentValidMoves, recentDangers, state.nearDeathCount ?? 0);
  const scoreVelocity = (state.score ?? 0) / Math.max(1, state.moves ?? 1);
  const masteryScore = computeMasteryScore({ clearRate, comboRate, avgMoveQuality, averageValidMoves, dangerAverage, bestCombo: state.bestCombo ?? 0 });
  const riskPreference = computeRiskPreference({ dangerAverage, clearRate, comboRate, averageValidMoves, drought: state.drought ?? 0 });
  const improvementTrend = computeImprovementTrend(state.moveQualityHistory);
  const playerStyle = classifyPlayerStyle({ clearRate, comboRate, avgMoveQuality, masteryScore, riskPreference, failRiskCount, drought: state.drought ?? 0, invalidRate, recentClearHistory: clears, recentComboHistory: combos });

  return {
    improvementTrend,
    level: state.level,
    mode: state.mode,
    setCounter: state.setCounter,
    score: state.score,
    moves: state.moves,
    lines: state.lines,
    drought: state.drought,
    invalid: state.invalid,
    bestCombo: state.bestCombo,
    targetLines: state.profile?.targetLines ?? state.targetLines,
    targetCombo: state.profile?.targetCombo ?? state.targetCombo,
    sessionMoveCount: state.moves ?? 0,
    comboDrought: state.drought ?? 0,
    recentClearRate: clearRate,
    recentComboRate: comboRate,
    recentFailRiskCount: failRiskCount,
    recentInvalidRate: invalidRate,
    averageValidMoves,
    averageMoveQuality: avgMoveQuality,
    scoreVelocity,
    masteryScore,
    riskPreference,
    recentTrayDifficulty: state.recentTrayDifficulty ?? [],
    recentShapeNames: state.recentShapeNames ?? [],
    recentInvalidDrops: state.recentInvalidDrops ?? [],
    recentComboHistory: state.recentComboHistory ?? [],
    recentValidMoveHistory: state.recentValidMoveHistory ?? [],
    recentDangerHistory: state.recentDangerHistory ?? [],
    nearDeathCount: state.nearDeathCount ?? 0,
    dailySeed: state.dailySeed ?? null,
    dailyDate: state.dailyDate ?? null,
    runKind: state.runKind ?? state.mode,
    playerStyle
  };
}

export function derivePlayerProfile(state = {}) {
  return derivePlayerModel(state);
}

export function appendRecent(list, value, limit = 12) {
  return [...(list ?? []), value].slice(-limit);
}

export function appendManyRecent(list, values = [], limit = 12) {
  return [...(list ?? []), ...values.filter((value) => value !== undefined && value !== null)].slice(-limit);
}

export function traySignature(tray = []) {
  return tray.map((piece) => piece?.shape?.name ?? '-').join('|');
}

export function trayDifficulty(tray = []) {
  const shapes = tray.map((piece) => piece?.shape).filter(Boolean);
  return shapes.length ? shapes.reduce((sum, shape) => sum + (shape.difficulty ?? shape.size ?? 1), 0) / shapes.length : 0;
}

function fallbackClearRate(state) {
  return Math.max(0, Math.min(1, (state.lines ?? 0) / Math.max(1, (state.moves ?? 1) * 1.5)));
}

function fallbackMoveQuality(state, clearRate) {
  return Math.max(0.12, Math.min(0.90,
    0.45 + clearRate * 0.30 + Math.min(0.12, (state.bestCombo ?? 0) * 0.025) - Math.min(0.28, (state.drought ?? 0) * 0.055) - Math.min(0.16, (state.invalid ?? 0) * 0.05)
  ));
}

function computeMasteryScore({ clearRate, comboRate, avgMoveQuality, averageValidMoves, dangerAverage, bestCombo }) {
  return clamp(
    clearRate * 0.24 +
    comboRate * 0.22 +
    avgMoveQuality * 0.28 +
    Math.min(1, averageValidMoves / 26) * 0.12 +
    Math.min(1, bestCombo / 7) * 0.10 -
    Math.max(0, dangerAverage - 0.72) * 0.18
  );
}

function computeRiskPreference({ dangerAverage, clearRate, comboRate, averageValidMoves, drought }) {
  return clamp(
    dangerAverage * 0.34 +
    comboRate * 0.26 +
    clearRate * 0.16 +
    (1 - Math.min(1, averageValidMoves / 28)) * 0.14 -
    Math.min(1, drought / 5) * 0.18
  );
}

function classifyPlayerStyle({ clearRate, comboRate, avgMoveQuality, masteryScore, riskPreference, failRiskCount, drought, invalidRate }) {
  if (failRiskCount >= 3 || drought >= 4 || invalidRate > 0.34 || avgMoveQuality < 0.36) return 'safe';
  if (masteryScore > 0.63 && (comboRate > 0.26 || clearRate > 0.48) && riskPreference > 0.28) return 'aggressive';
  if (avgMoveQuality > 0.72 && clearRate > 0.42) return 'aggressive';
  return 'balanced';
}

function countFailRisk(validMoves, dangers, explicitNearDeath) {
  let count = Math.min(6, explicitNearDeath);
  for (const value of validMoves) if (Number.isFinite(value) && value <= 4) count++;
  for (const danger of dangers) if (Number.isFinite(danger) && danger >= 0.78) count++;
  return Math.min(8, count);
}

function computeImprovementTrend(qualityHistory) {
  const hist = (qualityHistory ?? []).filter(v => Number.isFinite(v));
  if (hist.length < 6) return 0;
  const recent = hist.slice(-4);
  const earlier = hist.slice(-8, -4);
  if (!earlier.length) return 0;
  const rAvg = average(recent);
  const eAvg = average(earlier);
  return Math.max(-1, Math.min(1, (rAvg - eAvg) * 5));
}

function average(values, fallback = 0) {
  const filtered = values.filter((value) => Number.isFinite(value));
  if (!filtered.length) return fallback;
  return filtered.reduce((sum, value) => sum + value, 0) / filtered.length;
}

function clamp(value) {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}
