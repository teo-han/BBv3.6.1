import { EMPTY, GRID_SIZE } from '../core/constants.js';
import { TAG } from '../core/shapes.js';
import {
  applyPlacementMask,
  boardToMask,
  colFillCountsMask,
  countBits,
  emptyRunMax,
  floodAnalyzeMask,
  floodLargestEmptyMask,
  hasEmptySquareMask,
  legalPlacementsMask,
  maskToBoard,
  previewMask,
  placementFor,
  rowFillCountsMask
} from './boardMask.js';

const AREA = GRID_SIZE * GRID_SIZE;
const DR = [-1, 1, 0, 0];
const DC = [0, 0, -1, 1];

export function largestEmptyRegion(board) {
  return floodLargestEmptyMask(boardToMask(board));
}

export function countTinyPockets(board) {
  return tinyPocketCountMask(boardToMask(board));
}

export function hasEmptySquare(board, size) {
  return hasEmptySquareMask(boardToMask(board), size);
}

export function lineTensionScore(rows, cols) {
  let score = 0;
  for (const filled of rows) {
    if (filled === GRID_SIZE - 1) score += 0.092;
    else if (filled === GRID_SIZE - 2) score += 0.048;
    else if (filled === GRID_SIZE - 3) score += 0.020;
  }
  for (const filled of cols) {
    if (filled === GRID_SIZE - 1) score += 0.092;
    else if (filled === GRID_SIZE - 2) score += 0.048;
    else if (filled === GRID_SIZE - 3) score += 0.020;
  }
  return clamp(score);
}

export function intersectionHeatMask(maskRows, rows = rowFillCountsMask(maskRows), cols = colFillCountsMask(maskRows)) {
  let heat = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if ((maskRows[r] & (1 << c)) !== 0) continue;
      const rowNeed = GRID_SIZE - rows[r];
      const colNeed = GRID_SIZE - cols[c];
      if (rowNeed <= 2 && colNeed <= 2) heat += 0.063;
      else if (rowNeed <= 3 && colNeed <= 3) heat += 0.027;
    }
  }
  return clamp(heat);
}

export function comboSetupScore(board) {
  return comboSetupScoreMask(boardToMask(board));
}

export function comboSetupScoreMask(maskRows) {
  const rows = rowFillCountsMask(maskRows);
  const cols = colFillCountsMask(maskRows);
  let score = lineTensionScore(rows, cols) * 0.80 + intersectionHeatMask(maskRows, rows, cols) * 0.54;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if ((maskRows[r] & (1 << c)) !== 0) continue;
      const rowNeed = GRID_SIZE - rows[r];
      const colNeed = GRID_SIZE - cols[c];
      if (rowNeed === 1 || colNeed === 1) score += 0.036;
      if (rowNeed <= 2 && colNeed <= 2) score += 0.050;
      if ((r === 0 || c === 0 || r === GRID_SIZE - 1 || c === GRID_SIZE - 1) && (rowNeed <= 3 || colNeed <= 3)) score += 0.010;
    }
  }
  const { largest, sizes } = floodAnalyzeMask(maskRows);
  const tinyTotal = sizes.filter((s) => s <= 2).reduce((a, b) => a + b, 0);
  score += (largest / AREA) * 0.120;
  score += edgeOpenRatioMask(maskRows) * 0.030;
  score -= (tinyTotal / AREA) * 0.45;
  return clamp(score);
}

export function lightMetrics(board) {
  const mask = boardToMask(board);
  const filled = filledCountMask(mask);
  const isolated = isolatedEmptyCountMask(mask, 3);
  const openArea = floodLargestEmptyMask(mask) / AREA;
  const tiny = tinyPocketCountMask(mask) / AREA;
  const reserve3x3 = hasEmptySquareMask(mask, 3) ? 1 : 0;
  const setup = comboSetupScoreMask(mask);
  const danger = clamp((filled / AREA) * 0.52 + (isolated / AREA) * 1.18 + tiny * 1.15 + (1 - openArea) * 0.30 - setup * 0.18 - reserve3x3 * 0.04);
  return { danger, openArea, filled, isolated, reserve3x3 };
}

export function placementEvals(board, shape) {
  return placementEvalsMask(boardToMask(board), shape).map((item) => ({
    ...item,
    result: { ...item.result, board: maskToBoard(item.result.maskRows, 1) }
  }));
}

