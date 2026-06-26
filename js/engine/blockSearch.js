import { TRAY_SIZE } from '../core/constants.js';
import { DDA_TUNING } from './blockTuning.js';
import { applyPlacementMask, boardHashMask, boardToMask, legalPlacementsMask } from './boardMask.js';
import { analyzeFast, analyzeMask, placementEvalsMask, shapeRouteDiversity } from './blockAnalyzer.js';

const EVAL_CACHE = new Map();
const WHOLE_SET_CACHE = new Map();
const CACHE_LIMIT = DDA_TUNING.cacheLimit;

export function clearSearchCache() {
  EVAL_CACHE.clear();
  WHOLE_SET_CACHE.clear();
}

export function legalPlacements(boardOrMask, shape) {
  const mask = normalizeMask(boardOrMask);
  return legalPlacementsMask(mask, shape).map((p) => ({ row: p.row, col: p.col, placement: p }));
}

export function placementEvalsCached(boardOrMask, shape, limit = Infinity) {
  const mask = normalizeMask(boardOrMask);
  const key = `${boardHashMask(mask)}|${shape?.name ?? 'none'}`;
  if (!EVAL_CACHE.has(key)) {
    if (EVAL_CACHE.size > CACHE_LIMIT) EVAL_CACHE.clear();
    EVAL_CACHE.set(key, placementEvalsMask(mask, shape));
  }
  const values = EVAL_CACHE.get(key);
  return Number.isFinite(limit) ? values.slice(0, limit) : values;
}

export function evaluatePlacement(boardOrMask, shape, placementEval) {
  const evalItem = placementEval ?? placementEvalsCached(boardOrMask, shape, 1)[0];
  return evalItem ?? null;
}

export function canPlaceWholeSetFast(boardOrMask, shapes, options = {}) {
  return canPlaceWholeSetBudgeted(boardOrMask, shapes, {
    branchLimitRoot: options.branchLimitRoot ?? DDA_TUNING.fastWholeSetRoot,
    branchLimitChild: options.branchLimitChild ?? DDA_TUNING.fastWholeSetChild,
    useCache: options.useCache ?? true
  });
}

export function canPlaceWholeSetBudgeted(boardOrMask, shapes, options = {}) {
  const mask = normalizeMask(boardOrMask);
  const filtered = shapes.filter(Boolean);
  if (filtered.length === 0) return true;
  const hash = boardHashMask(mask);
  const shapeKey = filtered.map((s) => s.name).sort().join(',');
  const cacheKey = `${hash}|${shapeKey}|${options.branchLimitRoot ?? ''}|${options.branchLimitChild ?? ''}`;
  if (options.useCache !== false && WHOLE_SET_CACHE.has(cacheKey)) return WHOLE_SET_CACHE.get(cacheKey);

  const branchLimitRoot = options.branchLimitRoot ?? DDA_TUNING.budgetWholeSetRoot;
  const branchLimitChild = options.branchLimitChild ?? DDA_TUNING.budgetWholeSetChild;
  const memo = new Set();

  function recurse(currentMask, remaining, depth) {
    if (remaining.length === 0) return true;
    const key = `${boardHashMask(currentMask)}|${remaining.map((s) => s.name).sort().join(',')}`;
    if (memo.has(key)) return false;
    memo.add(key);
    const ordered = remaining.map((shape, index) => ({ shape, index, placements: legalPlacementsMask(currentMask, shape) }))
      .sort((a, b) => a.placements.length - b.placements.length || b.shape.size - a.shape.size);
    for (const item of ordered) {
      if (item.placements.length === 0) continue;
      const limit = depth === 0 ? branchLimitRoot : branchLimitChild;
      const placements = rankLightPlacements(currentMask, item.shape, item.placements).slice(0, limit);
      for (const placement of placements) {
        const next = applyPlacementMask(currentMask, placement).maskRows;
        const rest = remaining.filter((_, i) => i !== item.index);
        if (recurse(next, rest, depth + 1)) return true;
      }
    }
    return false;
  }

  const result = recurse(mask, filtered, 0);
  if (options.useCache !== false) {
    if (WHOLE_SET_CACHE.size > CACHE_LIMIT) WHOLE_SET_CACHE.clear();
    WHOLE_SET_CACHE.set(cacheKey, result);
  }
  return result;
}

export function canPlaceWholeSet(boardOrMask, shapes, options = {}) {
  return canPlaceWholeSetBudgeted(boardOrMask, shapes, {
    branchLimitRoot: options.branchLimitRoot ?? DDA_TUNING.fastWholeSetRoot,
    branchLimitChild: options.branchLimitChild ?? DDA_TUNING.fastWholeSetChild,
    useCache: options.useCache
  });
}

function rankLightPlacements(mask, shape, placements) {
  return placements.slice().sort((a, b) => lightPlacementScore(mask, shape, b) - lightPlacementScore(mask, shape, a));
}

function lightPlacementScore(mask, shape, placement) {
  const result = applyPlacementMask(mask, placement);
  const metrics = analyzeFast(result.maskRows);
  return result.lineCount * 100 + result.filledAfter * -0.6 + metrics.comboSetup * 18 + metrics.largestEmptyRegionRatio * 12 + (result.perfectClear ? 250 : 0) + shape.size * 0.5;
}

