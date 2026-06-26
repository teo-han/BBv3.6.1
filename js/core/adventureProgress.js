import { MAX_LEVEL, LEVELS_PER_CHAPTER } from './constants.js';
import { levelProfile, starsForCompletion, chapterOf, isChapterEnd } from './levels.js';

// ── Chapter listesi ────────────────────────────────────────────────────────
export function buildAdventureChapters(saveData = {}, totalLevels = MAX_LEVEL) {
  const current  = clampLevel(saveData.currentLevel ?? 1, totalLevels);
  const chapters = [];
  for (let start = 1; start <= totalLevels; start += LEVELS_PER_CHAPTER) {
    const end    = Math.min(totalLevels, start + LEVELS_PER_CHAPTER - 1);
    const levels = [];
    for (let level = start; level <= end; level++) levels.push(buildLevelNode(level, current, saveData));
    const completed = levels.every(l => l.status === 'completed');
    const progress  = levels.filter(l => l.status === 'completed').length / levels.length;
    chapters.push({
      index: chapters.length + 1, start, end, levels, completed, progress,
      totalStars: levels.reduce((sum, l) => sum + l.stars, 0),
      maxStars: levels.length * 3,
      reward: end % 10 === 0 ? 'chapterChest' : null,
    });
  }
  return chapters;
}

// ── Tek level node ─────────────────────────────────────────────────────────
export function buildLevelNode(level, currentLevel, saveData = {}) {
  const completed = level < currentLevel || Boolean(saveData.completedLevels?.[level]);
  const current   = level === currentLevel;
  const locked    = level > currentLevel;
  const status = completed ? 'completed' : current ? 'current' : locked ? 'locked' : 'open';
  const stars = completed ? Math.min(3, saveData.levelStars?.[level] ?? 1) : 0;
  const reward = level % 10 === 0 ? 'chapterChest' : level % 5 === 0 ? 'themeXp' : 'xp';
  const xpReward = saveData.levelXp?.[level] ?? xpRewardFor(level);
  return { level, status, stars, reward, xpReward, bestScore: saveData[`bestLevelScore_${level}`] ?? null };
}

// ── Level detay ────────────────────────────────────────────────────────────
export function buildLevelDetail(level, saveData = {}) {
  const safeLevel = clampLevel(level);
  const profile = levelProfile(safeLevel, 'level');
  const currentLevel = saveData.currentLevel ?? 1;
  const difficultyKey = safeLevel < 20 ? 'difficultyEasy' : safeLevel < 50 ? 'difficultyNormal' : safeLevel < 80 ? 'difficultyHard' : 'difficultyExpert';
  return {
    level: safeLevel, profile,
    locked: safeLevel > currentLevel,
    completed: safeLevel < currentLevel || Boolean(saveData.completedLevels?.[safeLevel]),
    stars: Math.min(3, saveData.levelStars?.[safeLevel] ?? 0),
    bestScore: saveData[`bestLevelScore_${safeLevel}`] ?? null,
    difficultyKey,
    reward: isChapterEnd(safeLevel) ? 'chapterChest' : safeLevel % 5 === 0 ? 'themeXp' : 'levelXp',
    xpReward: xpRewardFor(safeLevel),
    chapter: chapterOf(safeLevel),
    prevLevel: safeLevel > 1 ? safeLevel - 1 : null,
    nextLevel: safeLevel < MAX_LEVEL ? safeLevel + 1 : null,
    isChapterEnd: isChapterEnd(safeLevel),
  };
}

// ── Adventure sonucu kaydet ────────────────────────────────────────────────
export function recordAdventureResult(saveData = {}, state = {}) {
  if (state.runKind === 'daily' || state.mode !== 'level' || state.status !== 'complete') {
    return { ...saveData };
  }
  const level = clampLevel(state.level ?? 1);
  const stars  = starsForCompletion({ score: state.score, bestCombo: state.bestCombo, lines: state.lines, profile: state.profile });
  const earnedXp = computeEarnedXp(state, stars);
  const prevStars = saveData.levelStars?.[level] ?? 0;
  return {
    ...saveData,
    currentLevel: Math.max(saveData.currentLevel ?? 1, Math.min(MAX_LEVEL, level + 1)),
    completedLevels: { ...(saveData.completedLevels ?? {}), [level]: true },
    levelStars: { ...(saveData.levelStars ?? {}), [level]: Math.max(prevStars, stars) },
    totalXp: (saveData.totalXp ?? 0) + earnedXp,
    levelXp: { ...(saveData.levelXp ?? {}), [level]: earnedXp },
    [`bestLevelScore_${level}`]: Math.max(saveData[`bestLevelScore_${level}`] ?? 0, state.score ?? 0),
  };
}

