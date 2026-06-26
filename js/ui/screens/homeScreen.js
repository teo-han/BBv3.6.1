import { bestScoreFor } from '../components.js';
import { ListenerBag } from '../listenerBag.js';

export class HomeScreen {
  constructor({ i18n, onPlay, onOpenScreen }) {
    this.i18n = i18n;
    this.onPlay = onPlay;
    this.onOpenScreen = onOpenScreen;
    this.listeners = new ListenerBag();
    this.el = {
      play: document.getElementById('homePlayButton'),
      best: document.getElementById('homeBestScore'),
      daily: document.getElementById('homeDailyButton'),
      modes: document.getElementById('homeModesButton'),
      themes: document.getElementById('homeThemesButton'),
      settings: document.getElementById('homeSettingsButton')
    };
    this.listeners.listen(this.el.play, 'click', () => this.onPlay('continue'));
    this.listeners.listen(this.el.daily, 'click', () => this.onOpenScreen('daily'));
    this.listeners.listen(this.el.modes, 'click', () => this.onOpenScreen('modes'));
    this.listeners.listen(this.el.themes, 'click', () => this.onOpenScreen('themes'));
    this.listeners.listen(this.el.settings, 'click', () => this.onOpenScreen('settings'));
  }

  render({ state, saveData }) {
    const returning = Boolean(saveData?.hasPlayed);
    if (this.el.play) this.el.play.textContent = this.i18n.t(returning ? 'continueRun' : 'play');
    if (this.el.best) this.el.best.textContent = `${this.i18n.t('best')}: ${bestScoreFor(saveData, state)}`;
  }

  destroy() {
    this.listeners.destroy();
  }
}
