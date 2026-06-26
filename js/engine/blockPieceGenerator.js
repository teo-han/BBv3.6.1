import { COLORS, TRAY_SIZE } from '../core/constants.js';
import { RNG, hashSeed } from '../core/rng.js';
import { SHAPES, TAG, shapesForLevel } from '../core/shapes.js';
import { DDA_TUNING } from './blockTuning.js';
import { trayDifficulty } from './blockPlayerModel.js';
import { applyPlacementMask, boardHashMask, boardToMask, canPlaceAnywhereMask, legalPlacementsMask } from './boardMask.js';
import { analyzeFast, shapeRouteDiversity } from './blockAnalyzer.js';
import {
  canPlaceWholeSetBudgeted,
  canPlaceWholeSetFast,
  placementEvalsCached,
  routeCountLite,
  routeEstimate,
  simulateBestSequence
} from './blockSearch.js';
import { selectTargetPolicy, shouldForceComboFriendly, targetSetDifficulty } from './blockDdaPolicy.js';

const QUICK_EVAL_CACHE = new Map();
const QUICK_EVAL_CACHE_LIMIT = 4200;

/** LRU eviction: en eski girişleri en sona taşımak için Map insertion order kullanılır. */
function lruTouch(map, key, value) {
  if (map.has(key)) map.delete(key);
  map.set(key, value);
}

function lruEvictIfNeeded(map, maxSize) {
  if (map.size <= maxSize) return;
  const iter = map.keys();
  let count = map.size - maxSize;
  while (count-- > 0) map.delete(iter.next().value);
}

/** Strided sampling: tüm placement'ları eşit aralıklarla temsil eder. */
function stridedSample(arr, limit) {
  if (arr.length <= limit) return arr;
  const step = arr.length / limit;
  const result = [];
  for (let i = 0; i < limit; i++) result.push(arr[Math.floor(i * step)]);
  return result;
}

export function generateTray(board, player, profile, settings = { dda: true }) {
  const snapshot = buildGenerationSnapshot(board, player, profile, settings);
  if (!snapshot.allowed.length) return [];
  if (snapshot.fastMetrics.fillRatio <= 0.03) return makePieces(openingSet(snapshot.allowed, snapshot.rng, snapshot.player), snapshot.player, snapshot.rng);
  if (!settings.dda) return makePieces(fairRandomSet(snapshot.mask, snapshot.allowed, snapshot.rng, snapshot.player), snapshot.player, snapshot.rng);

  const candidates = buildCandidateHands(snapshot);
  const ranked = candidates
    .map((set) => ({ set, score: scoreHandFast(set, snapshot) }))
    .filter((candidate) => candidate.set.length === TRAY_SIZE && candidate.set.every(Boolean))
    .sort((a, b) => b.score - a.score)
    .slice(0, DDA_TUNING.finalistBreadth);

  const selected = selectBestHand(ranked, snapshot) ?? fallbackPlayableHand(snapshot);
  return makePieces(selected, snapshot.player, snapshot.rng);
}

export function buildGenerationSnapshot(board, player, profile, settings = { dda: true }) {
  const mask = boardToMask(board);
  const boardHash = boardHashMask(mask);
  const seed = hashSeed('tray-v33', player.level, player.mode, player.setCounter, player.score, player.moves, player.lines, player.drought, player.dailySeed ?? '', player.runKind ?? '', boardHash, settings.dda ? 'dda' : 'fair-random');
  const rng = new RNG(seed);
  const allowed = shapesForLevel(player.level, player.mode).filter((shape) => canPlaceAnywhereMask(mask, shape));
  const fastMetrics = analyzeFast(mask);
  const featureMetrics = buildGenerationFeatureSketch(fastMetrics, allowed);
  const metrics = enrichFastMetrics({ ...fastMetrics, ...featureMetrics }, allowed);
  const enrichedPlayer = enrichPlayerModel(player);
  const policy = selectTargetPolicy(metrics, enrichedPlayer, profile, settings);
  const playerForPolicy = {
    ...enrichedPlayer,
    repetitionPenaltyWeight: policy.repetitionPenaltyWeight,
    largePieceAllowance: policy.largePieceAllowance,
    comboBridgeAllowance: policy.comboBridgeAllowance
  };
  const pressure = policy.pressure;
  const target = targetSetDifficulty(profile, pressure, playerForPolicy);
  const wantsCombo = shouldForceComboFriendly(metrics, playerForPolicy, profile);
  const generationMode = toGenerationMode(policy.targetMode, policy, metrics, playerForPolicy);
  const pools = buildPools(mask, allowed, { pressure, target, wantsCombo, mode: policy.targetMode, generationMode, policy });
  return {
    board,
    mask,
    signature: boardHash,
    rng,
    allowed,
    fastMetrics,
    featureMetrics,
    metrics,
    player: playerForPolicy,
    profile,
    settings,
    policy,
    pressure,
    target,
    wantsCombo,
    mode: policy.targetMode,
    generationMode,
    guarantee: policy.wholeSetGuarantee,
    pools
  };
}

