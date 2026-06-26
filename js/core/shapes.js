import { GRID_SIZE } from './constants.js';

export const TAG = Object.freeze({
  RESCUE: 'rescue', GAP: 'gap', COMBO: 'combo',
  PRECISION: 'precision', HEAVY: 'heavy', NORMAL: 'normal',
});

function cells(list) { return list.map(([r, c]) => ({ row: r, col: c })); }

function shape(name, matrix, tag, difficulty = 1, meta = {}) {
  const cs = cells(matrix);
  const height = Math.max(...cs.map(c => c.row)) + 1;
  const width  = Math.max(...cs.map(c => c.col)) + 1;
  const size   = cs.length;
  const flexibility = meta.flexibility ?? Number((1 / Math.max(1, width * height - size + 1)).toFixed(3));
  const risk = meta.risk ?? Number(Math.min(1, Math.max(0, (difficulty - 1.2) / 4.6 + (size >= 6 ? 0.12 : 0))).toFixed(3));
  const comboAffinity = meta.comboAffinity ?? (tag === TAG.COMBO ? 0.72 : tag === TAG.PRECISION ? 0.50 : tag === TAG.GAP ? 0.38 : tag === TAG.HEAVY ? 0.42 : 0.30);
  const reserveCost = meta.reserveCost ?? Number(Math.min(1, Math.max(width, height, size / 3) / 4.8).toFixed(3));
  const clearPotential = meta.clearPotential ?? ((height === 1 && width >= 4) || (width === 1 && height >= 4) ? 0.8 : (height <= 2 && width <= 2) ? 0.2 : 0.4);
  const symmetry = meta.symmetry ?? computeSymmetry(cs, width, height);
  const placementDensity = meta.placementDensity ?? Number(Math.min(1, ((GRID_SIZE - width + 1) * (GRID_SIZE - height + 1)) / (GRID_SIZE * GRID_SIZE)).toFixed(3));
  return Object.freeze({ name, cells: Object.freeze(cs), width, height, size, tag, difficulty, flexibility, risk, comboAffinity, reserveCost, clearPotential, symmetry, placementDensity, family: meta.family ?? tag, official: false });
}

function computeSymmetry(cs, width, height) {
  const cellSet = new Set(cs.map(c => `${c.row},${c.col}`));
  const hSym = cs.every(c => cellSet.has(`${c.row},${width - 1 - c.col}`));
  const vSym = cs.every(c => cellSet.has(`${height - 1 - c.row},${c.col}`));
  if (hSym && vSym) return 'both';
  if (hSym) return 'h';
  if (vSym) return 'v';
  return 'none';
}