export function findBestSequence(boardOrMask, shapes, depth = TRAY_SIZE, options = {}) {
  const mask = normalizeMask(boardOrMask);
  const filtered = shapes.filter(Boolean);
  const maxDepth = Math.min(depth, filtered.length);
  const branch = options.branch ?? (filtered.length === TRAY_SIZE ? 4 : 7);
  const memo = new Map();

  function recurse(currentMask, remaining, currentDepth) {
    const metrics = currentDepth >= maxDepth || remaining.length === 0 ? analyzeMask(currentMask, remaining) : analyzeFast(currentMask);
    if (currentDepth >= maxDepth || remaining.length === 0) {
      return {
        playable: true,
        sequence: [],
        lines: 0,
        score: metrics.comboSetup * 44 + metrics.largestEmptyRegionRatio * 22 + metrics.boardHealth * 30 - metrics.danger * 35,
        comboSetup: metrics.comboSetup,
        danger: metrics.danger,
        openArea: metrics.largestEmptyRegionRatio,
        boardHealth: metrics.boardHealth,
        reserve3x3: metrics.reserve3x3,
        routeDiversity: shapeRouteDiversity(remaining)
      };
    }
    const key = `${boardHashMask(currentMask)}|${remaining.map((s) => s.name).join(',')}|${currentDepth}`;
    if (memo.has(key)) return memo.get(key);

    let best = null;
    for (let i = 0; i < remaining.length; i++) {
      const shape = remaining[i];
      const evals = placementEvalsCached(currentMask, shape, branch);
      for (const evalItem of evals) {
        const rest = remaining.filter((_, idx) => idx !== i);
        const future = recurse(evalItem.result.maskRows, rest, currentDepth + 1);
        const comboBonus = evalItem.comboSetup * 46 + (evalItem.lineCount > 0 ? 22 : 0);
        const survival = evalItem.openArea * 22 + evalItem.reserve3x3 * 10 - evalItem.dangerAfter * 36 - evalItem.deadPocketPenalty * 20;
        const immediate = evalItem.lineCount * 64 + (evalItem.result.perfectClear ? 120 : 0);
        const score = immediate + comboBonus + survival + future.score * 0.82;
        const candidate = {
          playable: true,
          sequence: [{ shape, row: evalItem.row, col: evalItem.col, eval: evalItem }, ...future.sequence],
          lines: evalItem.lineCount + future.lines,
          score,
          comboSetup: Math.max(evalItem.comboSetup, future.comboSetup),
          danger: clamp(evalItem.dangerAfter * 0.52 + future.danger * 0.48),
          openArea: Math.max(evalItem.openArea, future.openArea),
          boardHealth: Math.max(future.boardHealth, 1 - evalItem.dangerAfter),
          reserve3x3: Boolean(evalItem.reserve3x3 || future.reserve3x3),
          routeDiversity: shapeRouteDiversity(remaining)
        };
        if (!best || candidate.score > best.score) best = candidate;
      }
    }

    if (!best) {
      best = {
        playable: false,
        sequence: [],
        lines: 0,
        score: metrics.boardHealth * 12 - 180,
        comboSetup: metrics.comboSetup,
        danger: metrics.danger,
        openArea: metrics.largestEmptyRegionRatio,
        boardHealth: metrics.boardHealth,
        reserve3x3: metrics.reserve3x3,
        routeDiversity: shapeRouteDiversity(remaining)
      };
    }
    memo.set(key, best);
    return best;
  }

  return recurse(mask, filtered, 0);
}

export function simulateBestSequence(boardOrMask, shapes, depth = TRAY_SIZE) {
  const result = findBestSequence(boardOrMask, shapes, depth, { branch: depth >= 3 ? 3 : 6 });
  return {
    playable: result.playable,
    lines: result.lines,
    comboSetup: result.comboSetup,
    danger: result.danger,
    openArea: result.openArea,
    boardHealth: result.boardHealth,
    reserve3x3: result.reserve3x3,
    sequence: result.sequence
  };
}

export function routeEstimate(boardOrMask, shapes) {
  const mask = normalizeMask(boardOrMask);
  const filtered = shapes.filter(Boolean);
  if (!filtered.length) return 1;
  const counts = filtered.map((shape) => legalPlacementsMask(mask, shape).length);
  if (counts.some((count) => count === 0)) return 0;
  const diversity = shapeRouteDiversity(filtered);
  return Math.max(1, Math.round(Math.min(12, counts.reduce((a, b) => a + Math.min(8, b), 0) * (0.15 + diversity * 0.20))));
}

export function routeCountLite(boardOrMask, shapes, maxRoutes = DDA_TUNING.routeLiteLimit) {
  return routeCountInternal(boardOrMask, shapes, maxRoutes, 3);
}

export function routeCountFull(boardOrMask, shapes, maxRoutes = DDA_TUNING.routeFullLimit) {
  return routeCountInternal(boardOrMask, shapes, maxRoutes, 6);
}

export function routeCount(boardOrMask, shapes, maxRoutes = 24) {
  return routeCountInternal(boardOrMask, shapes, maxRoutes, 6);
}

function routeCountInternal(boardOrMask, shapes, maxRoutes, branch) {
  const mask = normalizeMask(boardOrMask);
  const filtered = shapes.filter(Boolean);
  let count = 0;
  function recurse(currentMask, remaining) {
    if (count >= maxRoutes) return;
    if (remaining.length === 0) { count++; return; }
    const ordered = remaining.map((shape, index) => ({ shape, index, placements: legalPlacementsMask(currentMask, shape) }))
      .sort((a, b) => a.placements.length - b.placements.length);
    for (const item of ordered) {
      for (const placement of rankLightPlacements(currentMask, item.shape, item.placements).slice(0, branch)) {
        recurse(applyPlacementMask(currentMask, placement).maskRows, remaining.filter((_, idx) => idx !== item.index));
        if (count >= maxRoutes) return;
      }
    }
  }
  recurse(mask, filtered);
  return count;
}

function normalizeMask(boardOrMask) {
  return Array.isArray(boardOrMask) ? boardToMask(boardOrMask) : boardOrMask;
}

function clamp(value) {
  return Math.max(0, Math.min(1, value));
}
