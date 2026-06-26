export {
  analyzeBoard,
  analyzeFast,
  comboSetupScore,
  countTinyPockets,
  hasEmptySquare,
  largestEmptyRegion,
  lightMetrics,
  placementEvals,
  shapeRouteDiversity,
  analyzeForPreview,
} from '../engine/blockAnalyzer.js';

import { boardToMask, rowFillCountsMask, colFillCountsMask, legalPlacementsMask } from '../engine/boardMask.js';
import { analyzeFast, placementEvalsMask } from '../engine/blockAnalyzer.js';
import { canPlaceAnywhereMask } from '../engine/boardMask.js';
import { GRID_SIZE, EMPTY } from './constants.js';

const AREA = GRID_SIZE * GRID_SIZE;

// ── Tehlike bölgesi analizi ─────────────────────────────────────────────
export function getThreatZones(board) {
  const mask = boardToMask(board);
  const half = GRID_SIZE >> 1;
  const quad = { TL: 0, TR: 0, BL: 0, BR: 0 };
  const quadArea = half * half;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (board[r][c] === EMPTY) continue;
      if (r < half && c < half) quad.TL++;
      else if (r < half)        quad.TR++;
      else if (c < half)        quad.BL++;
      else                      quad.BR++;
    }
  }
  for (const k of Object.keys(quad)) quad[k] /= quadArea;

  const cornerSize = 3, cornerArea = cornerSize * cornerSize;
  const cornerFill = (sr, sc) => {
    let n = 0;
    for (let r = sr; r < sr + cornerSize; r++)
      for (let c = sc; c < sc + cornerSize; c++)
        if (board[r][c] !== EMPTY) n++;
    return n / cornerArea;
  };
  const corners = {
    TL: cornerFill(0, 0), TR: cornerFill(0, GRID_SIZE - cornerSize),
    BL: cornerFill(GRID_SIZE - cornerSize, 0), BR: cornerFill(GRID_SIZE - cornerSize, GRID_SIZE - cornerSize),
  };
  const maxDensity = Math.max(...Object.values(quad));
  return {
    quadrantDensity: quad, cornerFillRatio: corners,
    criticalCornerCount: Object.values(corners).filter(v => v > 0.66).length,
    maxQuadrantDensity: maxDensity,
    threatScore: Math.min(1, maxDensity * 0.45 + Object.values(corners).filter(v => v > 0.66).length * 0.14 + (maxDensity > 0.80 ? 0.20 : 0)),
  };
}

// ── Pasif hint sinyalleri ────────────────────────────────────────────────
export function getPassiveHints(board, shapes = []) {
  const mask = boardToMask(board);
  const rows = rowFillCountsMask(mask);
  const cols = colFillCountsMask(mask);
  const hotCells = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    const need = GRID_SIZE - rows[r];
    if (need > 2) continue;
    const intensity = need === 1 ? 1.0 : 0.55;
    for (let c = 0; c < GRID_SIZE; c++)
      if (!(mask[r] & (1 << c))) hotCells.push({ row: r, col: c, intensity, axis: 'row' });
  }
  for (let c = 0; c < GRID_SIZE; c++) {
    const need = GRID_SIZE - cols[c];
    if (need > 2) continue;
    const intensity = need === 1 ? 1.0 : 0.55;
    for (let r = 0; r < GRID_SIZE; r++) {
      if (mask[r] & (1 << c)) continue;
      const existing = hotCells.find(h => h.row === r && h.col === c);
      if (existing) { existing.intensity = Math.min(1, existing.intensity + 0.30); existing.axis = 'both'; }
      else hotCells.push({ row: r, col: c, intensity, axis: 'col' });
    }
  }
  const clearableCellSet = new Map();
  for (const shape of shapes.filter(Boolean)) {
    const evals = placementEvalsMask(mask, shape, 4);
    for (const ev of evals) {
      if (ev.lineCount === 0) continue;
      for (const r of (ev.result?.clearedRows ?? []))
        for (let c = 0; c < GRID_SIZE; c++) clearableCellSet.set(`${r},${c}`, Math.max(clearableCellSet.get(`${r},${c}`) ?? 0, ev.lineCount / 4));
      for (const c of (ev.result?.clearedCols ?? []))
        for (let r = 0; r < GRID_SIZE; r++) clearableCellSet.set(`${r},${c}`, Math.max(clearableCellSet.get(`${r},${c}`) ?? 0, ev.lineCount / 4));
    }
  }
  return {
    hotCells: hotCells.sort((a, b) => b.intensity - a.intensity).slice(0, 10),
    clearableCells: [...clearableCellSet.entries()].map(([k, v]) => { const [r, c] = k.split(',').map(Number); return { row: r, col: c, intensity: v }; }).sort((a, b) => b.intensity - a.intensity).slice(0, 16),
    hasImmediateClear: clearableCellSet.size > 0,
    hotRowCount: rows.filter(v => v >= GRID_SIZE - 2).length,
    hotColCount: cols.filter(v => v >= GRID_SIZE - 2).length,
  };
}