export function buildCandidateHands(snapshot) {
  return buildCandidateSets(snapshot.mask, snapshot.allowed, snapshot.pools, snapshot.rng, snapshot);
}

export function scoreHandFast(hand, snapshot) {
  const set = sanitizeSet(hand, snapshot.allowed, snapshot.rng);
  if (set.length !== TRAY_SIZE || !set.every(Boolean)) return Number.NEGATIVE_INFINITY;
  if (!set.every((shape) => canPlaceAnywhereMask(snapshot.mask, shape))) return Number.NEGATIVE_INFINITY;
  return fastSetScore(snapshot.mask, set, snapshot);
}

export function scoreHandDeep(hand, snapshot, wholePlayable = null) {
  const set = sanitizeSet(hand, snapshot.allowed, snapshot.rng);
  const playable = wholePlayable ?? canPlaceWholeSetFast(snapshot.mask, set, {
    branchLimitRoot: DDA_TUNING.fastWholeSetRoot,
    branchLimitChild: DDA_TUNING.fastWholeSetChild
  });
  return evaluateSet(snapshot.mask, set, {
    target: snapshot.target,
    pressure: snapshot.pressure,
    wantsCombo: snapshot.wantsCombo,
    mode: snapshot.mode,
    generationMode: snapshot.generationMode,
    player: snapshot.player,
    wholePlayable: playable,
    fastScore: scoreHandFast(set, snapshot),
    deep: false,
    policy: snapshot.policy,
    metrics: snapshot.metrics
  });
}

export function selectBestHand(rankedCandidates, snapshot) {
  let bestSet = null;
  let bestScore = Number.NEGATIVE_INFINITY;
  let bestStrict = false;
  for (const [index, candidate] of rankedCandidates.entries()) {
    const root = index < 2 ? DDA_TUNING.fastWholeSetRoot + 2 : DDA_TUNING.fastWholeSetRoot;
    const child = index < 2 ? DDA_TUNING.fastWholeSetChild + 2 : DDA_TUNING.fastWholeSetChild;
    const wholePlayable = canPlaceWholeSetFast(snapshot.mask, candidate.set, { branchLimitRoot: root, branchLimitChild: child });
    const score = scoreHandDeep(candidate.set, snapshot, wholePlayable);
    if (score > bestScore) {
      bestScore = score;
      bestSet = candidate.set;
      bestStrict = wholePlayable;
    }
  }
  if (snapshot.guarantee === 'strict' && bestSet && !bestStrict) {
    bestStrict = canPlaceWholeSetBudgeted(snapshot.mask, bestSet, {
      branchLimitRoot: DDA_TUNING.budgetWholeSetRoot,
      branchLimitChild: DDA_TUNING.budgetWholeSetChild
    });
  }
  if (!bestSet || (snapshot.guarantee === 'strict' && !bestStrict)) return null;
  return bestSet;
}

export function fallbackPlayableHand(snapshot) {
  return guaranteedFallbackSet(snapshot.mask, snapshot.allowed, snapshot.rng, snapshot);
}

export function evaluateSet(mask, shapes, ctx) {
  const { target, pressure, wantsCombo, mode, player, wholePlayable, fastScore = 0, deep = true } = ctx;
  const generationMode = ctx.generationMode ?? toGenerationMode(mode, ctx.policy ?? {}, ctx.metrics ?? {}, player ?? {});
  const difficulty = shapes.reduce((sum, s) => sum + s.difficulty, 0);
  let score = fastScore - Math.abs(difficulty - target) * 1.7;

  const { rescue, combo, heavy, precision, clears, safe, bestImmediate, shapeScore } = collectShapeMetrics(mask, shapes, pressure);
  score += shapeScore;

  const seq = deep ? simulateBestSequence(mask, shapes, TRAY_SIZE) : greedySequence(mask, shapes);
  const route = deep ? routeCountLite(mask, shapes, DDA_TUNING.routeLiteLimit) : routeEstimate(mask, shapes);
  const routeScore = Math.min(1, route / 8) * 20;
  const diversity = shapeRouteDiversity(shapes) * 12;
  const comboScore = scoreHandForCombo(mask, shapes, { pressure, wantsCombo, generationMode });
  const modeBonus = computeModeBonus(generationMode, mode, wantsCombo, rescue, safe, heavy, combo, comboScore, diversity, difficulty, seq);

  score += seq.lines * 56 + seq.comboSetup * 56 + seq.openArea * 24 + seq.boardHealth * 25 - seq.danger * 42;
  score += clears * 1.2 + Math.min(20, safe) * 0.72 + bestImmediate * 14 + routeScore + diversity + modeBonus + comboScore * 0.08;
  score += rescue * (pressure > 0.56 ? 11.5 : 1.7);
  score += combo * (wantsCombo ? 12.5 : 4.2);
  score += precision * (wantsCombo ? 4.0 : 1.5);
  score -= heavy * (pressure > 0.60 ? 18.5 : -1.7);
  score = applySituationalPenalties(score, generationMode, wantsCombo, wholePlayable, seq, route, heavy, rescue, pressure, player);
  return applyRepetitionPenalty(score, shapes, player);
}