export const SHAPES = Object.freeze([
  // ── 1-2 hücre: RESCUE ──────────────────────────────────────────────────
  shape('dot',   [[0,0]], TAG.RESCUE, 0.6,   { family: 'single', flexibility: 1, comboAffinity: 0.20, reserveCost: 0.10, clearPotential: 0.05, symmetry: 'both', placementDensity: 1.0 }),
  shape('h2',    [[0,0],[0,1]], TAG.RESCUE, 0.9,  { family: 'domino', flexibility: 0.92, comboAffinity: 0.28, symmetry: 'both' }),
  shape('v2',    [[0,0],[1,0]], TAG.RESCUE, 0.9,  { family: 'domino', flexibility: 0.92, comboAffinity: 0.28, symmetry: 'both' }),

  // ── 2-hücre diyagonal: GAP ────────────────────────────────────────────
  shape('diag2a', [[0,0],[1,1]], TAG.GAP, 1.15, { family: 'diagonal', flexibility: 0.70, comboAffinity: 0.25, risk: 0.18 }),
  shape('diag2b', [[0,1],[1,0]], TAG.GAP, 1.15, { family: 'diagonal', flexibility: 0.70, comboAffinity: 0.25, risk: 0.18 }),

  // ── 3-hücre çizgi: COMBO ──────────────────────────────────────────────
  shape('h3', [[0,0],[0,1],[0,2]], TAG.COMBO, 1.35, { family: 'line3', flexibility: 0.76, comboAffinity: 0.62, symmetry: 'both', clearPotential: 0.55 }),
  shape('v3', [[0,0],[1,0],[2,0]], TAG.COMBO, 1.35, { family: 'line3', flexibility: 0.76, comboAffinity: 0.62, symmetry: 'both', clearPotential: 0.55 }),

  // ── 3-hücre diyagonal: PRECISION ─────────────────────────────────────
  shape('diag3a', [[0,0],[1,1],[2,2]], TAG.PRECISION, 1.85, { family: 'diagonal', flexibility: 0.48, comboAffinity: 0.30, risk: 0.32 }),
  shape('diag3b', [[0,2],[1,1],[2,0]], TAG.PRECISION, 1.85, { family: 'diagonal', flexibility: 0.48, comboAffinity: 0.30, risk: 0.32 }),

  // ── 4-hücre çizgi: COMBO ──────────────────────────────────────────────
  shape('h4', [[0,0],[0,1],[0,2],[0,3]], TAG.COMBO, 2.05, { family: 'line4', comboAffinity: 0.70, clearPotential: 0.75, symmetry: 'both' }),
  shape('v4', [[0,0],[1,0],[2,0],[3,0]], TAG.COMBO, 2.05, { family: 'line4', comboAffinity: 0.70, clearPotential: 0.75, symmetry: 'both' }),

  // ── 5-hücre çizgi: COMBO ──────────────────────────────────────────────
  shape('h5', [[0,0],[0,1],[0,2],[0,3],[0,4]], TAG.COMBO, 2.85, { family: 'line5', comboAffinity: 0.80, risk: 0.52, clearPotential: 0.85, symmetry: 'both' }),
  shape('v5', [[0,0],[1,0],[2,0],[3,0],[4,0]], TAG.COMBO, 2.85, { family: 'line5', comboAffinity: 0.80, risk: 0.52, clearPotential: 0.85, symmetry: 'both' }),

  // ── 2x2 kare: NORMAL ────────────────────────────────────────────────────
  shape('square2', [[0,0],[0,1],[1,0],[1,1]], TAG.NORMAL, 1.9, { family: 'square', flexibility: 0.62, reserveCost: 0.42, symmetry: 'both' }),

  // ── L-triomino: GAP ─────────────────────────────────────────────────────
  shape('l3a', [[0,0],[1,0],[1,1]], TAG.GAP, 1.45, { family: 'triomino-l' }),
  shape('l3b', [[0,1],[1,0],[1,1]], TAG.GAP, 1.45, { family: 'triomino-l' }),
  shape('l3c', [[0,0],[0,1],[1,0]], TAG.GAP, 1.45, { family: 'triomino-l' }),
  shape('l3d', [[0,0],[0,1],[1,1]], TAG.GAP, 1.45, { family: 'triomino-l' }),

  // ── L-tetromino: PRECISION ──────────────────────────────────────────────
  shape('l4a', [[0,0],[1,0],[2,0],[2,1]], TAG.PRECISION, 2.15, { family: 'tetromino-l', comboAffinity: 0.44 }),
  shape('l4b', [[0,1],[1,1],[2,1],[2,0]], TAG.PRECISION, 2.15, { family: 'tetromino-l', comboAffinity: 0.44 }),
  shape('l4c', [[0,0],[0,1],[1,0],[2,0]], TAG.PRECISION, 2.15, { family: 'tetromino-l', comboAffinity: 0.44 }),
  shape('l4d', [[0,0],[0,1],[1,1],[2,1]], TAG.PRECISION, 2.15, { family: 'tetromino-l', comboAffinity: 0.44 }),

  // ── T-tetromino: COMBO ──────────────────────────────────────────────────
  shape('t4u', [[0,0],[0,1],[0,2],[1,1]], TAG.COMBO, 2.25, { family: 'tetromino-t', comboAffinity: 0.62, symmetry: 'h' }),
  shape('t4d', [[0,1],[1,0],[1,1],[1,2]], TAG.COMBO, 2.25, { family: 'tetromino-t', comboAffinity: 0.62, symmetry: 'h' }),
  shape('t4l', [[0,0],[1,0],[2,0],[1,1]], TAG.COMBO, 2.25, { family: 'tetromino-t', comboAffinity: 0.62, symmetry: 'v' }),
  shape('t4r', [[0,1],[1,1],[2,1],[1,0]], TAG.COMBO, 2.25, { family: 'tetromino-t', comboAffinity: 0.62, symmetry: 'v' }),

  // ── S/Z-tetromino: PRECISION ─────────────────────────────────────────────
  shape('s4a', [[0,1],[0,2],[1,0],[1,1]], TAG.PRECISION, 2.35, { family: 'tetromino-sz', risk: 0.44 }),
  shape('s4b', [[0,0],[0,1],[1,1],[1,2]], TAG.PRECISION, 2.35, { family: 'tetromino-sz', risk: 0.44 }),
  shape('s4c', [[0,0],[1,0],[1,1],[2,1]], TAG.PRECISION, 2.35, { family: 'tetromino-sz', risk: 0.44 }),
  shape('s4d', [[0,1],[1,0],[1,1],[2,0]], TAG.PRECISION, 2.35, { family: 'tetromino-sz', risk: 0.44 }),

  // ── Pentomino P: HEAVY ───────────────────────────────────────────────────
  shape('p5', [[0,0],[0,1],[1,0],[1,1],[2,0]], TAG.HEAVY, 3.2, { family: 'pentomino-p', reserveCost: 0.68 }),

  // ── Corner pentomino: HEAVY ──────────────────────────────────────────────
  shape('corner5a', [[0,0],[1,0],[2,0],[2,1],[2,2]], TAG.HEAVY, 3.35, { family: 'pentomino-corner', comboAffinity: 0.58, reserveCost: 0.70 }),
  shape('corner5b', [[0,2],[1,2],[2,0],[2,1],[2,2]], TAG.HEAVY, 3.35, { family: 'pentomino-corner', comboAffinity: 0.58, reserveCost: 0.70 }),
  shape('corner5c', [[0,0],[0,1],[0,2],[1,0],[2,0]], TAG.HEAVY, 3.35, { family: 'pentomino-corner', comboAffinity: 0.58, reserveCost: 0.70 }),
  // YENİ: corner5d — dördüncü corner yönü
  shape('corner5d', [[0,0],[0,1],[0,2],[1,2],[2,2]], TAG.HEAVY, 3.35, { family: 'pentomino-corner', comboAffinity: 0.58, reserveCost: 0.70 }),

  // ── 2x3 dikdörtgen: HEAVY ────────────────────────────────────────────────
  shape('wide6', [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2]], TAG.HEAVY, 3.8, { family: 'rectangle6', reserveCost: 0.78, symmetry: 'both' }),
  shape('tall6', [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]], TAG.HEAVY, 3.8, { family: 'rectangle6', reserveCost: 0.78, symmetry: 'both' }),

  // ── 3x3 kare: HEAVY ──────────────────────────────────────────────────────
  shape('square3', [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]], TAG.HEAVY, 5.4,
    { family: 'square', reserveCost: 1.0, risk: 0.86, symmetry: 'both' }),

  // ══════════════════════════════════════════════════════════════════════════
  // YENİ PARÇALAR (8 adet) — toplam 45
  // ══════════════════════════════════════════════════════════════════════════

  // ── Hook (J) tetromino: PRECISION ─────────────────────────────────────────
  shape('hook4a', [[0,0],[0,1],[0,2],[1,2]], TAG.PRECISION, 2.20, { family: 'tetromino-j', comboAffinity: 0.46 }),
  shape('hook4b', [[0,0],[1,0],[1,1],[1,2]], TAG.PRECISION, 2.20, { family: 'tetromino-j', comboAffinity: 0.46 }),
  shape('hook4c', [[0,0],[1,0],[2,0],[0,1]], TAG.PRECISION, 2.20, { family: 'tetromino-j', comboAffinity: 0.46 }),
  shape('hook4d', [[0,1],[1,1],[2,1],[2,0]], TAG.PRECISION, 2.20, { family: 'tetromino-j', comboAffinity: 0.46 }),

  // ── Plus pentomino: COMBO ─────────────────────────────────────────────────
  shape('plus5', [[0,1],[1,0],[1,1],[1,2],[2,1]], TAG.COMBO, 2.60,
    { family: 'pentomino-plus', comboAffinity: 0.68, reserveCost: 0.60, symmetry: 'both', clearPotential: 0.65, risk: 0.38 }),

  // ── Z pentomino: PRECISION ────────────────────────────────────────────────
  shape('z5a', [[0,0],[0,1],[1,1],[1,2],[1,3]], TAG.PRECISION, 2.75, { family: 'pentomino-sz', risk: 0.55, comboAffinity: 0.38 }),
  shape('z5b', [[0,1],[0,2],[0,3],[1,0],[1,1]], TAG.PRECISION, 2.75, { family: 'pentomino-sz', risk: 0.55, comboAffinity: 0.38 }),

  // ── T-pentomino: COMBO ────────────────────────────────────────────────────
  shape('t5u', [[0,0],[0,1],[0,2],[0,3],[1,1]], TAG.COMBO, 2.90,
    { family: 'pentomino-t', comboAffinity: 0.72, reserveCost: 0.65, clearPotential: 0.80, risk: 0.44 }),
]);