// ── Son şans hamleleri ──────────────────────────────────────────────────
export function findLastChancePlacements(board, pieces) {
  const mask = boardToMask(board);
  const results = [];
  for (let si = 0; si < pieces.length; si++) {
    const piece = pieces[si];
    if (!piece?.shape) continue;
    const evals = placementEvalsMask(mask, piece.shape, 6);
    for (const ev of evals) {
      const remaining = pieces.filter((_, i) => i !== si && pieces[i]?.shape);
      const remainingShapes = remaining.map(p => p.shape);
      if (remainingShapes.every(s => canPlaceAnywhereMask(ev.result.maskRows, s))) {
        results.push({ pieceIndex: si, row: ev.row, col: ev.col, dangerAfter: ev.dangerAfter, lineCount: ev.lineCount, comboSetup: ev.comboSetup, openArea: ev.openArea, score: ev.score });
      }
    }
  }
  results.sort((a, b) => a.dangerAfter - b.dangerAfter);
  return { placements: results, hasSurvival: results.length > 0, bestSurvival: results[0] ?? null, isNearMiss: results.length > 0 && results.length <= 3 };
}

// ── Hızlı UI snapshot ──────────────────────────────────────────────────
export function getBoardSnapshot(board, shapes = []) {
  const mask = boardToMask(board);
  const fast = analyzeFast(mask);
  const rows = rowFillCountsMask(mask);
  const cols = colFillCountsMask(mask);
  const legalCount = shapes.reduce((sum, s) => sum + (s ? legalPlacementsMask(mask, s).length : 0), 0);
  return {
    fillRatio: fast.fillRatio, danger: fast.danger, boardHealth: fast.boardHealth,
    comboSetup: fast.comboSetup, reserve3x3: fast.reserve3x3, openArea: fast.largestEmptyRegionRatio,
    oneAwayLines: rows.filter(v => v === GRID_SIZE - 1).length + cols.filter(v => v === GRID_SIZE - 1).length,
    legalMoveCount: legalCount, isInDanger: fast.danger > 0.70, isCritical: fast.danger > 0.85 || legalCount <= 3,
  };
}

// ── Color Block varyantı — renk grubu analizi ──────────────────────────
export function analyzeColorGroups(board) {
  const GRID = board.length;
  const seen = Array.from({ length: GRID }, () => new Array(GRID).fill(false));
  const groups = [];
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      if (!board[r][c] || seen[r][c]) continue;
      const color = board[r][c], group = [], queue = [[r, c]];
      seen[r][c] = true;
      while (queue.length) {
        const [cr, cc] = queue.shift();
        group.push({ row: cr, col: cc });
        for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
          const nr = cr + dr, nc = cc + dc;
          if (nr >= 0 && nc >= 0 && nr < GRID && nc < GRID && !seen[nr][nc] && board[nr][nc] === color) {
            seen[nr][nc] = true; queue.push([nr, nc]);
          }
        }
      }
      groups.push({ color, size: group.length, cells: group });
    }
  }
  const matchable = groups.filter(g => g.size >= 3);
  const byColor = groups.reduce((acc, g) => { if (!acc[g.color]) acc[g.color] = []; acc[g.color].push(g); return acc; }, {});
  return { groups, matchableGroups: matchable, totalMatchableCells: matchable.reduce((s, g) => s + g.size, 0), largestGroup: groups.reduce((b, g) => g.size > b.size ? g : b, { size: 0 }), groupsByColor: byColor, colorCount: Object.keys(byColor).length, hasMatchableGroups: matchable.length > 0 };
}