function collectShapeMetrics(mask, shapes, pressure) {
  let rescue = 0, combo = 0, heavy = 0, precision = 0;
  let clears = 0, safe = 0, bestImmediate = 0, shapeScore = 0;
  for (const shape of shapes) {
    const evals = placementEvalsCached(mask, shape, 10);
    const best = evals[0];
    if (!best) { shapeScore -= 140; continue; }
    clears += evals.filter((e) => e.lineCount > 0).length;
    safe += evals.filter((e) => e.dangerAfter <= Math.max(0.30, pressure) + 0.08).length;
    bestImmediate = Math.max(bestImmediate, best.lineCount);
    if (shape.tag === TAG.RESCUE || shape.tag === TAG.GAP) rescue++;
    if (shape.tag === TAG.COMBO) combo++;
    if (shape.tag === TAG.HEAVY) heavy++;
    if (shape.tag === TAG.PRECISION) precision++;
    shapeScore += best.lineCount * 22 + best.comboSetup * 30 + best.openArea * 13 + best.reserve3x3 * 7 - best.dangerAfter * 18 - best.deadPocketPenalty * 11;
  }
  return { rescue, combo, heavy, precision, clears, safe, bestImmediate, shapeScore };
}

function computeModeBonus(generationMode, mode, wantsCombo, rescue, safe, heavy, combo, comboScore, diversity, difficulty, seq) {
  if (generationMode === 'assist') {
    return rescue * 18 + safe * 0.45 + (seq.danger < 0.64 ? 22 : -34) - heavy * 13;
  }
  if (generationMode === 'neutral' && (mode === 'combo' || wantsCombo)) {
    return combo * 15 + seq.comboSetup * 28 + seq.lines * 20 + comboScore * 0.10;
  }
  if (generationMode === 'pressure') {
    return (heavy <= 1 ? 13 : -28) + diversity + Math.min(22, difficulty * 1.4) - rescue * 1.4;
  }
  return diversity * 0.8;
}

function applySituationalPenalties(score, generationMode, wantsCombo, wholePlayable, seq, route, heavy, rescue, pressure, player) {
  let result = score;
  if (wholePlayable) result += 34; else result -= 110;
  if (wantsCombo && seq.lines === 0 && seq.comboSetup < 0.46) result -= 42;
  if (pressure > 0.70 && seq.danger > 0.66) result -= 54;
  if (generationMode === 'assist' && route < 2) result -= 36;
  if (generationMode === 'pressure' && !wholePlayable) result -= 140;
  if (generationMode === 'pressure' && heavy > 1) result -= 36;
  if (generationMode === 'assist' && rescue === 0 && pressure > 0.58) result -= 42;
  if (player.mode === 'endless' && player.moves > 130 && heavy === 0 && pressure < 0.55) result -= 6;
  return result;
}

function quickPlacementEvals(mask, shape, limit = 8) {
  const cacheKey = `${boardHashMask(mask)}|${shape?.name ?? 'none'}|${limit}`;
  if (QUICK_EVAL_CACHE.has(cacheKey)) {
    const val = QUICK_EVAL_CACHE.get(cacheKey);
    // LRU touch: delete+set to move to end of insertion order
    QUICK_EVAL_CACHE.delete(cacheKey);
    QUICK_EVAL_CACHE.set(cacheKey, val);
    return val;
  }
  const placements = legalPlacementsMask(mask, shape);
  if (!placements.length) { QUICK_EVAL_CACHE.set(cacheKey, []); return []; }
  const sample = placements.length <= limit ? placements : stridedSample(placements, limit);
  const evals = [];
  for (const placement of sample) {
    const result = applyPlacementMask(mask, placement);
    const metrics = analyzeFast(result.maskRows);
    const dangerAfter = metrics.danger ?? 1;
    const comboSetup = metrics.comboSetup ?? 0;
    const openArea = metrics.largestEmptyRegionRatio ?? 0;
    const reserve3x3 = metrics.reserve3x3 ? 1 : 0;
    const deadPocketPenalty = metrics.deadPocketPenalty ?? 0;
    const score = result.lineCount * 58 + comboSetup * 38 + openArea * 24 + reserve3x3 * 9 - dangerAfter * 30 - deadPocketPenalty * 14 + (result.perfectClear ? 110 : 0) + shape.comboAffinity * 6 - shape.risk * 8;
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
      deadPocketPenalty,
      score
    });
  }
  const sorted = evals.sort((a, b) => b.score - a.score);
  lruEvictIfNeeded(QUICK_EVAL_CACHE, QUICK_EVAL_CACHE_LIMIT);
  QUICK_EVAL_CACHE.set(cacheKey, sorted);
  return sorted;
}