export function placementEvalsMask(maskRows, shape, limit = Infinity) {
  const placements = legalPlacementsMask(maskRows, shape);
  const beforeRows = rowFillCountsMask(maskRows);
  const beforeCols = colFillCountsMask(maskRows);
  const beforeNear = beforeRows.filter((v) => v >= GRID_SIZE - 2).length + beforeCols.filter((v) => v >= GRID_SIZE - 2).length;
  const currentDanger = analyzeMask(maskRows, []).danger;
  const evals = [];
  for (const placement of placements) {
    const result = applyPlacementMask(maskRows, placement);
    const afterMask = result.maskRows;
    const rows = rowFillCountsMask(afterMask);
    const cols = colFillCountsMask(afterMask);
    const filled = rows.reduce((a, b) => a + b, 0);
    const openArea = floodLargestEmptyMask(afterMask) / AREA;
    const comboSetup = comboSetupScoreMask(afterMask);
    const reserve3x3 = hasEmptySquareMask(afterMask, 3) ? 1 : 0;
    const hRun = emptyRunMax(afterMask, true);
    const vRun = emptyRunMax(afterMask, false);
    const afterNear = rows.filter((v) => v >= GRID_SIZE - 2).length + cols.filter((v) => v >= GRID_SIZE - 2).length;
    const nearDelta = clampRange(afterNear - beforeNear, -6, 6);
    const tiny = tinyPocketCountMask(afterMask) / AREA;
    const dead = deadPocketPenaltyMask(afterMask);
    const dangerAfter = clamp((filled / AREA) * 0.50 + tiny * 1.0 + dead * 0.72 + (1 - openArea) * 0.28 - comboSetup * 0.20 - reserve3x3 * 0.045);
    const pressureRelief = clampRange(currentDanger - dangerAfter, -0.4, 0.5);
    const lineScore = result.lineCount * 56 + (result.lineCount >= 2 ? 48 : 0) + (result.lineCount >= 3 ? 38 : 0);
    const routeScore = openArea * 28 + reserve3x3 * 9 + Math.max(hRun, vRun) * 0.8 - dangerAfter * 32;
    const setupScore = comboSetup * 42 + nearDelta * 2.2 + pressureRelief * 18;
    const shapeFitBonus = tagFitBonus(shape, result.lineCount, dangerAfter, reserve3x3);
    const score = lineScore + routeScore + setupScore + shapeFitBonus + (result.perfectClear ? 95 : 0);
    evals.push({
      row: placement.row,
      col: placement.col,
      placement,
      result,
      lineCount: result.lineCount,
      comboSetup,
      dangerAfter,
      openArea,
      reserve3x3,
      deadPocketPenalty: dead,
      horizontalRun: hRun,
      verticalRun: vRun,
      score
    });
  }
  evals.sort((a, b) => b.score - a.score);
  return Number.isFinite(limit) ? evals.slice(0, limit) : evals;
}

export function analyzeBoard(board, shapes = []) {
  return analyzeMask(boardToMask(board), shapes);
}

