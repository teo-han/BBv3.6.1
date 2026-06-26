export {
  boardSignature,
  boardToBitMask,
  bitMaskToBoard,
  canPlace,
  canPlaceAnywhere,
  cloneBitMask,
  cloneBoard,
  colCounts,
  createEmptyBoard,
  hasAnyMove,
  inside,
  placeAndClear,
  placementsFor,
  previewLines,
  rowCounts,
  validateBoard,
} from '../engine/blockRules.js';

import {
  canPlace,
  cloneBoard,
  createEmptyBoard,
  placeAndClear,
  rowCounts,
  colCounts,
  validateBoard,
  inside,
} from '../engine/blockRules.js';
import { boardToMask, floodLargestEmptyMask, hasEmptySquareMask } from '../engine/boardMask.js';
import { GRID_SIZE, EMPTY } from './constants.js';

// ── Güvenli placement — exception fırlatmaz ──────────────────────────────
export function placeAndClearSafe(board, shape, row, col, colorValue) {
  if (!validateBoard(board)) {
    return { ok: false, error: 'invalid_board', result: null };
  }
  if (!Number.isInteger(colorValue) || colorValue <= EMPTY) {
    return { ok: false, error: 'invalid_color', result: null };
  }
  if (!canPlace(board, shape, row, col)) {
    return { ok: false, error: 'cannot_place', result: null };
  }
  try {
    const result = placeAndClear(board, shape, row, col, colorValue);
    return { ok: true, error: null, result };
  } catch (err) {
    return { ok: false, error: err?.message ?? 'unknown', result: null };
  }
}

// ── Tam placement doğrulama ─────────────────────────────────────────────
export function validatePlacement(board, shape, row, col) {
  if (!board || !shape) return { valid: false, reason: 'missing_args' };
  if (!validateBoard(board)) return { valid: false, reason: 'invalid_board' };
  if (!shape.cells || !shape.cells.length) return { valid: false, reason: 'invalid_shape' };
  if (row < 0 || col < 0) return { valid: false, reason: 'out_of_bounds' };
  if (row + shape.height > GRID_SIZE) return { valid: false, reason: 'out_of_bounds' };
  if (col + shape.width  > GRID_SIZE) return { valid: false, reason: 'out_of_bounds' };
  for (const cell of shape.cells) {
    const r = row + cell.row, c = col + cell.col;
    if (!inside(r, c)) return { valid: false, reason: 'out_of_bounds' };
    if (board[r][c] !== EMPTY) return { valid: false, reason: 'cell_occupied' };
  }
  return { valid: true, reason: null };
}

// ── Board özet istatistikleri ───────────────────────────────────────────
export function boardStats(board) {
  if (!validateBoard(board)) return null;
  const rows = rowCounts(board);
  const cols = colCounts(board);
  const totalFilled = rows.reduce((a, b) => a + b, 0);
  const totalCells  = GRID_SIZE * GRID_SIZE;
  const mask        = boardToMask(board);
  return {
    filledCells:      totalFilled,
    emptyCells:       totalCells - totalFilled,
    fillRatio:        totalFilled / totalCells,
    oneAwayRows:      rows.filter(v => v === GRID_SIZE - 1).length,
    oneAwayCols:      cols.filter(v => v === GRID_SIZE - 1).length,
    twoAwayRows:      rows.filter(v => v === GRID_SIZE - 2).length,
    twoAwayCols:      cols.filter(v => v === GRID_SIZE - 2).length,
    largestEmptyArea: floodLargestEmptyMask(mask),
    has3x3Empty:      hasEmptySquareMask(mask, 3),
    rowFillCounts:    rows,
    colFillCounts:    cols,
  };
}

// ── En iyi boş 3x3 bölge ────────────────────────────────────────────────
export function findBestEmpty3x3(board) {
  if (!validateBoard(board)) return null;
  let best = null, bestScore = -1;
  const rows = rowCounts(board);
  const cols = colCounts(board);
  for (let r = 0; r <= GRID_SIZE - 3; r++) {
    for (let c = 0; c <= GRID_SIZE - 3; c++) {
      let empty = 0;
      for (let dr = 0; dr < 3; dr++)
        for (let dc = 0; dc < 3; dc++)
          if (board[r + dr][c + dc] === EMPTY) empty++;
      const rowBonus = (rows[r] >= GRID_SIZE - 2 ? 1 : 0) +
                       (rows[r+1] >= GRID_SIZE - 2 ? 1 : 0) +
                       (rows[r+2] >= GRID_SIZE - 2 ? 1 : 0);
      const colBonus = (cols[c] >= GRID_SIZE - 2 ? 1 : 0) +
                       (cols[c+1] >= GRID_SIZE - 2 ? 1 : 0) +
                       (cols[c+2] >= GRID_SIZE - 2 ? 1 : 0);
      const score = empty * 2 + rowBonus + colBonus;
      if (score > bestScore) { bestScore = score; best = { row: r, col: c, emptyCount: empty, score }; }
    }
  }
  return best;
}

// ── Boş komşular ────────────────────────────────────────────────────────
export function getAdjacentEmpty(board, row, col) {
  if (!validateBoard(board)) return [];
  const neighbors = [];
  for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    const nr = row + dr, nc = col + dc;
    if (inside(nr, nc) && board[nr][nc] === EMPTY) neighbors.push({ row: nr, col: nc });
  }
  return neighbors;
}

// ── Board bölgesini sıfırla ─────────────────────────────────────────────
export function clearBoardRegion(board, cells) {
  if (!validateBoard(board)) throw new Error('Invalid board');
  const next = cloneBoard(board);
  for (const { row, col } of cells) {
    if (inside(row, col)) next[row][col] = EMPTY;
  }
  return next;
}

// ── İki board arasındaki fark ───────────────────────────────────────────
export function boardDiff(before, after) {
  if (!validateBoard(before) || !validateBoard(after)) return { placed: [], cleared: [] };
  const placed = [], cleared = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const bv = before[r][c], av = after[r][c];
      if (bv === EMPTY && av !== EMPTY) placed.push({ row: r, col: c, color: av });
      if (bv !== EMPTY && av === EMPTY) cleared.push({ row: r, col: c, color: bv });
    }
  }
  return { placed, cleared };
}