function quickBestEval(mask, shape) {
  return quickPlacementEvals(mask, shape, 7)[0] ?? null;
}

export function scoreHandForCombo(mask, shapes, ctx = {}) {
  let immediateClearScore = 0;
  let twoStepComboScore = 0;
  let survivabilityScore = 0;
  let pocketPenalty = 0;
  const filtered = shapes.filter(Boolean);
  for (let i = 0; i < filtered.length; i++) {
    const first = filtered[i];
    const firstEvals = quickPlacementEvals(mask, first, 6);
    for (const evalA of firstEvals) {
      immediateClearScore += evalA.lineCount * 90 + (evalA.lineCount >= 2 ? 70 : 0);
      survivabilityScore += Math.min(1, evalA.openArea) * 12 + evalA.reserve3x3 * 8 - evalA.dangerAfter * 10;
      pocketPenalty += (evalA.deadPocketPenalty ?? 0) * 14;
      for (let j = 0; j < filtered.length; j++) {
        if (j === i) continue;
        const second = filtered[j];
        const evalB = quickBestEval(evalA.result.maskRows, second);
        if (!evalB) { pocketPenalty += 7; continue; }
        if (evalB.lineCount > 0) twoStepComboScore += 55 + evalB.lineCount * 82 + evalB.comboSetup * 26;
        else twoStepComboScore += evalB.comboSetup * 14;
      }
    }
  }
  const pressurePenalty = (ctx.pressure ?? 0) > 0.68 ? 0.72 : 1;
  const riskPenalty = filtered.reduce((sum, shape) => sum + (shape.tag === TAG.HEAVY ? 26 : 0) + (shape.risk ?? 0) * 10 + Math.max(0, shape.size - 5) * 2.5, 0);
  const affinityBonus = filtered.reduce((sum, shape) => sum + (shape.comboAffinity ?? 0) * 3, 0);
  return (immediateClearScore * 1.35 + twoStepComboScore * pressurePenalty * 1.20 + survivabilityScore + affinityBonus - pocketPenalty - riskPenalty) / Math.max(1, filtered.length * 8);
}


export function toGenerationMode(targetMode, policy = {}, metrics = {}, player = {}) {
  const legal = metrics.legalPlacements ?? metrics.validMoveCount ?? 99;
  const struggling = (player.drought ?? 0) >= 4 || (player.invalid ?? 0) >= 3 || (player.recentInvalidRate ?? 0) > 0.38 || (player.recentFailRiskCount ?? 0) >= 3 || (player.averageMoveQuality ?? 0.5) < 0.32;
  if (targetMode === 'safety' || struggling || (policy.assistNeed ?? 0) > 0.66 || legal <= 5) return 'assist';
  if (targetMode === 'skill' || ((policy.masteryPush ?? 0) > 0.58 && player.playerStyle !== 'safe')) return 'pressure';
  return 'neutral';
}

function buildGenerationFeatureSketch(fastMetrics, allowed) {
  const tagCounts = allowed.reduce((acc, shape) => {
    acc[shape.tag] = (acc[shape.tag] ?? 0) + 1;
    return acc;
  }, {});
  const estimatedLegal = Math.max(0, Math.min(192, (fastMetrics.emptyCount ?? 0) * 2.2 + allowed.length * 2.8));
  const heavyRatio = (tagCounts[TAG.HEAVY] ?? 0) / Math.max(1, allowed.length);
  const comboRatio = ((tagCounts[TAG.COMBO] ?? 0) + (tagCounts[TAG.PRECISION] ?? 0) * 0.4) / Math.max(1, allowed.length);
  return {
    validMoveCount: estimatedLegal,
    totalFitCount: estimatedLegal,
    legalPlacements: estimatedLegal,
    validMoveCountByPiece: {},
    pieceFitEntropy: Math.min(1, allowed.length / 37),
    deadZoneRisk: fastMetrics.deadPocketPenalty ?? 0,
    boardHealthScore: fastMetrics.boardHealth ?? 1 - (fastMetrics.danger ?? 0),
    clearPotential: fastMetrics.clearPotential ?? (fastMetrics.oneAwayLines > 0 ? 0.25 : 0),
    heavyAvailability: heavyRatio,
    comboAvailability: comboRatio
  };
}

