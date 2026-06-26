import { GRID_SIZE } from '../core/constants.js';

const AREA = GRID_SIZE * GRID_SIZE;
import { boardToMask, colFillCountsMask, rowFillCountsMask } from './boardMask.js';
import { analyzeMask, placementEvalsMask } from './blockAnalyzer.js';

export function extractBoardFeatures(boardOrMask, shapes = []) {
  const mask = Array.isArray(boardOrMask) ? boardToMask(boardOrMask) : boardOrMask;
  const metrics = analyzeMask(mask, shapes);
  const rowCounts = metrics.rowFillCounts ?? rowFillCountsMask(mask);
  const colCounts = metrics.colFillCounts ?? colFillCountsMask(mask);
  const fitCounts = {};
  let totalFitCount = 0;
  let immediateClearMoves = 0;
  let maxImmediateLines = 0;
  let potentialHoleSum = 0;

  for (const shape of shapes) {
    const evals = placementEvalsMask(mask, shape, 18);
    fitCounts[shape.name] = evals.length;
    totalFitCount += evals.length;
    for (const item of evals) {
      if (item.lineCount > 0) immediateClearMoves++;
      maxImmediateLines = Math.max(maxImmediateLines, item.lineCount);
      potentialHoleSum += item.deadPocketPenalty ?? 0;
    }
  }

  const validPlacementCounts = Object.values(fitCounts);
  const validMoveCount = totalFitCount;
  const pieceFitEntropy = entropy(validPlacementCounts);
  const bumpiness = computeBumpiness(rowCounts, colCounts);
  const centerOpenness = computeCenterOpenness(mask);
  const potentialHoles = shapes.length ? potentialHoleSum / Math.max(1, shapes.length * 18) : metrics.deadPocketPenalty;
  const holes = Math.round((metrics.isolatedEmptyRatio ?? 0) * AREA + (metrics.tinyPocketRatio ?? 0) * AREA);
  const deadZoneRisk = clamp((metrics.deadPocketPenalty ?? 0) * 0.42 + (1 - (metrics.largestEmptyRegionRatio ?? 0)) * 0.30 + (1 - centerOpenness) * 0.14 + (metrics.fillRatio ?? 0) * 0.18);
  const boardHealthScore = clamp((metrics.boardHealth ?? 1 - metrics.danger) * 0.62 + centerOpenness * 0.18 + (metrics.futureSpaceScore ?? 0) * 0.20);

  return {
    ...metrics,
    occupancyRatio: metrics.fillRatio,
    validMoveCount,
    totalFitCount,
    validMoveCountByPiece: fitCounts,
    immediateClearMoves,
    maxImmediateLines,
    nearCompleteRows: rowCounts.filter((v) => v >= GRID_SIZE - 2).length,
    nearCompleteCols: colCounts.filter((v) => v >= GRID_SIZE - 2).length,
    holes,
    potentialHoles: clamp(potentialHoles),
    centerOpenness,
    bumpiness,
    pieceFitEntropy,
    deadZoneRisk,
    boardHealthScore
  };
}

function computeCenterOpenness(mask) {
  let open = 0;
  let cells = 0;
  for (let r = 2; r <= 5; r++) {
    for (let c = 2; c <= 5; c++) {
      cells++;
      if ((mask[r] & (1 << c)) === 0) open++;
    }
  }
  return open / Math.max(1, cells);
}

function computeBumpiness(rows, cols) {
  let sum = 0;
  for (let i = 1; i < rows.length; i++) sum += Math.abs(rows[i] - rows[i - 1]);
  for (let i = 1; i < cols.length; i++) sum += Math.abs(cols[i] - cols[i - 1]);
  return clamp(sum / (GRID_SIZE * GRID_SIZE * 1.75));
}

function entropy(values) {
  const total = values.reduce((a, b) => a + b, 0);
  if (!total) return 0;
  let h = 0;
  for (const value of values) {
    if (!value) continue;
    const p = value / total;
    h -= p * Math.log2(p);
  }
  const max = Math.log2(Math.max(2, values.length));
  return clamp(h / max);
}

function clamp(value) {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}