// ── Level bazlı şekil filtreleme ─────────────────────────────────────────────
export function shapesForLevel(level, mode = 'level') {
  return SHAPES.filter(s => {
    if (level <= 2 && s.size > 4)                           return false;
    if (level <= 4 && s.family === 'diagonal')              return false;
    if (level <= 6 && s.size > 6)                           return false;
    if (level <= 10 && s.family === 'pentomino-corner')     return false;
    if (level <= 14 && s.name === 'square3')                return false;
    if (mode === 'endless' && level <= 18 && s.name === 'square3') return false;
    if (level <= 8 && s.family === 'tetromino-j')           return false;  // YENİ
    if (level <= 12 && s.name === 'plus5')                  return false;  // YENİ
    if (level <= 16 && s.family === 'pentomino-sz' && s.size === 5) return false; // YENİ
    if (level <= 20 && s.name === 't5u')                    return false;  // YENİ
    return true;
  });
}

// ── Yardımcı fonksiyonlar ─────────────────────────────────────────────────────
export function getShapesByTag(tag, level = MAX_LEVEL, mode = 'level') {
  return shapesForLevel(level, mode).filter(s => s.tag === tag);
}

export function getShapesByFamily(family, level = MAX_LEVEL, mode = 'level') {
  return shapesForLevel(level, mode).filter(s => s.family === family);
}

