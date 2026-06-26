import { VisualRng } from './visualRng.js';

export class ParticlePool {
  constructor(layer, { max = 96, rng = new VisualRng(0xB10CBA57) } = {}) {
    this.layer = layer;
    this.max = max;
    this.rng = rng;
    this.pool = [];
  }

  spawn({ x, y, count = 10, rainbow = false, reduced = false, intensity = 1 }) {
    if (reduced || !this.layer || intensity <= 0) return;
    const safeCount = Math.min(Math.max(0, Math.round(count)), this.max);
    const distanceScale = Math.max(0.35, Math.min(1, intensity));
    for (let i = 0; i < safeCount; i++) {
      const particle = this.take();
      const angle = (Math.PI * 2 * i) / safeCount + this.rng.range(0, 0.42);
      const distance = (18 + this.rng.range(0, 58)) * distanceScale;
      particle.className = rainbow ? 'spark-particle rainbow' : 'spark-particle';
      particle.style.left = `${x}px`;
      particle.style.top = `${y}px`;
      particle.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
      particle.style.setProperty('--dy', `${Math.sin(angle) * distance}px`);
      particle.style.setProperty('--delay', `${this.rng.range(0, 40)}ms`);
      this.layer.appendChild(particle);
      particle.addEventListener('animationend', () => this.release(particle), { once: true });
    }
  }

  take() {
    return this.pool.pop() ?? document.createElement('span');
  }

  release(particle) {
    particle.remove();
    particle.removeAttribute('style');
    if (this.pool.length < this.max) this.pool.push(particle);
  }
}
