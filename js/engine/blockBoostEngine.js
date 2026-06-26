import { EMPTY, GRID_SIZE, BOOST_MAX } from '../core/constants.js';
import { cloneBoard, colCounts, rowCounts } from './blockRules.js';

export function zeroBoosts() {
  return { hint: 0, shuffle: 0, laser: 0, bomb: 0, undo: 0, rowClear: 0, colClear: 0, freeze: 0 };
}

export function initialBoosts(enabled) {
  return enabled
    ? { hint: 2, shuffle: 1, laser: 0, bomb: 0, undo: 0, rowClear: 0, colClear: 0, freeze: 0 }
    : zeroBoosts();
}

export function awardBoosts(boosts, { lines, combo, totalLines, level, mode }) {
  const next = { ...boosts };
  if (lines > 0 && totalLines % 5 === 0) next.hint = Math.min(BOOST_MAX.hint, next.hint + 1);
  if (lines >= 2 && combo >= 2) next.shuffle = Math.min(BOOST_MAX.shuffle, next.shuffle + 1);
  if (lines >= 3 || combo >= 4) next.laser = Math.min(BOOST_MAX.laser, next.laser + 1);
  if (level >= 35 && (lines >= 4 || combo >= 5)) next.bomb = Math.min(BOOST_MAX.bomb, next.bomb + 1);
  if (combo >= 6) next.undo = Math.min(BOOST_MAX.undo, (next.undo ?? 0) + 1);
  if (lines >= 2 && totalLines % 10 === 0) next.rowClear = Math.min(BOOST_MAX.rowClear, (next.rowClear ?? 0) + 1);
  if (lines >= 2 && totalLines % 10 === 5) next.colClear = Math.min(BOOST_MAX.colClear, (next.colClear ?? 0) + 1);
  return next;
}

export function applyLaser(board) {
  const rows = rowCounts(board);
  const cols = colCounts(board);
  const row = rows.indexOf(Math.max(...rows));
  const col = cols.indexOf(Math.max(...cols));
  const next = cloneBoard(board);
  let cleared = 0;
  const cells = [];
  const clearedSet = new Set();
  const addCell = (r, c) => {
    const key = r * GRID_SIZE + c;
    if (clearedSet.has(key)) return;
    clearedSet.add(key);
    if (next[r][c] !== EMPTY) { cleared++; cells.push({ row: r, col: c }); }
    next[r][c] = EMPTY;
  };
  for (let i = 0; i < GRID_SIZE; i++) {
    addCell(row, i);
    addCell(i, col);
  }
  return { board: next, cleared, cells, scoreGain: cleared > 0 ? cleared * 18 + 90 : 0 };
}

export function applyBomb(board) {
  const next = cloneBoard(board);
  let best = { row: GRID_SIZE >> 1, col: GRID_SIZE >> 1, count: -1 };
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      let count = 0;
      for (let rr = Math.max(0, r - 1); rr <= Math.min(GRID_SIZE - 1, r + 1); rr++)
        for (let cc = Math.max(0, c - 1); cc <= Math.min(GRID_SIZE - 1, c + 1); cc++)
          if (next[rr][cc] !== EMPTY) count++;
      if (count > best.count) best = { row: r, col: c, count };
    }
  }
  let cleared = 0;
  const cells = [];
  for (let rr = Math.max(0, best.row - 1); rr <= Math.min(GRID_SIZE - 1, best.row + 1); rr++) {
    for (let cc = Math.max(0, best.col - 1); cc <= Math.min(GRID_SIZE - 1, best.col + 1); cc++) {
      if (next[rr][cc] !== EMPTY) { cleared++; cells.push({ row: rr, col: cc }); }
      next[rr][cc] = EMPTY;
    }
  }
  return { board: next, cleared, cells, scoreGain: cleared > 0 ? cleared * 16 + 80 : 0 };
}

// YENİ: Row Clear boost
export function applyRowClear(board, targetRow) {
  const next = cloneBoard(board);
  let cleared = 0;
  const cells = [];
  for (let c = 0; c < GRID_SIZE; c++) {
    if (next[targetRow][c] !== EMPTY) { cleared++; cells.push({ row: targetRow, col: c }); }
    next[targetRow][c] = EMPTY;
  }
  return { board: next, cleared, cells, scoreGain: cleared > 0 ? cleared * 20 + 100 : 0 };
}

// YENİ: Col Clear boost
export function applyColClear(board, targetCol) {
  const next = cloneBoard(board);
  let cleared = 0;
  const cells = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    if (next[r][targetCol] !== EMPTY) { cleared++; cells.push({ row: r, col: targetCol }); }
    next[r][targetCol] = EMPTY;
  }
  return { board: next, cleared, cells, scoreGain: cleared > 0 ? cleared * 20 + 100 : 0 };
}
