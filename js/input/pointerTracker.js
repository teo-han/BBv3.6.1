export class PointerTracker {
  constructor() {
    this.activePointerId = null;
    this.last = null;
  }

  capture(id, point = null) {
    if (this.activePointerId !== null && this.activePointerId !== id) return false;
    this.activePointerId = id;
    this.last = point;
    return true;
  }

  matches(id) {
    return this.activePointerId === id;
  }

  update(point) {
    this.last = point;
  }

  release() {
    this.activePointerId = null;
    this.last = null;
  }

  get active() {
    return this.activePointerId !== null;
  }
}
