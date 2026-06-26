import { EMPTY, GRID_SIZE } from '../core/constants.js';
import { countBits8, placementAt, shapePlacementsCached, validateShapeCells } from './shapePlacementCache.js';

export const FULL_ROW = (1 << GRID_SIZE) - 1;

export function createMaskBoard() {
  return new Uint8Array(GRID_SIZE);
}

export function boardToMask(board) {
  const rows = new Uint8Array(GRID_SIZE);
  for (let r = 0; r < GRID_SIZE; r++) {
    let mask = 0;
    const sourceRow = board?.[r] ?? [];
    for (let c = 0; c < GRID_SIZE; c++) if (sourceRow[c] !== EMPTY) mask |= (1 << c);
    rows[r] = mask;
  }
  return rows;
}

export function maskToBoard(maskRows, fillValue = 1) {
  const board = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(EMPTY));
  for (let r = 0; r < GRID_SIZE; r++) {
    const mask = maskRows[r] ?? 0;
    for (let c = 0; c < GRID_SIZE; c++) if (mask & (1 << c)) board[r][c] = fillValue;
  }
  return board;
}

export function cloneMask(maskRows) {
  return new Uint8Array(maskRows);
}

/** String signature for persistent/debug use — kept for external API compatibility. */
export function boardSignatureMask(maskRows) {
  let out = '';
  for (let r = 0; r < GRID_SIZE; r++) out += ((maskRows[r] ?? 0) + 0x100).toString(16).slice(1);
  return out;
}

export function boardSignature(board) {
  return boardSignatureMask(boardToMask(board));
}

