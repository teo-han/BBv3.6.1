import { ListenerBag } from '../listenerBag.js';
import { rewardSummary } from './rewardScreen.js';

export class ResultScreen {
  constructor({ dialog, i18n, onRestart, onNext, onHome }) {
    this.dialog = dialog;
    this.i18n = i18n;
    this.onRestart = onRestart;
    this.onNext = onNext;
    this.onHome = onHome;
    this.listeners = new ListenerBag();
    this.state = null;
    this.silentClose = false;
    this.el = {
      icon: document.getElementById('resultIcon'),
      title: document.getElementById('resultTitle'),
      subtitle: document.getElementById('resultSubtitle'),
      score: document.getElementById('resultScoreValue'),
      best: document.getElementById('resultBestValue'),
      lines: document.getElementById('resultLinesValue'),
      combo: document.getElementById('resultComboValue'),
      rewardIcon: document.getElementById('resultRewardIcon'),
      rewardTitle: document.getElementById('resultRewardTitle'),
      rewardDetail: document.getElementById('resultRewardDetail'),
      restart: document.getElementById('resultRestart'),
      next: document.getElementById('resultNext'),
      home: document.getElementById('resultHome')
    };
    this.listeners.listen(this.dialog, 'close', () => this.handleClose());
    this.listeners.listen(this.el.restart, 'click', () => { this.dialog.returnValue = 'restart'; });
    this.listeners.listen(this.el.next, 'click', () => { this.dialog.returnValue = 'next'; });
    this.listeners.listen(this.el.home, 'click', () => { this.dialog.returnValue = 'home'; });
  }

  open(state, saveData = {}) {
    this.state = state;
    this.render(state, saveData);
    if (this.dialog && !this.dialog.open) this.dialog.showModal();
  }

  render(state, saveData = {}) {
    const complete = state.status === 'complete';
    const bestKey = state.mode === 'endless' ? 'bestEndless' : `bestLevelScore_${state.level}`;
    const best = Math.max(saveData[bestKey] ?? 0, state.score ?? 0);
    const reward = rewardSummary(state, saveData);
    this.dialog?.classList.toggle('result-complete', complete);
    this.dialog?.classList.toggle('result-gameover', !complete);
    if (this.el.icon) this.el.icon.textContent = complete ? '🏆' : '▦';
    if (this.el.title) this.el.title.textContent = this.i18n.t(complete ? 'completeTitle' : 'gameOverTitle');
    if (this.el.subtitle) this.el.subtitle.textContent = this.i18n.t(complete ? 'victorySubtitle' : 'noSpaceLeft');
    if (this.el.score) this.el.score.textContent = String(state.score ?? 0);
    if (this.el.best) this.el.best.textContent = String(best);
    if (this.el.lines) this.el.lines.textContent = String(state.lines ?? 0);
    if (this.el.combo) this.el.combo.textContent = String(state.bestCombo ?? 0);
    if (this.el.rewardIcon) this.el.rewardIcon.textContent = reward.icon;
    if (this.el.rewardTitle) this.el.rewardTitle.textContent = this.i18n.t(reward.titleKey);
    if (this.el.rewardDetail) this.el.rewardDetail.textContent = localizeRewardDetail(reward.detail, this.i18n);
    if (this.el.restart) this.el.restart.textContent = this.i18n.t('playAgain');
    if (this.el.home) this.el.home.textContent = this.i18n.t('homeMenuShort');
    if (this.el.next) {
      const showNext = complete && state.mode === 'level';
      this.el.next.textContent = this.i18n.t('nextLevel');
      this.el.next.classList.toggle('hidden', !showNext);
    }
    // XP gösterimi
    const xpEl = document.getElementById('resultXpValue');
    if (xpEl) xpEl.textContent = String(state.xp ?? 0);
    // Streak gösterimi
    const streakEl = document.getElementById('resultStreakValue');
    if (streakEl && state.streak) {
      streakEl.textContent = String(state.streak.currentClearStreak ?? 0);
    }
  }

  closeSilently() {
    if (!this.dialog?.open) return;
    this.silentClose = true;
    this.dialog.close();
  }

  handleClose() {
    if (this.silentClose) {
      this.silentClose = false;
      if (this.dialog) this.dialog.returnValue = '';
      return;
    }
    const value = this.dialog?.returnValue;
    const completeLevel = this.state?.status === 'complete' && this.state?.mode === 'level';
    if (value === 'home') this.onHome?.();
    else if (value === 'next' && completeLevel) this.onNext?.();
    else if (value === 'next' || value === 'restart' || this.state?.status === 'gameOver') this.onRestart?.();
    if (this.dialog) this.dialog.returnValue = '';
  }

  destroy() {
    this.listeners.destroy();
  }
}

function localizeRewardDetail(detail, i18n) {
  if (i18n.language === 'tr') return String(detail ?? '').replace(/\blines\b/g, 'çizgi').replace(/\bline\b/g, 'çizgi');
  return String(detail ?? '');
}
