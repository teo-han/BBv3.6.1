import { hashSeed, RNG } from '../core/rng.js';

export const DAILY_OBJECTIVES = Object.freeze(['lines', 'score']);

export function dailyKey(date = new Date()) {
  const safeDate = date instanceof Date ? date : new Date(date);
  return safeDate.toISOString().slice(0, 10);
}

export function buildDailyChallenge(date = new Date()) {
  const key = dailyKey(date);
  const seed = hashSeed('daily-v35', key);
  const rng = new RNG(seed);
  const objectiveType = DAILY_OBJECTIVES[rng.int(DAILY_OBJECTIVES.length)];
  const level = 1 + (seed % 60);
  const targetLines = objectiveType === 'lines' ? 18 + rng.int(11) : 0;
  const targetScore = objectiveType === 'score' ? 1600 + rng.int(1400) : 0;
  const rewardXp = 30 + rng.int(21);
  return Object.freeze({
    key,
    seed,
    level,
    objectiveType,
    targetLines,
    targetScore,
    rewardXp,
    rewardKey: 'dailyReward',
    labelKey: objectiveType === 'lines' ? 'dailyObjectiveLines' : 'dailyObjectiveScore'
  });
}

export function dailyProgress(saveData = {}, challenge = buildDailyChallenge()) {
  const entry = saveData.daily?.[challenge.key] ?? {};
  return {
    key: challenge.key,
    bestScore: entry.bestScore ?? 0,
    bestLines: entry.bestLines ?? 0,
    bestCombo: entry.bestCombo ?? 0,
    attempts: entry.attempts ?? 0,
    completed: Boolean(entry.completed),
    rewardClaimed: Boolean(entry.rewardClaimed),
    streak: currentDailyStreak(saveData, challenge.key)
  };
}

export function startDailyRun(saveData = {}, challenge = buildDailyChallenge()) {
  const next = cloneSaveData(saveData);
  next.daily = next.daily ?? {};
  const existing = next.daily[challenge.key] ?? {};
  next.daily[challenge.key] = {
    ...existing,
    attempts: (existing.attempts ?? 0) + 1,
    lastStartedAt: new Date().toISOString()
  };
  next.lastDaily = challenge.key;
  return next;
}

export function recordDailyResult(saveData = {}, state = {}) {
  if (state.runKind !== 'daily' || !state.dailyDate) return cloneSaveData(saveData);
  const next = cloneSaveData(saveData);
  next.daily = next.daily ?? {};
  const previous = next.daily[state.dailyDate] ?? {};
  const completed = state.status === 'complete' || Boolean(previous.completed);
  next.daily[state.dailyDate] = {
    ...previous,
    bestScore: Math.max(previous.bestScore ?? 0, state.score ?? 0),
    bestLines: Math.max(previous.bestLines ?? 0, state.lines ?? 0),
    bestCombo: Math.max(previous.bestCombo ?? 0, state.bestCombo ?? 0),
    completed,
    rewardClaimed: previous.rewardClaimed || completed,
    completedAt: completed ? (previous.completedAt ?? new Date().toISOString()) : previous.completedAt
  };
  next.dailyStreak = computeDailyStreak(next.daily);
  next.lastDaily = state.dailyDate;
  return next;
}

export function formatDailyTarget(challenge, i18n) {
  if (challenge.objectiveType === 'score') return `${challenge.targetScore} ${i18n.t('score')}`;
  return `${challenge.targetLines} ${i18n.t('lines')}`;
}

export function dailyCompletionGoal(challenge) {
  return {
    targetLines: challenge.targetLines,
    targetScore: challenge.targetScore
  };
}

function currentDailyStreak(saveData, key) {
  if (!saveData.daily) return saveData.dailyStreak ?? 0;
  const streak = computeDailyStreak(saveData.daily);
  if (saveData.daily[key]?.completed) return streak;
  return Math.max(0, streak);
}

function computeDailyStreak(daily = {}) {
  const completedKeys = Object.entries(daily)
    .filter(([, value]) => value.completed)
    .map(([key]) => key)
    .sort();
  if (!completedKeys.length) return 0;
  let streak = 1;
  for (let i = completedKeys.length - 1; i > 0; i -= 1) {
    if (daysBetween(completedKeys[i - 1], completedKeys[i]) === 1) streak += 1;
    else break;
  }
  return streak;
}

function daysBetween(a, b) {
  const parseUTC = (dateStr) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((parseUTC(b) - parseUTC(a)) / 86400000);
}

function cloneSaveData(saveData) {
  return JSON.parse(JSON.stringify(saveData ?? {}));
}