/** Fast 32-bit FNV-1a hash for cache keys. ~15x faster than boardSignatureMask. */
export function boardHashMask(maskRows) {
  let h = 2166136261;
  for (let r = 0; r < GRID_SIZE; r++) {
    h ^= (maskRows[r] ?? 0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

export function countBits(value) {
  return countBits8(value);
}

export function rowFillCountsMask(maskRows) {
  const rows = new Array(GRID_SIZE);
  for (let r = 0; r < GRID_SIZE; r++) rows[r] = countBits8(maskRows[r] ?? 0);
  return rows;
}

export function colFillCountsMask(maskRows) {
  const cols = new Array(GRID_SIZE).fill(0);
  for (let r = 0; r < GRID_SIZE; r++) {
    let mask = maskRows[r] ?? 0;
    while (mask) {
      const bit = mask & -mask;
      cols[31 - Math.clz32(bit)]++;
      mask ^= bit;
    }
  }
  return cols;
}

export function cellsValid(shape) {
  return validateShapeCells(shape);
}

export function shapePlacements(shape) {
  return shapePlacementsCached(shape);
}

export function canPlaceMask(maskRows, placementOrShape, row = 0, col = 0) {
  const placement = placementOrShape?.rowMasks ? placementOrShape : placementFor(placementOrShape, row, col);
  if (!placement) return false;
  for (const item of placement.rowMasks) {
    if (item.row < 0 || item.row >= GRID_SIZE) return false;
    if ((item.mask & ~FULL_ROW) !== 0) return false;
    if ((maskRows[item.row] & item.mask) !== 0) return false;
  }
  return true;
}

export function placementFor(shape, row, col) {
  return placementAt(shape, row, col);
}

export function legalPlacementsMask(maskRows, shape) {
  const placements = shapePlacementsCached(shape);
  const result = [];
  for (const placement of placements) if (canPlaceMask(maskRows, placement)) result.push(placement);
  return result;
}

export function canPlaceAnywhereMask(maskRows, shape) {
  const placements = shapePlacementsCached(shape);
  for (const placement of placements) if (canPlaceMask(maskRows, placement)) return true;
  return false;
}

export function previewMask(maskRows, shape, row, col) {
  const placement = placementFor(shape, row, col);
  const valid = !!placement && canPlaceMask(maskRows, placement);
  if (!valid) return { valid: false, rows: [], cols: [], lines: 0, projectedFilled: 0 };

  // Incremental: sadece shape'in dokunduğu satır/sütunlar hesaplanır
  const affectedRows = new Set();
  const affectedCols = new Set();
  for (const cell of shape.cells) {
    affectedRows.add(row + cell.row);
    affectedCols.add(col + cell.col);
  }

  const fullRows = [];
  const fullCols = [];

  for (const r of affectedRows) {
    let fills = countBits8(maskRows[r]);
    for (const cell of shape.cells) if (row + cell.row === r) fills++;
    if (fills >= GRID_SIZE) fullRows.push(r);
  }

  for (const c of affectedCols) {
    let fills = 0;
    for (let r = 0; r < GRID_SIZE; r++) if (maskRows[r] & (1 << c)) fills++;
    for (const cell of shape.cells) if (col + cell.col === c) fills++;
    if (fills >= GRID_SIZE) fullCols.push(c);
  }

  return { valid: true, rows: fullRows, cols: fullCols, lines: fullRows.length + fullCols.length, projectedFilled: 0 };
}

export function applyPlacementMask(maskRows, placement) {
  const next = cloneMask(maskRows);
  for (const item of placement.rowMasks) next[item.row] |= item.mask;

  const cols = colFillCountsMask(next);
  const clearedRows = [];
  const clearedCols = [];
  for (let r = 0; r < GRID_SIZE; r++) if (next[r] === FULL_ROW) clearedRows.push(r);
  for (let c = 0; c < GRID_SIZE; c++) if (cols[c] === GRID_SIZE) clearedCols.push(c);

  if (clearedRows.length || clearedCols.length) {
    for (const r of clearedRows) next[r] = 0;
    for (const c of clearedCols) {
      const bit = ~(1 << c) & FULL_ROW;
      for (let r = 0; r < GRID_SIZE; r++) next[r] &= bit;
    }
  }
  let filledAfter = 0;
  for (let r = 0; r < GRID_SIZE; r++) filledAfter += countBits8(next[r]);
  return { maskRows: next, clearedRows, clearedCols, lineCount: clearedRows.length + clearedCols.length, perfectClear: filledAfter === 0, filledAfter };
}

export function applyShapeMask(maskRows, shape, row, col) {
  const placement = placementFor(shape, row, col);
  if (!placement || !canPlaceMask(maskRows, placement)) return null;
  return applyPlacementMask(maskRows, placement);
}

/**
 * Tek BFS geçişi ile hem en büyük boş bölgeyi hem tüm bölge boyutlarını döndürür.
 * floodLargestEmptyMask + regionSizesMask'a göre ~%30 daha hızlı.
 */
export function floodAnalyzeMask(maskRows) {
  const seen = new Uint8Array(GRID_SIZE);
  const sizes = [];
  let largest = 0;
  const qr = new Int8Array(GRID_SIZE * GRID_SIZE);
  const qc = new Int8Array(GRID_SIZE * GRID_SIZE);

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const bit = 1 << c;
      if ((maskRows[r] & bit) || (seen[r] & bit)) continue;
      let head = 0, tail = 0, count = 0;
      qr[tail] = r; qc[tail] = c; tail++;
      seen[r] |= bit;
      while (head < tail) {
        const cr = qr[head], cc = qc[head];
        head++; count++;
        // inline pushIfEmpty to avoid closure scope issue with tail
        if (cr > 0) { const nb = 1 << cc; if (!(maskRows[cr - 1] & nb) && !(seen[cr - 1] & nb)) { seen[cr - 1] |= nb; qr[tail] = cr - 1; qc[tail] = cc; tail++; } }
        if (cr < GRID_SIZE - 1) { const nb = 1 << cc; if (!(maskRows[cr + 1] & nb) && !(seen[cr + 1] & nb)) { seen[cr + 1] |= nb; qr[tail] = cr + 1; qc[tail] = cc; tail++; } }
        if (cc > 0) { const nb = 1 << (cc - 1); if (!(maskRows[cr] & nb) && !(seen[cr] & nb)) { seen[cr] |= nb; qr[tail] = cr; qc[tail] = cc - 1; tail++; } }
        if (cc < GRID_SIZE - 1) { const nb = 1 << (cc + 1); if (!(maskRows[cr] & nb) && !(seen[cr] & nb)) { seen[cr] |= nb; qr[tail] = cr; qc[tail] = cc + 1; tail++; } }
      }
      sizes.push(count);
      if (count > largest) largest = count;
    }
  }
  return { largest, sizes };
}

export function floodLargestEmptyMask(maskRows) {
  const { largest } = floodAnalyzeMask(maskRows);
  return largest;
}

export function regionSizesMask(maskRows) {
  const { sizes } = floodAnalyzeMask(maskRows);
  return sizes;
}

export function hasEmptySquareMask(maskRows, size) {
  if (size <= 0 || size > GRID_SIZE) return false;
  const squareMask = (1 << size) - 1;
  for (let r = 0; r <= GRID_SIZE - size; r++) {
    for (let c = 0; c <= GRID_SIZE - size; c++) {
      let ok = true;
      const shifted = squareMask << c;
      for (let rr = 0; rr < size; rr++) if ((maskRows[r + rr] & shifted) !== 0) { ok = false; break; }
      if (ok) return true;
    }
  }
  return false;
}

export function emptyRunMax(maskRows, horizontal = true) {
  let best = 0;
  if (horizontal) {
    for (let r = 0; r < GRID_SIZE; r++) best = Math.max(best, longestZeroRun(maskRows[r]));
  } else {
    for (let c = 0; c < GRID_SIZE; c++) {
      let run = 0;
      for (let r = 0; r < GRID_SIZE; r++) {
        if ((maskRows[r] & (1 << c)) === 0) { run++; if (run > best) best = run; }
        else run = 0;
      }
    }
  }
  return best;
}

function longestZeroRun(rowMask) {
  let best = 0;
  let run = 0;
  for (let c = 0; c < GRID_SIZE; c++) {
    if ((rowMask & (1 << c)) === 0) { run++; best = Math.max(best, run); }
    else run = 0;
  }
  return best;
}
