export class AudioService {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
  }

  updateSettings(settings) {
    this.settings = settings;
  }

  ensure() {
    if (!this.ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (Context) this.ctx = new Context();
    }
    if (this.ctx?.state === 'suspended') this.ctx.resume();
  }

  play(name) {
    this.haptic(name);
    if (!this.settings.sound) return;
    this.ensure();
    if (!this.ctx) return;
    const table = {
      place: [320, 0.045, 'triangle', 0.030],
      clear: [560, 0.080, 'sine', 0.045],
      combo: [620, 0.060, 'sine', 0.038, 820, 0.070, 'triangle', 0.034],
      bigClear: [260, 0.060, 'square', 0.040, 760],
      rainbow: [420, 0.055, 'sine', 0.035, 680, 0.060, 'triangle', 0.035, 940, 0.090, 'sine', 0.030],
      boost: [720, 0.070, 'sine', 0.040, 930],
      bad: [110, 0.085, 'sawtooth', 0.035],
      win: [520, 0.110, 'sine', 0.055, 780, 1040],
      gameOver: [180, 0.160, 'triangle', 0.045, 125]
    };
    const seq = table[name] || table.place;
    for (let i = 0; i < seq.length; i += 4) {
      const frequency = seq[i];
      if (typeof frequency !== 'number') continue;
      this.tone(frequency, seq[i + 1] ?? 0.06, seq[i + 2] ?? 'sine', seq[i + 3] ?? 0.03, i * 0.018);
    }
  }

  haptic(name) {
    if (!this.settings.haptics || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    const pattern = { place: 8, clear: 14, combo: [10, 18, 10], bigClear: [12, 24, 12], rainbow: [10, 20, 10, 30, 14], bad: 18, win: [16, 35, 18], gameOver: [35, 30, 25], boost: 12 }[name];
    if (pattern) navigator.vibrate(pattern);
  }

  tone(frequency, duration, type, gainValue, delay = 0) {
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }
}