function enrichPlayerModel(player) {
  const recentClearRate = Number.isFinite(player.recentClearRate) ? player.recentClearRate : Math.max(0, Math.min(1, (player.lines ?? 0) / Math.max(1, (player.moves ?? 1) * 1.5)));
  const averageMoveQuality = Number.isFinite(player.averageMoveQuality) ? player.averageMoveQuality : Math.max(0.15, Math.min(0.85, 0.45 + recentClearRate * 0.30 - Math.min(0.25, (player.drought ?? 0) * 0.05)));
  const playerStyle = player.playerStyle ?? (averageMoveQuality > 0.64 ? 'aggressive' : averageMoveQuality < 0.38 ? 'safe' : 'balanced');
  return { ...player, recentClearRate, averageMoveQuality, playerStyle };
}

function applyRepetitionPenalty(score, shapes, player) {
  const recent = new Set(player.recentShapeNames ?? []);
  const repeated = shapes.filter((shape) => recent.has(shape.name)).length;
  const weight = player.repetitionPenaltyWeight ?? 0.70;
  return score - repeated * (4.0 + weight * 2.5) - Math.max(0, trayDifficulty(shapes.map((shape) => ({ shape }))) - 7.5) * 0.4;
}

function openingSet(allowed, rng, player) {
  const byTag = (tag) => allowed.filter((shape) => shape.tag === tag);
  const combo = byTag(TAG.COMBO);
  const normal = allowed.filter((shape) => shape.tag === TAG.NORMAL || shape.tag === TAG.PRECISION);
  const rescue = allowed.filter((shape) => shape.tag === TAG.RESCUE || shape.tag === TAG.GAP);
  const heavy = allowed.filter((shape) => shape.tag === TAG.HEAVY);
  const poolA = combo.length ? combo : allowed;
  const poolB = normal.length ? normal : allowed;
  const poolC = (player.level > 18 && heavy.length && rng.next() < 0.22) ? heavy : (rescue.length ? rescue : allowed);
  return [rng.pick(poolA), rng.pick(poolB), rng.pick(poolC)].filter(Boolean).slice(0, TRAY_SIZE);
}

function enrichFastMetrics(fastMetrics, allowed) {
  const legalPlacements = Math.max(allowed.length * 8, fastMetrics.emptyCount ?? 0);
  const oneMoveClearPotential = fastMetrics.oneAwayLines > 0 ? 0.25 : 0;
  return {
    ...fastMetrics,
    legalPlacements,
    clearPlacements: fastMetrics.oneAwayLines + Math.floor(fastMetrics.twoAwayLines / 2),
    multiClearPlacements: Math.floor((fastMetrics.oneAwayLines + fastMetrics.twoAwayLines) / 4),
    oneMoveClearPotential,
    twoStepComboPotential: fastMetrics.comboOpportunity ?? fastMetrics.comboSetup ?? 0,
    comboOpportunity: fastMetrics.comboOpportunity ?? fastMetrics.comboSetup ?? 0
  };
}

function rankCandidatesFast(mask, candidateSets, allowed, rng, ctx) {
  const seen = new Set();
  const ranked = [];
  for (const raw of candidateSets) {
    const set = sanitizeSet(raw, allowed, rng);
    if (set.length !== TRAY_SIZE || !set.every(Boolean)) continue;
    const key = set.map((s) => s.name).sort().join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    if (!set.every((shape) => canPlaceAnywhereMask(mask, shape))) continue;
    ranked.push({ set, score: fastSetScore(mask, set, ctx) });
  }
  return ranked.sort((a, b) => b.score - a.score);
}

