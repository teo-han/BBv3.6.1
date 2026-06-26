export class Hud {
  constructor({ engine, i18n }) {
    this.engine = engine;
    this.i18n = i18n;
    this.el = {
      score: document.getElementById('scoreValue'),
      level: document.getElementById('levelValue'),
      best: document.getElementById('bestValue'),
      targetLabel: document.getElementById('targetLabel'),
      targetValue: document.getElementById('targetValue'),
      progress: document.getElementById('levelProgress'),
      boosterBar: document.getElementById('boosterBar'),
      hintCount: document.getElementById('hintCount'),
      shuffleCount: document.getElementById('shuffleCount'),
      laserCount: document.getElementById('laserCount'),
      bombCount: document.getElementById('bombCount'),
      hintButton: document.getElementById('hintButton'),
      shuffleButton: document.getElementById('shuffleButton'),
      laserButton: document.getElementById('laserButton'),
      bombButton: document.getElementById('bombButton'),
      nextLevel: document.getElementById('nextLevelButton'),
      // YENİ
      streakDisplay: document.getElementById('streakDisplay'),
      xpDisplay: document.getElementById('xpDisplay'),
      multiplierDisplay: document.getElementById('multiplierDisplay'),
    };
  }

  render(state, saveData, settings) {
    const bestKey = state.mode === 'endless' ? 'bestEndless' : `bestLevelScore_${state.level}`;
    setText(this.el.score, state.score);
    setText(this.el.level, state.level);
    setText(this.el.best, saveData[bestKey] ?? 0);
    setText(this.el.targetLabel, this.i18n.t('target'));

    const lineText = `${this.i18n.t('lines')} ${Math.min(state.lines, state.profile.targetLines)} / ${state.profile.targetLines}`;
    setText(this.el.targetValue, `${lineText} • ${state.score} / ${state.profile.targetScore}`);
    const progress = state.mode === 'level'
      ? Math.min(100, Math.min(state.lines / state.profile.targetLines, state.score / state.profile.targetScore) * 100)
      : 0;
    if (this.el.progress) this.el.progress.style.width = `${progress}%`;

    document.querySelectorAll('.level-only').forEach((el) => el.classList.toggle('hidden', state.mode !== 'level'));
    this.el.nextLevel?.classList.toggle('hidden', state.status !== 'complete' || state.mode !== 'level');

    // Booster bar
    this.el.boosterBar?.classList.toggle('hidden', !settings.boosters);
    if (state.boosters) {
      setText(this.el.hintCount, state.boosters.hint);
      setText(this.el.shuffleCount, state.boosters.shuffle);
      setText(this.el.laserCount, state.boosters.laser);
      setText(this.el.bombCount, state.boosters.bomb);
      setDisabled(this.el.hintButton, state.boosters.hint <= 0 || state.status !== 'playing');
      setDisabled(this.el.shuffleButton, state.boosters.shuffle <= 0 || state.status !== 'playing');
      setDisabled(this.el.laserButton, state.boosters.laser <= 0 || state.status !== 'playing');
      setDisabled(this.el.bombButton, state.boosters.bomb <= 0 || state.status !== 'playing');
    }

    // YENİ: Streak göstergesi
    const streak = state.streak;
    if (this.el.streakDisplay && streak) {
      const clearStr = streak.currentClearStreak ?? 0;
      const mult = streak.activeMultiplier ?? 1.0;
      this.el.streakDisplay.classList.toggle('hidden', clearStr === 0 && mult <= 1.0);
      if (clearStr > 0 || mult > 1.0) {
        this.el.streakDisplay.textContent = mult > 1.0
          ? `🔥 ${clearStr}x${mult.toFixed(1)}`
          : `🔥 ${clearStr}`;
      }
    }

    // YENİ: XP göstergesi
    if (this.el.xpDisplay) {
      const xp = state.xp ?? 0;
      this.el.xpDisplay.textContent = `⭐ ${xp}`;
    }

    // YENİ: Multiplier (ayrı gösterge)
    if (this.el.multiplierDisplay && streak) {
      const mult = streak.activeMultiplier ?? 1.0;
      this.el.multiplierDisplay.classList.toggle('hidden', mult <= 1.0);
      if (mult > 1.0) {
        this.el.multiplierDisplay.textContent = `×${mult.toFixed(1)}`;
      }
    }

    // YENİ: Flow state efekti (board container class)
    const gameCard = document.getElementById('gameCard');
    if (gameCard) {
      gameCard.classList.toggle('flow-state', state.isFlowState === true);
      gameCard.classList.toggle('frustrated-state', state.isFrustrated === true);
    }
  }
}

function setText(element, value) {
  if (element) element.textContent = String(value);
}

function setDisabled(element, disabled) {
  if (element) element.disabled = disabled;
}
