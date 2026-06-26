export const DDA_TUNING = Object.freeze({
  dangerWeight: 0.46,
  legalScarcityWeight: 0.20,
  moveStarvationWeight: 0.18,
  droughtWeight: 0.12,
  invalidWeight: 0.10,
  reservePenalty: 0.08,
  comboNeed: 0.10,
  endlessFatigueCap: 0.20,
  masteryClearRelief: 0.07,
  masterySetupRelief: 0.045,
  comboOpportunityRelief: 0.16,
  twoStepRelief: 0.10,
  oneMoveRelief: 0.06,
  boardPressureWeight: 0.55,
  playerPressureWeight: 0.30,
  sessionPressureWeight: 0.15,
  lowPressureCandidateBreadth: 8,
  midPressureCandidateBreadth: 11,
  highPressureCandidateBreadth: 14,
  finalistBreadth: 6,
  deepFinalistBreadth: 2,
  fastWholeSetRoot: 8,
  fastWholeSetChild: 10,
  budgetWholeSetRoot: 14,
  budgetWholeSetChild: 18,
  fullWholeSetRoot: 22,
  fullWholeSetChild: 26,
  routeLiteLimit: 6,
  routeFullLimit: 24,
  cacheLimit: 5200
});

// Node timing is intentionally looser than mobile frame budgets because this test
// includes 800 full tray generations plus whole-set verification in one process.
export const PERF_TARGETS = Object.freeze({
  // Legacy 800-tray probe intentionally covers mixed boards, DDA on/off paths,
  // whole-set verification and the 37-piece reference-inspired pool in one Node process.
  // These thresholds are stability guards, not mobile frame budgets.
  trayProbeTargetMs800: 28000,
  wholeSetTargetRatio: 0.998,
  mobileTrayP95Ms: 8,
  mobileTrayWorstMs: 16,
  nodeTrayP95Ms: 140,
  nodeTrayWorstMs: 500,
  activeTrayProbeTargetMs240: 8500,
  activeNodeTrayP95Ms: 110,
  activeNodeTrayWorstMs: 420
});