// ── Chapter tamamlanma yüzdesi ────────────────────────────────────────────
export function computeChapterProgress(chapterIndex, saveData = {}, totalLevels = MAX_LEVEL) {
  const start = (chapterIndex - 1) * LEVELS_PER_CHAPTER + 1;
  const end   = Math.min(totalLevels, start + LEVELS_PER_CHAPTER - 1);
  let completed = 0, total = 0, totalStars = 0;
  for (let level = start; level <= end; level++) {
    total++;
    if (level < (saveData.currentLevel ?? 1) || saveData.completedLevels?.[level]) {
      completed++;
      totalStars += Math.min(3, saveData.levelStars?.[level] ?? 1);
    }
  }
  return { chapter: chapterIndex, start, end, completed, total, percentage: total > 0 ? completed / total : 0,
    totalStars, maxStars: total * 3, starPercentage: total > 0 ? totalStars / (total * 3) : 0, isComplete: completed === total };
}

// ── Bir sonraki milestone ─────────────────────────────────────────────────
export function getNextMilestone(currentLevel) {
  const safe = clampLevel(currentLevel);
  const next5 = Math.ceil(safe / 5) * 5;
  const next10 = Math.ceil(safe / 10) * 10;
  const candidates = [
    { level: next5, type: 'themeXp', levelsAway: next5 - safe },
    { level: next10, type: 'chapterChest', levelsAway: next10 - safe },
    { level: MAX_LEVEL, type: 'allLevels', levelsAway: MAX_LEVEL - safe },
  ].filter(m => m.levelsAway > 0).sort((a, b) => a.levelsAway - b.levelsAway);
  return candidates[0] ?? null;
}

// ── Toplam ilerleme özeti ─────────────────────────────────────────────────
export function buildProgressSummary(saveData = {}, totalLevels = MAX_LEVEL) {
  const currentLevel = clampLevel(saveData.currentLevel ?? 1, totalLevels);
  const completedCount = Object.keys(saveData.completedLevels ?? {}).length;
  const totalStars = Object.values(saveData.levelStars ?? {}).reduce((a, b) => a + b, 0);
  const maxStars = completedCount * 3;
  const perfectLevels = Object.entries(saveData.levelStars ?? {}).filter(([, s]) => s >= 3).length;
  return {
    currentLevel, completedCount, totalLevels, completionPercentage: completedCount / totalLevels,
    totalStars, maxStars, starPercentage: maxStars > 0 ? totalStars / maxStars : 0,
    perfectLevels, totalXp: saveData.totalXp ?? 0, bestEndless: saveData.bestEndless ?? 0,
    chapterCount: Math.ceil(totalLevels / LEVELS_PER_CHAPTER),
    completedChapters: Math.floor(completedCount / LEVELS_PER_CHAPTER),
  };
}

// ── Level erişim kontrolü ─────────────────────────────────────────────────
export function canAccessLevel(level, saveData = {}) {
  const safe = clampLevel(level);
  const currentLevel = saveData.currentLevel ?? 1;
  if (safe <= currentLevel) return { canAccess: true, reason: null };
  return { canAccess: false, reason: 'locked', unlocksAt: currentLevel };
}

// ── Yardımcılar ──────────────────────────────────────────────────────────
function xpRewardFor(level) {
  return Math.round(80 + level * 4 + (isChapterEnd(level) ? 150 : 0) + (level === MAX_LEVEL ? 500 : 0));
}

function computeEarnedXp(state, stars) {
  const base = xpRewardFor(state.level ?? 1);
  const starBonus = (stars - 1) * 40;
  const comboBonus = Math.min(100, (state.bestCombo ?? 0) * 8);
  return Math.round(base + starBonus + comboBonus);
}

function clampLevel(level, max = MAX_LEVEL) {
  return Math.max(1, Math.min(max, Number.isFinite(level) ? level : 1));
}
