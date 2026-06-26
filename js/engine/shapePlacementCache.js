import { GRID_SIZE } from '../core/constants.js';

const CACHE = new Map();
const BIT_COUNT_8 = new Uint8Array(256);
for (let i = 0; i < BIT_COUNT_8.length; i++) BIT_COUNT_8[i] = BIT_COUNT_8[i >> 1] + (i & 1);

export function countBits8(value) {
  return BIT_COUNT_8[value & 0xff];
}

export function validateShapeCells(shape) {
  if (!shape || !Array.isArray(shape.cells) || shape.cells.length === 0) return false;
  const seen = new Set();
  for (const cell of shape.cells) {
    if (!Number.isInteger(cell.row) || !Number.isInteger(cell.col) || cell.row < 0 || cell.col < 0) return false;
    const key = `${cell.row},${cell.col}`;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

export function getShapePlacementData(shape) {
  if (!validateShapeCells(shape)) return emptyPlacementData(shape);
  const cacheKey = shape.name ?? JSON.stringify(shape.cells);
  if (CACHE.has(cacheKey)) return CACHE.get(cacheKey);

  const rowsByOffset = new Map();
  for (const cell of shape.cells) rowsByOffset.set(cell.row, (rowsByOffset.get(cell.row) ?? 0) | (1 << cell.col));
  const baseRows = [...rowsByOffset.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([rowOffset, mask]) => ({ rowOffset, mask }));

  const placements = [];
  const byAnchor = new Array(GRID_SIZE * GRID_SIZE).fill(null);
  for (let row = 0; row <= GRID_SIZE - shape.height; row++) {
    for (let col = 0; col <= GRID_SIZE - shape.width; col++) {
      const placement = {
        row,
        col,
        shape,
        index: placements.length,
        rowMasks: baseRows.map((item) => ({ row: row + item.rowOffset, mask: item.mask << col }))
      };
      placements.push(placement);
      byAnchor[row * GRID_SIZE + col] = placement;
    }
  }

  const data = Object.freeze({ shape, placements: Object.freeze(placements), byAnchor });
  CACHE.set(cacheKey, data);
  return data;
}

export function shapePlacementsCached(shape) {
  return getShapePlacementData(shape).placements;
}

export function placementAt(shape, row, col) {
  if (!shape || row < 0 || col < 0 || row > GRID_SIZE - shape.height || col > GRID_SIZE - shape.width) return null;
  return getShapePlacementData(shape).byAnchor[row * GRID_SIZE + col] ?? null;
}

export function clearShapePlacementCache() {
  CACHE.clear();
}

function emptyPlacementData(shape) {
  return Object.freeze({ shape, placements: Object.freeze([]), byAnchor: new Array(GRID_SIZE * GRID_SIZE).fill(null) });
}
