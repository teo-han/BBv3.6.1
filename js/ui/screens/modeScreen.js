import { buildLevelDetail } from '../../core/adventureProgress.js';
import { buildDailyChallenge, formatDailyTarget } from '../../services/dailyService.js';
import { ListenerBag } from '../listenerBag.js';

export class ModeScreen {
  constructor({ i18n, onPlayMode, getDailyChallenge = () => buildDailyChallenge() }) {
    this.i18n = i18n;
    this.onPlayMode = onPlayMode;
    this.getDailyChallenge = getDailyChallenge;
    this.listeners = new ListenerBag();
    this.buttons = Array.from(document.querySelectorAll('[data-play-mode]'));
    this.metaRows = new Map(Array.from(document.querySelectorAll('[data-mode-meta]')).map((row) => [row.dataset.modeMeta, row]));
    this.buttons.forEach((button) => {
      this.listeners.listen(button, 'click', () => this.onPlayMode(button.dataset.playMode));
    });
  }

  render({ state, saveData = {} }) {
    this.buttons.forEach((button) => {
      const mode = button.dataset.playMode === 'daily' || button.dataset.playMode === 'relax'
        ? 'level'
        : button.dataset.playMode;
      button.classList.toggle('selected', mode === state.mode);
    });
    this.renderModeMetadata(saveData);
  }

  renderModeMetadata(saveData) {
    const currentLevel = Math.max(1, saveData.currentLevel ?? 1);
    const daily = this.getDailyChallenge();
    const nextLevel = buildLevelDetail(currentLevel, saveData);
    const bestEndless = Number(saveData.bestEndless ?? 0);
    this.setChips('endless', [
      this.i18n.t('recommended'),
      this.i18n.t('endless'),
      `${this.i18n.t('best')}: ${bestEndless}`
    ]);
    this.setChips('level', [
      this.i18n.t('hundredLevels'),
      `${this.i18n.t('next')}: ${this.i18n.t('level')} ${nextLevel.level}`
    ]);
    this.setChips('daily', [
      this.i18n.t('today'),
      `${this.i18n.t('target')}: ${formatDailyTarget(daily, this.i18n)}`
    ]);
    this.setChips('relax', [
      this.i18n.t('lowTempo'),
      this.i18n.t('reducedEffectsChip')
    ]);
  }

  setChips(key, labels) {
    const row = this.metaRows.get(key);
    if (!row) return;
    row.replaceChildren(...labels.map((label) => {
      const chip = document.createElement('span');
      chip.className = 'mode-chip';
      chip.textContent = label;
      return chip;
    }));
  }

  destroy() {
    this.listeners.destroy();
  }
}
