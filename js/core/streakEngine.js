import { STREAK_BONUS_THRESHOLDS, clearStreakMultiplier, ACHIEVEMENT } from './constants.js';

export function initStreakState() {
  return {
    dailyStreak: 0, longestDailyStreak: 0, lastPlayDate: null,
    currentClearStreak: 0, bestClearStreak: 0,
    currentComboStreak: 0, bestComboStreak: 0,
    totalDaysPlayed: 0, lastStreakBreakDate: null, activeMultiplier: 1.0,
  };
}

export function updateDailyStreak(streak, today = getTodayDate()) {
  const last = streak.lastPlayDate;
  if (!last) {
    return { ...streak, dailyStreak: 1, longestDailyStreak: Math.max(streak.longestDailyStreak ?? 0, 1), lastPlayDate: today, totalDaysPlayed: (streak.totalDaysPlayed ?? 0) + 1 };
  }
  if (last === today) return streak;
  const diffDays = daysBetween(last, today);
  if (diffDays === 1) {
    const newStreak = (streak.dailyStreak ?? 0) + 1;
    return { ...streak, dailyStreak: newStreak, longestDailyStreak: Math.max(streak.longestDailyStreak ?? 0, newStreak), lastPlayDate: today, totalDaysPlayed: (streak.totalDaysPlayed ?? 0) + 1 };
  }
  if (diffDays > 1) {
    return { ...streak, dailyStreak: 1, lastPlayDate: today, lastStreakBreakDate: last, totalDaysPlayed: (streak.totalDaysPlayed ?? 0) + 1 };
  }
  return streak;
}

export function updateClearStreak(streak, lineCount) {
  if (lineCount > 0) {
    const newClear = (streak.currentClearStreak ?? 0) + 1;
    return { ...streak, currentClearStreak: newClear, bestClearStreak: Math.max(streak.bestClearStreak ?? 0, newClear), activeMultiplier: clearStreakMultiplier(newClear) };
  }
  return { ...streak, currentClearStreak: 0, activeMultiplier: 1.0 };
}

export function updateComboStreak(streak, combo) {
  if (combo >= 2) {
    const newCombo = (streak.currentComboStreak ?? 0) + 1;
    return { ...streak, currentComboStreak: newCombo, bestComboStreak: Math.max(streak.bestComboStreak ?? 0, newCombo) };
  }
  return { ...streak, currentComboStreak: 0 };
}

export function resetInGameStreaks(streak) {
  return { ...streak, currentClearStreak: 0, currentComboStreak: 0, activeMultiplier: 1.0 };
}

export function streakBoostReward(streak, totalMoves) {
  const rewards = {};
  if ((streak.dailyStreak ?? 0) === 3) rewards.shuffle = 1;
  if ((streak.dailyStreak ?? 0) === 7) rewards.undo = 1;
  if ((streak.currentClearStreak ?? 0) === 5) rewards.hint = 1;
  if ((streak.currentClearStreak ?? 0) === 10) rewards.rowClear = 1;
  return Object.keys(rewards).length > 0 ? rewards : null;
}

export function checkStreakAchievements(streak) {
  const unlocked = [];
  const daily = streak.dailyStreak ?? 0;
  const clear = streak.bestClearStreak ?? 0;
  if (daily >= 3)  unlocked.push(ACHIEVEMENT.DAILY_STREAK_3);
  if (daily >= 7)  unlocked.push(ACHIEVEMENT.DAILY_STREAK_7);
  if (daily >= 30) unlocked.push(ACHIEVEMENT.DAILY_STREAK_30);
  if (clear >= 5)  unlocked.push(ACHIEVEMENT.CLEAR_STREAK_5);
  if (clear >= 10) unlocked.push(ACHIEVEMENT.CLEAR_STREAK_10);
  return unlocked;
}

export function streakSummary(streak) {
  const daily = streak.dailyStreak ?? 0;
  const clearStreak = streak.currentClearStreak ?? 0;
  const multiplier = streak.activeMultiplier ?? 1.0;
  const nextDailyMilestone = daily < 3 ? 3 : daily < 7 ? 7 : daily < 30 ? 30 : null;
  const nextMultiplierAt = STREAK_BONUS_THRESHOLDS.find(t => t.minStreak > clearStreak)?.minStreak ?? null;
  return {
    dailyStreak: daily, longestDailyStreak: streak.longestDailyStreak ?? 0,
    currentClearStreak: clearStreak, bestClearStreak: streak.bestClearStreak ?? 0,
    activeMultiplier: multiplier, isMultiplierActive: multiplier > 1.0,
    nextDailyMilestone, nextMultiplierAt,
    daysUntilMilestone: nextDailyMilestone ? nextDailyMilestone - daily : null,
    clearsUntilMultiplier: nextMultiplierAt ? nextMultiplierAt - clearStreak : null,
  };
}

function getTodayDate() { return new Date().toISOString().split('T')[0]; }
function daysBetween(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 86400000); }
