import { MAX_LEVEL, LEVELS_PER_CHAPTER } from './constants.js';

// ── Ana level profili ───────────────────────────────────────────────────────
export function levelProfile(level, mode = 'level') {
  const safeLevel = clamp(level, 1, MAX_LEVEL);
  if (mode === 'endless') return buildEndlessProfile(safeLevel);
  return buildLevelProfile(safeLevel);
}

function buildLevelProfile(level) {
  const difficulty = smoothDifficulty(level);
  const targetLines = Math.round(7 + level * 0.88 + Math.floor(level / 10) * 2.5);
  const targetCombo = level < 10 ? 1 : level < 35 ? 2 : level < 70 ? 3 : 4;
  const baseScorePerLine = 80 + level * 2.8 + Math.floor(level / 20) * 15;
  const targetScore = Math.round(targetLines * baseScorePerLine);
  const xpReward = calcXpReward(level);
  return {
    level, mode: 'level', difficulty,
    targetLines, targetScore, targetCombo,
    xpReward, difficultyBand: difficultyBandFor(level),
    chapter: Math.ceil(level / LEVELS_PER_CHAPTER),
    isChapterEnd: level % LEVELS_PER_CHAPTER === 0,
    isChapterStart: level % LEVELS_PER_CHAPTER === 1,
    softTargetLines: Math.round(targetLines * 0.5),
    softTargetScore: Math.round(targetScore * 0.4),
  };
}

function buildEndlessProfile(level) {
  return {
    level, mode: 'endless',
    targetLines: Number.POSITIVE_INFINITY, targetScore: Number.POSITIVE_INFINITY,
    targetCombo: 0,
    difficulty: Math.min(1, 0.14 + level * 0.007 + Math.floor(level / 25) * 0.04),
    xpReward: 0, difficultyBand: difficultyBandFor(level),
    chapter: Math.ceil(level / LEVELS_PER_CHAPTER),
    isChapterEnd: false, isChapterStart: false,
    softTargetLines: Infinity, softTargetScore: Infinity,
  };
}

// ── Endless scaling profile ───────────────────────────────────────────────
export function endlessScalingProfile(moves) {
  const safeMoves = Math.max(0, moves);
  const phase = safeMoves < 50 ? 'warmup' : safeMoves < 150 ? 'normal' : safeMoves < 300 ? 'intense' : 'expert';
  const scaledDifficulty = Math.min(1, 0.10 + Math.min(safeMoves, 200) / 200 * 0.45 + Math.max(0, safeMoves - 200) / 400 * 0.35);
  return { phase, difficulty: scaledDifficulty, heavyPieceAllowance: scaledDifficulty > 0.55 ? 0.35 : 0.15, comboFriendly: safeMoves < 80 || phase === 'warmup' };
}

// ── Cubic ease-in-out difficulty eğrisi ──────────────────────────────────
function smoothDifficulty(level) {
  const t = (level - 1) / (MAX_LEVEL - 1);
  const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  return Math.min(1, 0.06 + eased * 0.94);
}

function difficultyBandFor(level) {
  if (level < 20) return 'easy';
  if (level < 50) return 'normal';
  if (level < 80) return 'hard';
  return 'expert';
}

// ── XP ödülü ─────────────────────────────────────────────────────────────
function calcXpReward(level) {
  return Math.round(80 + level * 4 + (level % LEVELS_PER_CHAPTER === 0 ? 150 : 0) + (level === MAX_LEVEL ? 500 : 0));
}

// ── Yıldız hesabı ────────────────────────────────────────────────────────
export function starsForCompletion({ score, bestCombo, lines, profile }) {
  if (!profile) return 1;
  let stars = 1;
  if ((score ?? 0) >= (profile.targetScore ?? Infinity)) stars += 1;
  if ((bestCombo ?? 0) >= (profile.targetCombo ?? Infinity)) stars += 1;
  return Math.min(3, stars);
}

// ── Level XP ──────────────────────────────────────────────────────────────
export function computeLevelXp(state) {
  const profile = state.profile;
  const base = profile?.xpReward ?? 80;
  const stars = starsForCompletion(state);
  const starBonus = (stars - 1) * 40;
  const comboBonus = Math.min(100, (state.bestCombo ?? 0) * 8);
  return base + starBonus + comboBonus;
}

// ── Yeni şekil unlock mesajları ──────────────────────────────────────────
export function newShapesUnlockedAt(level) {
  const unlocks = [];
  if (level === 3)  unlocks.push('Diagonal parçalar (diag2a, diag2b)');
  if (level === 5)  unlocks.push('3-diagonal parçalar (diag3a, diag3b)');
  if (level === 7)  unlocks.push('6-cell parçalar (wide6, tall6)');
  if (level === 11) unlocks.push('Corner pentomino parçalar');
  if (level === 15) unlocks.push('3x3 kare (square3)');
  return unlocks;
}

// ── Yardımcılar ──────────────────────────────────────────────────────────
export function isChapterEnd(level) { return level % LEVELS_PER_CHAPTER === 0; }
export function isChapterStart(level) { return level % LEVELS_PER_CHAPTER === 1; }
export function chapterOf(level) { return Math.ceil(level / LEVELS_PER_CHAPTER); }
export function nextChapterStart(level) { return chapterOf(level) * LEVELS_PER_CHAPTER + 1; }

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, Number.isFinite(v) ? v : min));
}
