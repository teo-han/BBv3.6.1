import { EMPTY, GRID_SIZE } from '../core/constants.js';
import {
  applyShapeMask,
  boardSignature as maskSignature,
  boardToMask,
  canPlaceAnywhereMask,
  canPlaceMask,
  cloneMask,
  colFillCountsMask,
  legalPlacementsMask,
  maskToBoard,
  placementFor,
  previewMask,
  rowFillCountsMask
} from './boardMask.js';

export function createEmptyBoard() {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(EMPTY));
}

export function validateBoard(board) {
  return Array.isArray(board) && board.length === GRID_SIZE && board.every((row) => Array.isArray(row) && row.length === GRID_SIZE && row.every((cell) => Number.isInteger(cell) && cell >= EMPTY));
}

export function cloneBoard(board) {
  if (!validateBoard(board)) throw new Error(`Invalid board: expected ${GRID_SIZE}x${GRID_SIZE} non-negative integer grid`);
  return board.map((row) => row.slice());
}

export function inside(row, col) {
  return row >= 0 && col >= 0 && row < GRID_SIZE && col < GRID_SIZE;
}

export function canPlace(board, shape, row, col) {
  if (!validateBoard(board)) return false;
  const mask = boardToMask(board);
  return canPlaceMask(mask, shape, row, col);
}

export function placementsFor(board, shape) {
  if (!validateBoard(board)) return [];
  return legalPlacementsMask(boardToMask(board), shape).map((p) => ({ row: p.row, col: p.col }));
}

export function canPlaceAnywhere(board, shape) {
  if (!validateBoard(board)) return false;
  return canPlaceAnywhereMask(boardToMask(board), shape);
}

export function hasAnyMove(board, pieces) {
  if (!validateBoard(board) || !Array.isArray(pieces)) return false;
  const mask = boardToMask(board);
  return pieces.some((piece) => piece?.shape && canPlaceAnywhereMask(mask, piece.shape));
}

export function rowCounts(board) {
  return rowFillCountsMask(boardToMask(board));
}

export function colCounts(board) {
  return colFillCountsMask(boardToMask(board));
}

export function previewLines(board, shape, row, col) {
  if (!validateBoard(board)) return { valid: false, rows: [], cols: [], lines: 0 };
  const preview = previewMask(boardToMask(board), shape, row, col);
  return { valid: preview.valid, rows: preview.rows, cols: preview.cols, lines: preview.lines };
}

export function placeAndClear(board, shape, row, col, colorValue) {
  if (!validateBoard(board)) throw new Error(`Invalid board for placement`);
  if (!Number.isInteger(colorValue) || colorValue <= EMPTY) throw new Error('colorValue must be positive');
  const mask = boardToMask(board);
  const placement = placementFor(shape, row, col);
  if (!placement || !canPlaceMask(mask, placement)) throw new Error(`Invalid placement ${shape?.name ?? 'unknown'} at ${row},${col}`);
  const result = applyShapeMask(mask, shape, row, col);
  const next = cloneBoard(board);
  for (const cell of shape.cells) next[row + cell.row][col + cell.col] = colorValue;
  const clearCells = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (result.clearedRows.includes(r) || result.clearedCols.includes(c)) {
        if (next[r][c] !== EMPTY) clearCells.push({ row: r, col: c });
        next[r][c] = EMPTY;
      }
    }
  }
  return {
    board: next,
    placedCells: shape.cells.length,
    clearedRows: result.clearedRows,
    clearedCols: result.clearedCols,
    clearCells,
    lineCount: result.lineCount,
    perfectClear: result.perfectClear
  };
}

export function boardSignature(board) {
  if (!validateBoard(board)) return 'invalid';
  return maskSignature(board);
}

export function boardToBitMask(board) {
  return boardToMask(board);
}

export function bitMaskToBoard(maskRows, fillValue = 1) {
  return maskToBoard(maskRows, fillValue);
}

export function cloneBitMask(maskRows) {
  return cloneMask(maskRows);
}