export function analyzeMask(maskRows, shapes = []) {
  const rows = rowFillCountsMask(maskRows);
  const cols = colFillCountsMask(maskRows);
  const filled = rows.reduce((a, b) => a + b, 0);
  const { largest: largestCells, sizes: regions } = floodAnalyzeMask(maskRows);
  const isolated = isolatedEmptyCountMask(maskRows, 3);
  const constrained = isolatedEmptyCountMask(maskRows, 2);
  const tinyPocketCount = regions.filter((size) => size <= 2).reduce((a, b) => a + b, 0);
  const deadPenalty = deadPocketPenaltyMask(maskRows, regions);
  const reserve3x3 = hasEmptySquareMask(maskRows, 3);
  const horizontalRun = emptyRunMax(maskRows, true);
  const verticalRun = emptyRunMax(maskRows, false);
  const oneAway = rows.filter((v) => v === GRID_SIZE - 1).length + cols.filter((v) => v === GRID_SIZE - 1).length;
  const twoAway = rows.filter((v) => v === GRID_SIZE - 2).length + cols.filter((v) => v === GRID_SIZE - 2).length;
  const threeAway = rows.filter((v) => v === GRID_SIZE - 3).length + cols.filter((v) => v === GRID_SIZE - 3).length;
  let legal = 0;
  let clearPlacements = 0;
  let multiClearPlacements = 0;
  let maxImmediateLines = 0;
  let bestSetup = 0;
  const legalPlacementsByShape = {};

  for (const shape of shapes) {
    const evals = placementEvalsMask(maskRows, shape, 24);
    legal += evals.length;
    legalPlacementsByShape[shape.name] = evals.length;
    clearPlacements += evals.filter((e) => e.lineCount > 0).length;
    multiClearPlacements += evals.filter((e) => e.lineCount >= 2).length;
    maxImmediateLines = Math.max(maxImmediateLines, evals[0]?.lineCount ?? 0);
    bestSetup = Math.max(bestSetup, evals[0]?.comboSetup ?? 0);
  }

  const fillRatio = filled / AREA;
  const largestEmptyRegionRatio = largestCells / AREA;
  const lineTension = lineTensionScore(rows, cols);
  const crossHeat = intersectionHeatMask(maskRows, rows, cols);
  const clearRate = shapes.length ? clamp(clearPlacements / (shapes.length * 12)) : 0;
  const multiRate = shapes.length ? clamp(multiClearPlacements / (shapes.length * 5)) : 0;
  const legalRisk = shapes.length ? 1 - clamp(legal / Math.max(1, shapes.length * 64)) : 0;
  const comboOpportunity = clamp(
    oneAway * 0.150 + twoAway * 0.082 + threeAway * 0.036 +
    lineTension * 0.34 + crossHeat * 0.30 + clearRate * 0.58 + multiRate * 0.32 + bestSetup * 0.31
  );
  const oneMoveClearPotential = clamp(maxImmediateLines / 4);
  const twoStepComboPotential = clamp(comboOpportunity * 0.48 + bestSetup * 0.32 + clearRate * 0.20);
  const reservePenalty = reserve3x3 ? 0 : 0.105;
  const corridorPenalty = Math.max(horizontalRun, verticalRun) >= 5 ? 0 : 0.045;
  const danger = clamp(
    fillRatio * 0.40 +
    (isolated / AREA) * 1.12 +
    (constrained / AREA) * 0.25 +
    legalRisk * 0.58 +
    (1 - largestEmptyRegionRatio) * 0.30 +
    deadPenalty * 0.76 +
    reservePenalty + corridorPenalty -
    comboOpportunity * 0.24 -
    edgeOpenRatioMask(maskRows) * 0.055 -
    oneMoveClearPotential * 0.052
  );

  return {
    fillRatio,
    emptyCount: AREA - filled,
    rowFillCounts: rows,
    colFillCounts: cols,
    oneAwayLines: oneAway,
    twoAwayLines: twoAway,
    threeAwayLines: threeAway,
    legalPlacements: legal,
    legalPlacementsByShape,
    clearPlacements,
    multiClearPlacements,
    maxImmediateLines,
    comboOpportunity,
    comboSetup: comboSetupScoreMask(maskRows),
    largestEmptyRegionRatio,
    isolatedEmptyRatio: isolated / AREA,
    constrainedEmptyRatio: constrained / AREA,
    tinyPocketCount,
    tinyPocketRatio: tinyPocketCount / AREA,
    deadPocketPenalty: deadPenalty,
    reserve3x3,
    reserve4LineHorizontal: horizontalRun >= 4,
    reserve4LineVertical: verticalRun >= 4,
    horizontalRun,
    verticalRun,
    lineTension,
    crossHeat,
    routeDiversity: shapeRouteDiversity(shapes),
    fragmentationScore: clamp(1 - largestEmptyRegionRatio + deadPenalty * 0.60 + tinyPocketCount / AREA),
    clearPotential: clamp(clearRate * 0.65 + oneMoveClearPotential * 0.35),
    futureSpaceScore: clamp(largestEmptyRegionRatio * 0.55 + (reserve3x3 ? 0.20 : 0) + Math.max(horizontalRun, verticalRun) / GRID_SIZE * 0.25 - deadPenalty * 0.30),
    shapeFitMap: legalPlacementsByShape,
    oneMoveClearPotential,
    twoStepComboPotential,
    danger,
    boardHealth: clamp(1 - danger + comboOpportunity * 0.12)
  };
}


