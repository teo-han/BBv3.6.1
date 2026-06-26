import { canPlaceAnywhere, createEmptyBoard, hasAnyMove, placeAndClear, placementsFor } from '../../js/core/rules.js';
import { generateTray } from '../../js/core/dda.js';
import { levelProfile } from '../../js/core/levels.js';
import { analyzeBoard } from '../../js/core/analyzer.js';

export const BOT_TYPES = Object.freeze(['random', 'safe', 'greedy', 'combo', 'aggressive', 'holeMaker']);

export function simulateBotGame({ bot = 'safe', moves = 80, dda = true, level = 28, mode = 'level', seedOffset = 0 } = {}) {
  let board = createEmptyBoard();
  const profile = levelProfile(level, mode);
  const state = {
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
  let tray = generateTray(board, state, profile, { dda, boosters: false });
  let currentCombo = 0;
  let multiClears = 0;
  let wholePlayableHands = 0;
  let hands = 0;

  for (let step = 0; step < moves; step++) {
    if (!tray.length || tray.every((piece) => !piece?.shape)) {
      state.setCounter++;
      tray = generateTray(board, state, profile, { dda, boosters: false });
      hands++;
      if (tray.every((piece) => piece?.shape && canPlaceAnywhere(board, piece.shape))) wholePlayableHands++;
    }
    if (!hasAnyMove(board, tray)) return finish(false);
    const choice = chooseMove(board, tray, bot, step);
    if (!choice) return finish(false);
    const result = placeAndClear(board, choice.piece.shape, choice.row, choice.col, choice.piece.color + 1);
    board = result.board;
    state.moves++;
    state.lines += result.lineCount;
    if (result.lineCount > 0) {
      currentCombo++;
      currentCombo = Math.min(9, currentCombo);
      state.drought = 0;
    } else {
      currentCombo = 0;
      state.drought++;
    }
    state.bestCombo = Math.max(state.bestCombo, currentCombo);
    if (result.lineCount >= 2) multiClears++;
    state.score += choice.score + result.lineCount * 100 + currentCombo * 18;
    const metrics = analyzeBoard(board, tray.map((piece) => piece?.shape).filter(Boolean));
    state.recentClearHistory.push(result.lineCount > 0 ? 1 : 0);
    state.recentComboHistory.push(currentCombo > 1 ? 1 : 0);
    state.recentValidMoveHistory.push(metrics.legalPlacements ?? 0);
    state.recentDangerHistory.push(metrics.danger ?? 0.5);
    state.moveQualityHistory.push(Math.max(0, Math.min(1, choice.quality ?? 0.5)));
    state.recentClearHistory = state.recentClearHistory.slice(-12);
    state.recentComboHistory = state.recentComboHistory.slice(-12);
    state.recentValidMoveHistory = state.recentValidMoveHistory.slice(-12);
    state.recentDangerHistory = state.recentDangerHistory.slice(-12);
    state.moveQualityHistory = state.moveQualityHistory.slice(-12);
    tray[choice.index] = { ...tray[choice.index], shape: null };
  }
  return finish(true);

  function finish(survived) {
    const metrics = analyzeBoard(board, tray.map((piece) => piece?.shape).filter(Boolean));
    return {
      bot,
      dda,
      survived,
      moves: state.moves,
      lines: state.lines,
      bestCombo: state.bestCombo,
      score: state.score,
      multiClears,
      danger: metrics.danger,
      legalPlacements: metrics.legalPlacements,
      wholePlayableHands,
      hands: Math.max(1, hands)
    };
  }
}

export function runBotSuite({ gamesPerBot = 3, moves = 70, dda = true } = {}) {
  const results = [];
  for (const bot of BOT_TYPES) {
    for (let i = 0; i < gamesPerBot; i++) results.push(simulateBotGame({ bot, moves, dda, seedOffset: i * 101 + bot.length }));
  }
  return summarizeResults(results);
}

export function summarizeResults(results) {
  const count = Math.max(1, results.length);
  return {
    games: results.length,
    avgMoves: avg(results.map((r) => r.moves)),
    earlyDeathRate: results.filter((r) => !r.survived && r.moves < 18).length / count,
    survivalRate: results.filter((r) => r.survived).length / count,
    avgLines: avg(results.map((r) => r.lines)),
    avgBestCombo: avg(results.map((r) => r.bestCombo)),
    avgMultiClears: avg(results.map((r) => r.multiClears)),
    avgDanger: avg(results.map((r) => r.danger)),
    avgLegalPlacements: avg(results.map((r) => r.legalPlacements)),
    wholePlayableHandRatio: avg(results.map((r) => r.wholePlayableHands / Math.max(1, r.hands))),
    results
  };
}

function chooseMove(board, tray, bot, step) {
  const candidates = [];
  for (let index = 0; index < tray.length; index++) {
    const piece = tray[index];
    if (!piece?.shape) continue;
    for (const pos of placementsFor(board, piece.shape)) {
      let result;
      try { result = placeAndClear(board, piece.shape, pos.row, pos.col, piece.color + 1); }
      catch { continue; }
      const afterMetrics = analyzeBoard(result.board, tray.map((p, i) => i === index ? null : p?.shape).filter(Boolean));
      const base = result.lineCount * 130 + (afterMetrics.futureSpaceScore ?? 0) * 62 + (afterMetrics.boardHealth ?? 0.4) * 54 - (afterMetrics.deadPocketPenalty ?? 0) * 44;
      const score = botScore(bot, base, result, afterMetrics, piece.shape, step);
      candidates.push({ index, piece, row: pos.row, col: pos.col, score, quality: Math.max(0, Math.min(1, score / 260)) });
    }
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0];
}

function botScore(bot, base, result, metrics, shape, step) {
  switch (bot) {
    case 'random': return ((step * 37 + shape.size * 11 + result.lineCount * 17) % 100) + result.lineCount * 60;
    case 'greedy': return result.lineCount * 220 + base * 0.3;
    case 'combo': return base + (metrics.comboOpportunity ?? 0) * 145 + (metrics.twoStepComboPotential ?? 0) * 120;
    case 'aggressive': return base + shape.size * 18 + result.lineCount * 80 - (metrics.largestEmptyRegionRatio ?? 0) * 15;
    case 'holeMaker': return base * 0.35 + (metrics.deadPocketPenalty ?? 0) * 120 + shape.size * 12;
    case 'safe':
    default: return base + (metrics.largestEmptyRegionRatio ?? 0) * 120 + (metrics.reserve3x3 ? 40 : -20) - (metrics.danger ?? 0.5) * 80;
  }
}

function avg(values) {
  return values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
}
