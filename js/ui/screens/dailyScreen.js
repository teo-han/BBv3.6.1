import { formatToday } from '../components.js';
import { ListenerBag } from '../listenerBag.js';
import { buildDailyChallenge, dailyProgress, formatDailyTarget } from '../../services/dailyService.js';

export class DailyScreen {
  constructor({ i18n, onStart, getChallenge = () => buildDailyChallenge() }) {
    this.i18n = i18n;
    this.onStart = onStart;
    this.getChallenge = getChallenge;
    this.listeners = new ListenerBag();
    this.el = {
      date: document.getElementById('dailyDate'),
      target: document.getElementById('dailyTargetValue'),
      best: document.getElementById('dailyBestValue'),
      streak: document.getElementById('dailyStreakValue'),
      reward: document.getElementById('dailyRewardValue'),
      play: document.getElementById('dailyPlayButton')
    };
    this.listeners.listen(this.el.play, 'click', () => this.onStart(this.getChallenge()));
  }

  render({ saveData = {} }) {
    const locale = this.i18n.language === 'tr' ? 'tr-TR' : 'en-US';
    const challenge = this.getChallenge();
    const progress = dailyProgress(saveData, challenge);
    if (this.el.date) this.el.date.textContent = `${formatToday(locale)} · #${String(challenge.seed).slice(-4)}`;
    if (this.el.target) this.el.target.textContent = formatDailyTarget(challenge, this.i18n);
    if (this.el.best) this.el.best.textContent = `${progress.bestScore}`;
    if (this.el.streak) this.el.streak.textContent = `${progress.streak}`;
    if (this.el.reward) this.el.reward.textContent = `+${challenge.rewardXp} XP`;
    if (this.el.play) this.el.play.textContent = this.i18n.t(progress.completed ? 'replayDaily' : 'startDaily');
  }

  destroy() {
    this.listeners.destroy();
  }
}
