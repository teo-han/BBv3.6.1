export function rewardSummary(state = {}, saveData = {}) {
  const rewards = rewardItemsFor(state, saveData);
  const primary = rewards[0] ?? { icon: '↻', titleKey: 'retryReward', detail: '' };
  return { ...primary, rewards };
}

export function rewardItemsFor(state = {}, saveData = {}) {
  if (state.runKind === 'daily') return dailyRewards(state, saveData);
  if (state.status === 'complete' && (state.mode === 'level' || state.mode === undefined)) return levelRewards(state);
  if ((state.score ?? 0) > 0) return runRewards(state);
  return [{ icon: '↻', titleKey: 'retryReward', detail: '' }];
}

export function rewardDetailText(rewards = []) {
  return rewards.map((reward) => reward.detail).filter(Boolean).join(' · ');
}

function dailyRewards(state, saveData) {
  const entry = saveData.daily?.[state.dailyDate] ?? {};
  const completed = state.status === 'complete' || entry.completed;
  return [
    { icon: completed ? '🔥' : '📅', titleKey: completed ? 'dailyCompleteReward' : 'dailyRunReward', detail: completed ? `${saveData.dailyStreak ?? 1} streak` : `${state.lines ?? 0} lines` },
    { icon: '⭐', titleKey: 'runSummary', detail: `${state.score ?? 0} score` }
  ];
}

function levelRewards(state) {
  const xp = 25 + Math.max(0, state.level ?? 1) * 5;
  const chest = (state.level ?? 0) % 10 === 0;
  return [
    { icon: chest ? '🎁' : '⭐', titleKey: chest ? 'chapterChest' : 'levelReward', detail: `+${xp} XP` },
    { icon: '🏆', titleKey: 'runSummary', detail: `${state.lines ?? 0} lines` }
  ];
}

function runRewards(state) {
  return [
    { icon: '⭐', titleKey: 'runSummary', detail: `${state.lines ?? 0} ${state.lines === 1 ? 'line' : 'lines'}` },
    { icon: '🔥', titleKey: 'bestCombo', detail: `${state.bestCombo ?? 0}` }
  ];
}
