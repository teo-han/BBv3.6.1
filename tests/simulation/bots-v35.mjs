import { performance } from 'node:perf_hooks';
import { levelProfile } from '../../js/core/levels.js';
import { generateTray } from '../../js/core/dda.js';
import { createEmptyBoard } from '../../js/core/rules.js';
import {
  applyPlacementMask,
  canPlaceAnywhereMask,
  colFillCountsMask,
  countBits,
  createMaskBoard,
  floodLargestEmptyMask,
  hasEmptySquareMask,
  legalPlacementsMask,
  maskToBoard,
  rowFillCountsMask
} from '../../js/engine/boardMask.js';

export const BOT_TYPES_V35 = Object.freeze(['random', 'safe', 'greedyClear', 'combo', 'aggressive', 'holeMaker']);
const AREA = 64;

export function simulateBotGameV35({ bot = 'safe', moves = 60, dda = true, level = 34, mode = 'level', seedOffset = 0 } = {}) {
  let mask = createMaskBoard();
  const profile = levelProfile(level, mode);
  const state = makePlayerState(level, mode, profile, seedOffset);
  const settings = { dda, boosters: false, effects: 'low', reducedMotion: true };
  const telemetry = {
    bot,
    dda,
    targetMoves: moves,
    generationTimes: [],
    validMoveCurve: [],
    dangerCurve: [],
    shapeNames: [],
    traySignatures: [],
    zeroMoveTrayCount: 0,
    wholePlayableHands: 0,
    hands: 0,
    lines: 0,
    multiClears: 0,
    comboMoves: 0,
    bestCombo: 0,
    score: 0
  };
  let tray = refillTray(mask, state, profile, settings, telemetry);
  let combo = 0;

  for (let step = 0; step < moves; step++) {
    if (!tray.some((piece) => piece?.shape)) tray = refillTray(mask, state, profile, settings, telemetry);
    const choice = chooseMoveFast(mask, tray, bot, step);
    const currentMetrics = cheapMetrics(mask, tray.map((piece) => piece?.shape).filter(Boolean));
    telemetry.validMoveCurve.push(currentMetrics.validMoveCount);
    telemetry.dangerCurve.push(currentMetrics.danger);
    if (!choice) return finish(false, step);

    const result = applyPlacementMask(mask, choice.placement);
    mask = result.maskRows;
    tray[choice.index] = null;
    state.moves++;
    state.lines += result.lineCount;
    state.score += Math.round(choice.score + result.lineCount * 90 + combo * 18);
    if (result.lineCount > 0) {
      combo = Math.min(12, combo + 1);
      state.drought = 0;
      telemetry.comboMoves += combo > 1 ? 1 : 0;
    } else {
      combo = 0;
      state.drought++;
    }
    telemetry.bestCombo = Math.max(telemetry.bestCombo, combo);
    telemetry.lines += result.lineCount;
    if (result.lineCount >= 2) telemetry.multiClears++;
    telemetry.score = state.score;
    state.bestCombo = Math.max(state.bestCombo, combo);
    pushBounded(state.recentClearHistory, result.lineCount > 0 ? 1 : 0, 16);
    pushBounded(state.recentComboHistory, combo > 1 ? 1 : 0, 16);
    pushBounded(state.recentValidMoveHistory, currentMetrics.validMoveCount, 16);
    pushBounded(state.recentDangerHistory, currentMetrics.danger, 16);
    pushBounded(state.moveQualityHistory, choice.quality, 16);
  }
  return finish(true, moves);

  function finish(survived, completedMoves) {
    const endMetrics = cheapMetrics(mask, tray.map((piece) => piece?.shape).filter(Boolean));
    const generation = summarizeTimes(telemetry.generationTimes);
    return {
      bot,
      dda,
      survived,
      moves: completedMoves,
      lines: telemetry.lines,
      bestCombo: telemetry.bestCombo,
      multiClears: telemetry.multiClears,
      comboMoves: telemetry.comboMoves,
      score: telemetry.score,
      zeroMoveTrayCount: telemetry.zeroMoveTrayCount,
      wholePlayableHands: telemetry.wholePlayableHands,
      hands: Math.max(1, telemetry.hands),
      validMoveCurve: telemetry.validMoveCurve,
      dangerCurve: telemetry.dangerCurve,
      avgValidMoves: avg(telemetry.validMoveCurve),
      avgDanger: avg(telemetry.dangerCurve),
      finalDanger: endMetrics.danger,
      finalValidMoves: endMetrics.validMoveCount,
      shapeRepetitionRate: repetitionRate(telemetry.shapeNames),
      trayUniqueRate: new Set(telemetry.traySignatures).size / Math.max(1, telemetry.traySignatures.length),
      generationAverageMs: generation.average,
      generationP95Ms: generation.p95,
      generationWorstMs: generation.worst
    };
  }
}