export function getShapeByName(name) {
  return SHAPES.find(s => s.name === name) ?? null;
}

export function shapeFitEstimate(shape, fillRatio) {
  const sizePenalty = Math.max(0, shape.size - 3) * fillRatio * 0.15;
  const flexBonus = shape.flexibility * 0.3;
  const riskPenalty = shape.risk * fillRatio * 0.2;
  return Math.max(0, Math.min(1, 0.5 + flexBonus - sizePenalty - riskPenalty));
}

export function trayDiversityScore(shapes) {
  if (!shapes.length) return 0;
  const tags = new Set(shapes.map(s => s.tag));
  const families = new Set(shapes.map(s => s.family));
  const sizes = shapes.map(s => s.size);
  const sizeRange = Math.max(...sizes) - Math.min(...sizes);
  const sizeScore = Math.min(1, sizeRange / 4);
  const tagScore = tags.size / Math.min(shapes.length, Object.keys(TAG).length);
  const famScore = Math.min(1, families.size / shapes.length);
  return (tagScore * 0.45 + sizeScore * 0.30 + famScore * 0.25);
}

export const SHAPE_NAMES = new Set(SHAPES.map(s => s.name));

export const TAG_DIFFICULTY_RANGE = Object.freeze({
  [TAG.RESCUE]:    { min: 0.6,  max: 1.2 },
  [TAG.GAP]:       { min: 1.1,  max: 1.9 },
  [TAG.COMBO]:     { min: 1.3,  max: 2.9 },
  [TAG.PRECISION]: { min: 1.8,  max: 2.8 },
  [TAG.NORMAL]:    { min: 1.6,  max: 2.2 },
  [TAG.HEAVY]:     { min: 3.0,  max: 5.5 },
});
