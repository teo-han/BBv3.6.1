import { ListenerBag } from '../listenerBag.js';
import { buildLevelDetail } from '../../core/adventureProgress.js';

export class LevelDetailScreen {
  constructor({ dialog, i18n, getSaveData, onStart }) {
    this.dialog = dialog;
    this.i18n = i18n;
    this.getSaveData = getSaveData;
    this.onStart = onStart;
    this.listeners = new ListenerBag();
    this.level = 1;
    this.el = {
      title: document.getElementById('levelDetailTitle'),
      objective: document.getElementById('levelDetailObjective'),
      difficulty: document.getElementById('levelDetailDifficulty'),
      reward: document.getElementById('levelDetailReward'),
      start: document.getElementById('levelDetailStart')
    };
    this.listeners.listen(this.el.start, 'click', () => {
      this.dialog?.close();
      this.onStart(this.level);
    });
  }

  open(level) {
    this.level = level;
    this.render();
    if (this.dialog && !this.dialog.open) this.dialog.showModal();
  }

  render() {
    const detail = buildLevelDetail(this.level, this.getSaveData());
    if (this.el.title) this.el.title.textContent = `${this.i18n.t('level')} ${detail.level}`;
    if (this.el.objective) this.el.objective.textContent = `${detail.profile.targetLines} ${this.i18n.t('lines')} · ${detail.profile.targetScore} ${this.i18n.t('score')}`;
    if (this.el.difficulty) this.el.difficulty.textContent = this.i18n.t(detail.difficultyKey);
    if (this.el.reward) this.el.reward.textContent = this.i18n.t(detail.reward);
    if (this.el.start) this.el.start.disabled = detail.locked;
  }

  destroy() {
    this.listeners.destroy();
  }
}