function fastSetScore(mask, shapes, ctx) {
  const { target, pressure, wantsCombo, mode, generationMode = toGenerationMode(mode, ctx.policy ?? {}, ctx.metrics ?? {}, ctx.player ?? {}) } = ctx;
  const difficulty = shapes.reduce((sum, s) => sum + s.difficulty, 0);
  let score = -Math.abs(difficulty - target) * 1.25 + shapeRouteDiversity(shapes) * 12 + routeEstimate(mask, shapes) * 1.8;
  let rescue = 0, combo = 0, heavy = 0;
  for (const shape of shapes) {
    const best = quickBestEval(mask, shape);
    if (!best) { score -= 90; continue; }
    score += best.score * 0.18 + best.lineCount * 18 + best.comboSetup * 16 + best.reserve3x3 * 6 - best.dangerAfter * 10;
    if (shape.tag === TAG.RESCUE || shape.tag === TAG.GAP) rescue++;
    if (shape.tag === TAG.COMBO) combo++;
    if (shape.tag === TAG.HEAVY) heavy++;
  }
  if (generationMode === 'assist') score += rescue * 21 - heavy * 18 + (shapes.some((s) => s.size <= 3) ? 9 : -8);
  if (generationMode === 'neutral' && (mode === 'combo' || wantsCombo)) score += combo * 18 + shapes.reduce((sum, shape) => sum + (shape.comboAffinity ?? 0), 0) * 6;
  if (generationMode === 'pressure') score += Math.min(24, difficulty * 1.8) + heavy * 5 - rescue * 1.5;
  if (pressure > 0.62 && heavy > 1) score -= 30;
  return applyRepetitionPenalty(score, shapes, ctx.player ?? {});
}

function greedySequence(mask, shapes) {
  let current = mask;
  let remaining = shapes.filter(Boolean);
  let lines = 0;
  let comboSetup = 0;
  let danger = 1;
  let openArea = 0;
  let boardHealth = 0;
  let reserve3x3 = 0;
  while (remaining.length) {
    let best = null;
    let bestIndex = -1;
    for (let i = 0; i < remaining.length; i++) {
      const evalItem = quickBestEval(current, remaining[i]);
      if (!evalItem) continue;
      if (!best || evalItem.score > best.score) { best = evalItem; bestIndex = i; }
    }
    if (!best) return { playable: false, lines, comboSetup, danger: Math.max(danger, 0.85), openArea, boardHealth, reserve3x3 };
    lines += best.lineCount;
    comboSetup = Math.max(comboSetup, best.comboSetup);
    danger = Math.min(danger, best.dangerAfter);
    openArea = Math.max(openArea, best.openArea);
    boardHealth = Math.max(boardHealth, 1 - best.dangerAfter);
    reserve3x3 = reserve3x3 || best.reserve3x3;
    current = best.result.maskRows;
    remaining = remaining.filter((_, idx) => idx !== bestIndex);
  }
  return { playable: true, lines, comboSetup, danger, openArea, boardHealth, reserve3x3 };
}

function dedupeSet(candidates) {
  const seen = new Set();
  const result = [];
  for (const s of candidates) {
    if (s && !seen.has(s.name)) { seen.add(s.name); result.push(s); }
  }
  return result.length >= TRAY_SIZE ? result.slice(0, TRAY_SIZE) : null;
}

function buildCandidateSets(mask, allowed, pools, rng, ctx) {
  const { pressure, target, wantsCombo, mode, generationMode = toGenerationMode(mode, ctx.policy ?? {}, ctx.metrics ?? {}, ctx.player ?? {}) } = ctx;
  const sets = [];
  const safeA = bestFromPool(mask, pools.rescue, ctx);
  const safeB = bestFromPool(mask, pools.gap, ctx, [safeA]);
  const comboA = bestFromPool(mask, pools.combo, ctx);
  const precisionA = bestFromPool(mask, pools.precision, ctx, [comboA]);
  const heavyA = bestFromPool(mask, pools.heavy, ctx);
  const heavyB = bestFromPool(mask, pools.heavy, ctx, [heavyA]);
  const normalA = bestFromPool(mask, pools.normal, ctx);
  const normalB = bestFromPool(mask, pools.normal, ctx, [normalA]);

  const push = (candidates) => {
    const set = dedupeSet(candidates);
    if (set) sets.push(set);
  };

  push([safeA, comboA, precisionA]);
  push([comboA, safeA, safeB]);
  push([safeA, safeB, precisionA]);
  push([safeA, precisionA, normalA]);

  if (generationMode === 'assist') {
    push([safeA, safeB, bestFromPool(mask, pools.rescue.concat(pools.gap), ctx, [safeA, safeB])]);
    push([safeA, precisionA, bestFromPool(mask, pools.rescue.concat(allowed), ctx, [safeA, precisionA])]);
    push([safeA, comboA, bestFromPool(mask, pools.gap.concat(pools.combo), ctx, [safeA, comboA])]);
  } else if (generationMode === 'neutral') {
    push([comboA, precisionA, bestFromPool(mask, pools.combo.concat(pools.rescue), ctx, [comboA, precisionA])]);
    push([comboA, safeA, bestFromPool(mask, pools.combo.concat(pools.precision), ctx, [comboA, safeA])]);
    push([normalA, comboA, safeA]);
  } else if (generationMode === 'pressure') {
    push([comboA, normalA, heavyA]);
    push([precisionA, normalA, heavyA]);
    if (pressure < 0.48) push([comboA, heavyA, normalB]);
    if (pressure < 0.40 && heavyA !== heavyB) push([normalA, heavyA, heavyB]);
  }

  const breadth = generationMode === 'assist'
    ? Math.max(4, DDA_TUNING.highPressureCandidateBreadth - 7)
    : generationMode === 'pressure'
      ? Math.max(5, DDA_TUNING.midPressureCandidateBreadth - 4)
      : Math.max(5, (wantsCombo ? DDA_TUNING.midPressureCandidateBreadth : DDA_TUNING.lowPressureCandidateBreadth) - 3);

  for (let i = 0; i < breadth; i++) {
    push([
      pickWeighted(mask, allowed, rng, { pressure, target, wantsCombo, mode, generationMode, slot: 0 }),
      pickWeighted(mask, allowed, rng, { pressure, target, wantsCombo, mode, generationMode, slot: 1 }),
      pickWeighted(mask, allowed, rng, { pressure, target, wantsCombo, mode, generationMode, slot: 2 })
    ]);
  }

  const bridge = uniqueShapes([...pools.combo.slice(0, 3), ...pools.precision.slice(0, 3), ...pools.rescue.slice(0, 3), ...pools.gap.slice(0, 3)]).slice(0, 7);
  for (let i = 0; i < bridge.length - 1; i++) {
    const a = bridge[i];
    const b = bridge[(i + 1) % bridge.length];
    if (a && b && a !== b) push([a, b, bestFromPool(mask, pools.rescue.concat(allowed), ctx, [a, b])]);
  }
  return sets;
}