export function analyzeFast(maskRows) {
  const rows = rowFillCountsMask(maskRows);
  const cols = colFillCountsMask(maskRows);
  const filled = rows.reduce((a, b) => a + b, 0);
  const openArea = floodLargestEmptyMask(maskRows) / AREA;
  const reserve3x3 = hasEmptySquareMask(maskRows, 3);
  const oneAway = rows.filter((v) => v === GRID_SIZE - 1).length + cols.filter((v) => v === GRID_SIZE - 1).length;
  const twoAway = rows.filter((v) => v === GRID_SIZE - 2).length + cols.filter((v) => v === GRID_SIZE - 2).length;
  const setup = comboSetupScoreMask(maskRows);
  const dead = deadPocketPenaltyMask(maskRows);
  const danger = clamp((filled / AREA) * 0.44 + (1 - openArea) * 0.32 + dead * 0.70 - setup * 0.18 - (reserve3x3 ? 0.05 : 0));
  return {
    fillRatio: filled / AREA,
    emptyCount: AREA - filled,
    rowFillCounts: rows,
    colFillCounts: cols,
    oneAwayLines: oneAway,
    twoAwayLines: twoAway,
    comboSetup: setup,
    comboOpportunity: clamp(oneAway * 0.14 + twoAway * 0.075 + setup * 0.48),
    largestEmptyRegionRatio: openArea,
    deadPocketPenalty: dead,
    reserve3x3,
    horizontalRun: emptyRunMax(maskRows, true),
    verticalRun: emptyRunMax(maskRows, false),
    fragmentationScore: clamp(1 - openArea + dead * 0.6),
    clearPotential: oneAway > 0 ? 0.25 : 0,
    futureSpaceScore: clamp(openArea * 0.58 + (reserve3x3 ? 0.22 : 0) + Math.max(emptyRunMax(maskRows, true), emptyRunMax(maskRows, false)) / GRID_SIZE * 0.20 - dead * 0.25),
    danger,
    boardHealth: clamp(1 - danger + setup * 0.10)
  };
}

export function analyzeFull(maskRows, shapes = []) {
  return analyzeMask(maskRows, shapes);
}

export function analyzeForPreview(maskRows, shape, row, col, remainingShapes = []) {
  const preview = previewMask(maskRows, shape, row, col);
  if (!preview.valid) {
    return {
      valid: false,
      row,
      col,
      rows: [],
      cols: [],
      lines: 0,
      cells: [],
      projectedRows: [],
      projectedCols: [],
      projectedLineCount: 0,
      isSingleClear: false,
      isMultiClear: false,
      isRainbow: false,
      isRainbowCandidate: false,
      isPerfectClear: false,
      comboHeat: 0,
      dangerAfter: 1,
      futurePlayable: false,
      snapConfidence: 0,
      reason: placementFor(shape, row, col) ? 'blocked' : 'outside'
    };
  }

  const placement = placementFor(shape, row, col);
  const result = placement ? applyPlacementMask(maskRows, placement) : null;
  const afterMask = result?.maskRows;
  const afterMetrics = afterMask ? analyzeFast(afterMask) : null;
  let futureHeat = 0;
  let futurePlayable = remainingShapes.length === 0;

  if (afterMask && remainingShapes.length) {
    for (const futureShape of remainingShapes) {
      const bestFuture = placementEvalsMask(afterMask, futureShape, 1)[0];
      if (!bestFuture) continue;
      futurePlayable = true;
      futureHeat = Math.max(
        futureHeat,
        bestFuture.comboSetup * 0.54 +
        Math.min(1, bestFuture.lineCount / 3) * 0.28 +
        bestFuture.openArea * 0.12 +
        (bestFuture.reserve3x3 ? 0.06 : 0)
      );
    }
  }

  const immediateHeat = afterMetrics?.comboSetup ?? 0;
  const futureSpace = afterMetrics?.futureSpaceScore ?? 0;
  const deadPenalty = afterMetrics?.deadPocketPenalty ?? 0;
  const comboHeat = clamp(
    Math.min(1, preview.lines / 3) * 0.30 +
    futureHeat * 0.22 +
    immediateHeat * 0.24 +
    futureSpace * 0.14 -
    deadPenalty * 0.10
  );
  const isRainbow = preview.lines >= 3 || comboHeat >= 0.72;

  return {
    valid: true,
    row,
    col,
    cells: shape.cells.map((cell) => ({ row: row + cell.row, col: col + cell.col })),
    rows: preview.rows,
    cols: preview.cols,
    projectedRows: preview.rows,
    projectedCols: preview.cols,
    lines: preview.lines,
    projectedLineCount: preview.lines,
    isSingleClear: preview.lines === 1,
    isMultiClear: preview.lines >= 2,
    isRainbow,
    isRainbowCandidate: isRainbow,
    isPerfectClear: Boolean(result?.perfectClear),
    comboHeat,
    dangerAfter: afterMetrics?.danger ?? 0.5,
    reserve3x3: Boolean(afterMetrics?.reserve3x3),
    futurePlayable,
    snapConfidence: 1,
    reason: isRainbow ? 'rainbow' : preview.lines > 0 ? 'clear' : 'valid'
  };
}