export function runBotSuiteV35({ gamesPerBot = 3, moves = 45, dda = true, levelBase = 28 } = {}) {
  const results = [];
  for (const bot of BOT_TYPES_V35) {
    for (let i = 0; i < gamesPerBot; i++) {
      results.push(simulateBotGameV35({ bot, moves, dda, level: levelBase + ((i * 7 + bot.length) % 55), mode: i % 5 === 0 ? 'endless' : 'level', seedOffset: i * 997 + bot.length * 31 }));
    }
  }
  return summarizeBotSuiteV35(results);
}

export function summarizeBotSuiteV35(results) {
  const moves = results.map((r) => r.moves).sort((a, b) => a - b);
  const count = Math.max(1, results.length);
  return {
    games: results.length,
    averageMovesBeforeGameOver: avg(results.map((r) => r.moves)),
    medianMoves: moves[Math.floor(moves.length / 2)] ?? 0,
    earlyDeathRate: results.filter((r) => !r.survived && r.moves < 16).length / count,
    survivalRate: results.filter((r) => r.survived).length / count,
    wholePlayableHandRatio: avg(results.map((r) => r.wholePlayableHands / Math.max(1, r.hands))),
    zeroMoveTrayCount: results.reduce((sum, r) => sum + r.zeroMoveTrayCount, 0),
    comboFrequency: avg(results.map((r) => r.comboMoves / Math.max(1, r.moves))),
    multiClearFrequency: avg(results.map((r) => r.multiClears / Math.max(1, r.moves))),
    averageValidMoves: avg(results.map((r) => r.avgValidMoves)),
    averageDanger: avg(results.map((r) => r.avgDanger)),
    shapeRepetitionRate: avg(results.map((r) => r.shapeRepetitionRate)),
    trayUniqueRate: avg(results.map((r) => r.trayUniqueRate)),
    generatorAverageMs: avg(results.map((r) => r.generationAverageMs)),
    generatorP95Ms: Math.max(...results.map((r) => r.generationP95Ms), 0),
    generatorWorstMs: Math.max(...results.map((r) => r.generationWorstMs), 0),
    results
  };
}

function refillTray(mask, state, profile, settings, telemetry) {
  state.setCounter++;
  const board = maskToBoard(mask, 1);
  const t0 = performance.now();
  const tray = generateTray(board, state, profile, settings);
  telemetry.generationTimes.push(performance.now() - t0);
  telemetry.hands++;
  const shapes = tray.map((piece) => piece?.shape).filter(Boolean);
  const signature = shapes.map((shape) => shape.name).join('|');
  telemetry.traySignatures.push(signature);
  telemetry.shapeNames.push(...shapes.map((shape) => shape.name));
  const anyMove = shapes.some((shape) => canPlaceAnywhereMask(mask, shape));
  if (!anyMove) telemetry.zeroMoveTrayCount++;
  if (shapes.every((shape) => canPlaceAnywhereMask(mask, shape))) telemetry.wholePlayableHands++;
  return tray;
}

function chooseMoveFast(mask, tray, bot, step) {
  let best = null;
  for (let index = 0; index < tray.length; index++) {
    const piece = tray[index];
    if (!piece?.shape) continue;
    const placements = legalPlacementsMask(mask, piece.shape);
    for (const placement of placements) {
      const result = applyPlacementMask(mask, placement);
      const remaining = tray.map((p, i) => i === index ? null : p?.shape).filter(Boolean);
      const metrics = cheapMetrics(result.maskRows, []);
      const score = scoreMove(bot, result, metrics, piece.shape, step, placement.row, placement.col);
      const quality = clamp(score / 320, 0, 1);
      if (!best || score > best.score) best = { index, piece, placement, score, quality };
    }
  }
  return best;
}

