export function makeTelemetrySnapshot(state, metrics = null, extra = {}) {
  return {
    level: state.level,
    mode: state.mode,
    score: state.score,
    lines: state.lines,
    moves: state.moves,
    combo: state.combo,
    bestCombo: state.bestCombo,
    pressure: state.pressure ?? metrics?.danger ?? 0,
    boardHealth: metrics?.boardHealth ?? null,
    comboOpportunity: metrics?.comboOpportunity ?? null,
    futureSpaceScore: metrics?.futureSpaceScore ?? null,
    fragmentationScore: metrics?.fragmentationScore ?? null,
    playerStyle: state.playerStyle ?? null,
    recentClearHistory: state.recentClearHistory ?? [],
    moveQualityHistory: state.moveQualityHistory ?? [],
    recentTrayDifficulty: state.recentTrayDifficulty ?? [],
    recentComboHistory: state.recentComboHistory ?? [],
    recentValidMoveHistory: state.recentValidMoveHistory ?? [],
    recentDangerHistory: state.recentDangerHistory ?? [],
    recentFailRiskCount: state.recentFailRiskCount ?? null,
    masteryScore: state.masteryScore ?? null,
    riskPreference: state.riskPreference ?? null,
    ...extra
  };
}
