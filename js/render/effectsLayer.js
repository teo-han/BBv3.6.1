import { AnimationScheduler } from './animationScheduler.js';
import { ParticlePool } from './particlePool.js';
import { CLEAR_TIERS, clearTier, effectBudget, particleCountForTier } from './effectTiers.js';

export class EffectsLayer {
  constructor({ boardEl, floatingLayer, settings = {} }) {
    this.boardEl = boardEl;
    this.floatingLayer = floatingLayer;
    this.settings = settings;
    this.scheduler = new AnimationScheduler({ reducedMotion: this.reducedMotion });
    this.pool = new ParticlePool(floatingLayer);
  }

  updateSettings(settings = {}) {
    this.settings = settings;
    this.scheduler.setReducedMotion(this.reducedMotion);
  }

  get reducedMotion() {
    return Boolean(this.settings.reducedMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  }

  pressure(state) {
    const pressure = Number(state?.pressure ?? state?.metrics?.danger ?? 0);
    this.boardEl?.classList.toggle('pressure-calm', pressure < 0.48);
    this.boardEl?.classList.toggle('pressure-warm', pressure >= 0.48 && pressure < 0.70);
    this.boardEl?.classList.toggle('pressure-hot', pressure >= 0.70);
  }

  placementBurst(cells = [], { lines = 0, combo = 0, perfect = false } = {}) {
    if (!cells.length || !this.boardEl || this.settings.effects === 'none') return;
    const rect = this.boardEl.getBoundingClientRect();
    const first = cells[Math.floor(cells.length / 2)];
    const cell = this.boardEl.children[first.row * 8 + first.col];
    const cellRect = cell?.getBoundingClientRect?.();
    if (!cellRect) return;
    const x = cellRect.left + cellRect.width / 2 - rect.left;
    const y = cellRect.top + cellRect.height / 2 - rect.top;
    const budget = effectBudget({ ...this.settings, reducedMotion: this.reducedMotion });
    const tier = clearTier({ lines, combo, perfect });
    const count = particleCountForTier(tier, budget);
    const rainbow = tier === CLEAR_TIERS.RAINBOW || tier === CLEAR_TIERS.PERFECT;
    this.pool.spawn({ x, y, count, rainbow, reduced: this.reducedMotion, intensity: budget.particles });
  }

  announce(text, variant = 'normal') {
    if (!text || !this.floatingLayer) return;
    const el = document.createElement('div');
    const budget = effectBudget({ ...this.settings, reducedMotion: this.reducedMotion });
    el.className = `float-text ${variant} ${this.settings.effects === 'low' ? 'low-fx' : ''} ${this.reducedMotion ? 'reduced' : ''}`;
    el.style.setProperty('--fx-duration-scale', String(budget.durationScale));
    el.textContent = text;
    this.floatingLayer.appendChild(el);
    this.scheduler.after(Math.round((this.reducedMotion ? 250 : 950) * budget.durationScale), () => el.remove());
  }
}