function cheapMetrics(mask, remainingShapes = []) {
  const rows = rowFillCountsMask(mask);
  const cols = colFillCountsMask(mask);
  const filled = rows.reduce((sum, value) => sum + value, 0);
  const emptyRatio = Math.max(0, AREA - filled) / AREA;
  const openArea = emptyRatio;
  const reserve3x3 = filled < 44 && hasEmptySquareMask(mask, 3) ? 1 : 0;
  const nearLines = rows.filter((v) => v >= 6).length + cols.filter((v) => v >= 6).length;
  let validMoveCount = 0;
  for (const shape of remainingShapes) validMoveCount += legalPlacementsMask(mask, shape).length;
  const legalScarcity = remainingShapes.length ? Math.max(0, 1 - validMoveCount / (remainingShapes.length * 18)) : 0;
  const danger = clamp((filled / AREA) * 0.58 + (1 - openArea) * 0.30 + legalScarcity * 0.18 - reserve3x3 * 0.05 - Math.min(0.18, nearLines * 0.012), 0, 1);
  return { rows, cols, filled, openArea, reserve3x3, nearLines, validMoveCount, danger, legalScarcity };
}

function scoreMove(bot, result, metrics, shape, step, row, col) {
  const centerBias = 1 - Math.min(1, (Math.abs(row - 3.5) + Math.abs(col - 3.5)) / 7);
  const base = result.lineCount * 120 + metrics.openArea * 75 + metrics.reserve3x3 * 34 + metrics.nearLines * 8 - metrics.danger * 70 + metrics.validMoveCount * 0.65;
  switch (bot) {
    case 'random': return deterministicNoise(step, row, col, shape.size) + result.lineCount * 42;
    case 'greedyClear': return result.lineCount * 260 + metrics.nearLines * 6 + metrics.validMoveCount * 0.2;
    case 'combo': return base + metrics.nearLines * 24 + result.lineCount * 90 + (shape.comboAffinity ?? 0.3) * 55;
    case 'aggressive': return base * 0.75 + shape.size * 24 + result.lineCount * 115 - metrics.openArea * 20;
    case 'holeMaker': return base * 0.30 + metrics.danger * 150 + shape.size * 14 - metrics.validMoveCount * 0.55;
    case 'safe':
    default: return base + metrics.openArea * 85 + metrics.validMoveCount * 1.05 + centerBias * 10 - shape.risk * 24;
  }
}

function makePlayerState(level, mode, profile, seedOffset) {
  return {
    level,
    mode,
    setCounter: seedOffset,
    score: 0,
    moves: 0,
    lines: 0,
    drought: 0,
    invalid: 0,
    bestCombo: 0,
    targetLines: profile.targetLines,
    targetCombo: profile.targetCombo,
    recentClearHistory: [],
    moveQualityHistory: [],
    recentTrayDifficulty: [],
    recentShapeNames: [],
    recentInvalidDrops: [],
    recentComboHistory: [],
    recentValidMoveHistory: [],
    recentDangerHistory: [],
    nearDeathCount: 0
  };
}

function summarizeTimes(values) {
  if (!values.length) return { average: 0, p95: 0, worst: 0 };
  const sorted = values.slice().sort((a, b) => a - b);
  return { average: avg(values), p95: sorted[Math.floor(sorted.length * 0.95)] ?? 0, worst: sorted[sorted.length - 1] ?? 0 };
}

function repetitionRate(values) {
  if (values.length <= 1) return 0;
  let repeats = 0;
  for (let i = 1; i < values.length; i++) if (values[i] === values[i - 1]) repeats++;
  return repeats / (values.length - 1);
}

function deterministicNoise(...values) {
  let x = 2166136261;
  for (const value of values) {
    x ^= (Number(value) * 16777619) | 0;
    x = Math.imul(x, 16777619);
  }
  return ((x >>> 0) % 1000) / 10;
}

function pushBounded(array, value, limit) {
  array.push(value);
  if (array.length > limit) array.splice(0, array.length - limit);
}

function avg(values) {
  return values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
}

function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}