function fairRandomSet(mask, allowed, rng, player) {
  let best = null;
  let bestScore = -Infinity;
  for (let attempt = 0; attempt < 12; attempt++) {
    const set = Array.from({ length: TRAY_SIZE }, (_, slot) => rng.weighted(allowed, (shape) => {
      let w = 1 / Math.max(0.75, shape.difficulty);
      if (shape.tag === TAG.HEAVY && (player.level ?? 1) < 12) w *= 0.32;
      if (slot === 2 && shape.tag === TAG.COMBO) w *= 1.25;
      return w;
    }));
    const playable = canPlaceWholeSetFast(mask, set, { branchLimitRoot: 8, branchLimitChild: 10 });
    const seq = greedySequence(mask, set);
    const score = (playable ? 100 : 0) + seq.openArea * 14 + seq.lines * 16 - seq.danger * 22 + shapeRouteDiversity(set) * 8;
    if (score > bestScore) { bestScore = score; best = set; }
    if (playable && attempt > 4) break;
  }
  return best && canPlaceWholeSetBudgeted(mask, best, { branchLimitRoot: 14, branchLimitChild: 18 }) ? best : guaranteedFallbackSet(mask, allowed, rng, { pressure: 0.5, wantsCombo: false, mode: 'balanced' });
}

function guaranteedFallbackSet(mask, allowed, rng, ctx) {
  const sorted = allowed.slice().sort((a, b) => shapeSafetyScore(mask, b, ctx) - shapeSafetyScore(mask, a, ctx));
  const safePool = sorted.filter((s) => s.tag === TAG.RESCUE || s.tag === TAG.GAP || s.size <= 3).slice(0, 8);
  const comboPool = sorted.filter((s) => s.tag === TAG.COMBO || s.tag === TAG.PRECISION).slice(0, 8);
  const first = sorted[0] ?? allowed[0];
  const templates = [
    [safePool[0], safePool[1] ?? first, comboPool[0] ?? first],
    [safePool[0] ?? first, comboPool[0] ?? first, comboPool[1] ?? safePool[1] ?? first],
    [first, safePool[0] ?? first, safePool[1] ?? first]
  ].filter((set) => set.every(Boolean));

  for (const set of templates) if (canPlaceWholeSetBudgeted(mask, set, { branchLimitRoot: 14, branchLimitChild: 18 })) return set;

  const shortlist = uniqueShapes([...safePool, ...comboPool, ...sorted.slice(0, 7)]).slice(0, Math.min(6, sorted.length));
  let best = null;
  let bestScore = -Infinity;
  for (const a of shortlist) {
    for (const b of shortlist) {
      const pair = [a, b];
      if (!canPlaceWholeSetFast(mask, pair, { branchLimitRoot: 8, branchLimitChild: 10 })) continue;
      for (const c of shortlist) {
        const set = [a, b, c];
        if (!canPlaceWholeSetFast(mask, set, { branchLimitRoot: 8, branchLimitChild: 10 })) continue;
        const seq = greedySequence(mask, set);
        const score = seq.openArea * 35 + seq.lines * 35 + seq.comboSetup * 28 - seq.danger * 38 + shapeRouteDiversity(set) * 10;
        if (score > bestScore) { bestScore = score; best = set; }
      }
    }
  }
  if (best) return best;
  return [first, first, first].filter(Boolean);
}