export function shapeRouteDiversity(shapes) {
  if (!shapes?.length) return 0;
  const tags = new Set(shapes.map((s) => s.tag)).size / shapes.length;
  const sizes = shapes.map((s) => s.size);
  const sizeSpread = (Math.max(...sizes) - Math.min(...sizes)) / GRID_SIZE;
  const axes = new Set(shapes.map((s) => axisKind(s))).size / 3;
  return clamp(tags * 0.45 + sizeSpread * 0.30 + axes * 0.25);
}

function axisKind(shape) {
  if (shape.height === 1 && shape.width > 1) return 'h';
  if (shape.width === 1 && shape.height > 1) return 'v';
  return 'mixed';
}

function tagFitBonus(shape, lines, dangerAfter, reserve3x3) {
  switch (shape.tag) {
    case TAG.RESCUE: return dangerAfter < 0.66 ? 3.2 : 6.0;
    case TAG.GAP: return 4.2;
    case TAG.COMBO: return 3.4 + lines * 1.6;
    case TAG.PRECISION: return reserve3x3 ? 2.4 : 3.8;
    case TAG.HEAVY: return lines > 0 ? 5.2 : -3.0;
    default: return 1.0;
  }
}

function filledCountMask(maskRows) {
  let filled = 0;
  for (let r = 0; r < GRID_SIZE; r++) filled += countBits(maskRows[r]);
  return filled;
}

function isolatedEmptyCountMask(maskRows, blockedThreshold) {
  let count = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (maskRows[r] & (1 << c)) continue;
      let blocked = 0;
      for (let d = 0; d < 4; d++) {
        const nr = r + DR[d];
        const nc = c + DC[d];
        if (nr < 0 || nc < 0 || nr >= GRID_SIZE || nc >= GRID_SIZE || (maskRows[nr] & (1 << nc))) blocked++;
      }
      if (blocked >= blockedThreshold) count++;
    }
  }
  return count;
}

function tinyPocketCountMask(maskRows) {
  const { sizes } = floodAnalyzeMask(maskRows);
  return sizes.filter((size) => size <= 2).reduce((a, b) => a + b, 0);
}

function deadPocketPenaltyMask(maskRows, existingRegions = null) {
  const regions = existingRegions ?? floodAnalyzeMask(maskRows).sizes;
  if (!regions.length) return 0;
  let penalty = 0;
  for (const size of regions) {
    if (size <= 1) penalty += 0.045;
    else if (size === 2) penalty += 0.028;
    else if (size <= 4) penalty += 0.018;
    else if (size <= 6) penalty += 0.008;
  }
  return clamp(penalty);
}

function edgeOpenRatioMask(maskRows) {
  let edgeOpen = 0;
  let edgeCells = 0;
  for (let i = 0; i < GRID_SIZE; i++) {
    edgeCells += 4;
    if ((maskRows[0] & (1 << i)) === 0) edgeOpen++;
    if ((maskRows[GRID_SIZE - 1] & (1 << i)) === 0) edgeOpen++;
    if ((maskRows[i] & 1) === 0) edgeOpen++;
    if ((maskRows[i] & (1 << (GRID_SIZE - 1))) === 0) edgeOpen++;
  }
  return clamp(edgeOpen / Math.max(1, edgeCells));
}

function clamp(value) {
  return Math.max(0, Math.min(1, value));
}

function clampRange(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
