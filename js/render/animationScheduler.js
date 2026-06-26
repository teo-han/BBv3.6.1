export class AnimationScheduler {
  constructor({ reducedMotion = false } = {}) {
    this.reducedMotion = reducedMotion;
    this.pending = new Set();
  }

  setReducedMotion(value) {
    this.reducedMotion = Boolean(value);
  }

  after(ms, callback) {
    if (this.reducedMotion || ms <= 0) {
      callback?.();
      return 0;
    }
    const id = window.setTimeout(() => {
      this.pending.delete(id);
      callback?.();
    }, ms);
    this.pending.add(id);
    return id;
  }

  frame(callback) {
    const id = window.requestAnimationFrame((time) => {
      this.pending.delete(id);
      callback?.(time);
    });
    this.pending.add(id);
    return id;
  }

  clear() {
    for (const id of this.pending) {
      window.clearTimeout(id);
      window.cancelAnimationFrame(id);
    }
    this.pending.clear();
  }
}
