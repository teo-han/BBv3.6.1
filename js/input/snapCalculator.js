import { GRID_SIZE } from '../core/constants.js';

export class SnapCalculator {
  constructor(renderer, { hysteresisPx = 9 } = {}) {
    this.renderer = renderer;
    this.metrics = null;
    this.lastSnap = null;
    this.hysteresisPx = hysteresisPx;
  }

  refresh() {
    this.metrics = this.renderer.getBoardMetrics();
    return this.metrics;
  }

  reset() {
    this.lastSnap = null;
  }

  snap(originX, originY, cellSize, shape = null) {
    const metrics = this.metrics ?? this.refresh();
    const rawRow = (originY - metrics.innerTop) / (cellSize + metrics.gap);
    const rawCol = (originX - metrics.innerLeft) / (cellSize + metrics.gap);
    let row = Math.round(rawRow);
    let col = Math.round(rawCol);

    if (shape) {
      row = clamp(row, -shape.height + 1, GRID_SIZE - 1);
      col = clamp(col, -shape.width + 1, GRID_SIZE - 1);
    }

    const snapPx = {
      x: metrics.innerLeft + col * (cellSize + metrics.gap),
      y: metrics.innerTop + row * (cellSize + metrics.gap)
    };
    const distance = Math.hypot(originX - snapPx.x, originY - snapPx.y);
    const confidence = clamp01(1 - distance / Math.max(cellSize * 0.85, 1));
    const candidate = { row, col, rawRow, rawCol, confidence, distance, key: `${row}:${col}` };

    if (this.lastSnap && this.lastSnap.key !== candidate.key && distance < this.hysteresisPx && this.lastSnap.confidence > 0.45) {
      return { ...this.lastSnap, confidence: Math.max(this.lastSnap.confidence * 0.92, confidence * 0.78), hysteresis: true };
    }

    this.lastSnap = candidate;
    return candidate;
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function clamp01(value) {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}