function buildPools(mask, allowed, ctx) {
  const pool = (predicate) => allowed.filter(predicate).sort((a, b) => shapeSafetyScore(mask, b, ctx) - shapeSafetyScore(mask, a, ctx));
  const rescue = pool((s) => s.tag === TAG.RESCUE);
  const gap = pool((s) => s.tag === TAG.GAP || s.tag === TAG.RESCUE);
  const combo = pool((s) => s.tag === TAG.COMBO);
  const precision = pool((s) => s.tag === TAG.PRECISION || s.tag === TAG.GAP);
  const heavy = pool((s) => s.tag === TAG.HEAVY);
  const normal = pool((s) => s.tag === TAG.NORMAL || s.tag === TAG.PRECISION || s.tag === TAG.COMBO);
  return { rescue: rescue.length ? rescue : allowed, gap: gap.length ? gap : allowed, combo: combo.length ? combo : allowed, precision: precision.length ? precision : allowed, heavy: heavy.length ? heavy : allowed, normal: normal.length ? normal : allowed };
}

function bestFromPool(mask, pool, ctx, used = []) {
  const source = pool.length ? pool : SHAPES.filter((shape) => canPlaceAnywhereMask(mask, shape));
  return source.slice().sort((a, b) => shapeSafetyScore(mask, b, ctx, used) - shapeSafetyScore(mask, a, ctx, used))[0];
}

function shapeSafetyScore(mask, shape, ctx = {}, used = []) {
  const best = quickBestEval(mask, shape);
  if (!best) return -999;
  let score = best.score;
  if (ctx.pressure > 0.62 && (shape.tag === TAG.RESCUE || shape.tag === TAG.GAP)) score += 24;
  if (ctx.pressure > 0.62 && shape.tag === TAG.HEAVY) score -= 36;
  if (ctx.wantsCombo && shape.tag === TAG.COMBO) score += 22;
  if (best.reserve3x3) score += 5;
  if (used.includes(shape)) score -= 8;
  return score;
}

function pickWeighted(mask, allowed, rng, ctx) {
  return rng.weighted(allowed, (shape) => {
    const evalScore = quickBestEval(mask, shape)?.score ?? -80;
    let weight = 18 - Math.abs(shape.difficulty - ctx.target / 3) * 1.8 + clampRange(evalScore / 9, -10, 20);
    if (ctx.generationMode === 'assist' && (shape.tag === TAG.RESCUE || shape.tag === TAG.GAP || shape.size <= 3)) weight += 28;
    if (ctx.generationMode === 'assist' && shape.tag === TAG.HEAVY) weight -= 38;
    if ((ctx.generationMode === 'neutral' || ctx.wantsCombo) && shape.tag === TAG.COMBO) weight += 25;
    if (ctx.generationMode === 'pressure' && shape.tag === TAG.HEAVY && ctx.pressure < 0.56) weight += 16;
    if (ctx.generationMode === 'pressure' && shape.tag === TAG.RESCUE) weight -= 5;
    if (ctx.slot === 2 && shape.tag === TAG.HEAVY && ctx.pressure < 0.48) weight += 6;
    if (shape.size <= 3 && ctx.pressure > 0.60) weight += 10;
    return Math.max(1, weight);
  });
}

function sanitizeSet(raw, allowed, rng) {
  const result = raw.filter(Boolean).slice(0, TRAY_SIZE);
  while (result.length < TRAY_SIZE) result.push(rng.pick(allowed));
  return result;
}

function makePieces(shapes, player, rng) {
  const safeShapes = shapes.filter(Boolean).slice(0, TRAY_SIZE);
  return safeShapes.map((shape, index) => ({
    id: `${player.setCounter}-${index}-${shape.name}-${rng.int(9999)}`,
    shape,
    color: (player.setCounter + index + player.level) % COLORS.length
  }));
}

function uniqueShapes(items) {
  const seen = new Set();
  const out = [];
  for (const item of items.filter(Boolean)) {
    if (seen.has(item.name)) continue;
    seen.add(item.name);
    out.push(item);
  }
  return out;
}

function clampRange(v, min, max) { return Math.max(min, Math.min(max, v)); }

export function clearPieceGeneratorCache() {
  QUICK_EVAL_CACHE.clear();
}
