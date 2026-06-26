import { DRAG_STATE, DragStateMachine } from './dragStateMachine.js';
import { PointerTracker } from './pointerTracker.js';
import { SnapCalculator } from './snapCalculator.js';
import { ListenerBag } from '../ui/listenerBag.js';

export class DragController {
  constructor({ board, tray, renderer, getState, onDrop, audio }) {
    this.board = board;
    this.tray = tray;
    this.renderer = renderer;
    this.getState = getState;
    this.onDrop = onDrop;
    this.audio = audio;
    this.drag = null;
    this.machine = new DragStateMachine();
    this.snapper = new SnapCalculator(renderer);
    this.pointer = new PointerTracker();
    this.listeners = new ListenerBag();
    this.listeners.listen(this.tray, 'pointerdown', (event) => this.pointerDown(event));
    this.listeners.listen(window, 'pointermove', (event) => this.pointerMove(event), { passive: false });
    this.listeners.listen(window, 'pointerup', (event) => this.pointerUp(event));
    this.listeners.listen(window, 'pointercancel', (event) => this.cancel(event));
    this.listeners.listen(window, 'blur', () => this.cancel());
  }

  pointerDown(event) {
    if (event.button !== undefined && event.button !== 0) return;
    const pieceEl = event.target.closest('.piece');
    if (!pieceEl || !this.pointer.capture(event.pointerId, pointFromEvent(event))) return;
    const state = this.getState();
    if (state.status !== 'playing') { this.pointer.release(); return; }
    const pieceIndex = Number(pieceEl.dataset.pieceIndex);
    const piece = state.tray[pieceIndex];
    if (!piece?.shape) { this.pointer.release(); return; }

    event.preventDefault();
    pieceEl.setPointerCapture?.(event.pointerId);
    this.machine.set(DRAG_STATE.PRESS_CANDIDATE);
    const rect = pieceEl.getBoundingClientRect();
    const visualCell = Math.max(18, rect.width / piece.shape.width);
    const boardMetrics = this.snapper.refresh();
    const ghostCell = boardMetrics.cell;
    const localX = event.clientX - rect.left;
    const localY = event.clientY - rect.top;
    const anchorCol = Math.max(0, Math.min(piece.shape.width - 1, Math.floor(localX / visualCell)));
    const anchorRow = Math.max(0, Math.min(piece.shape.height - 1, Math.floor(localY / visualCell)));
    const ghost = this.renderer.createPieceElement(piece, pieceIndex, ghostCell);
    ghost.classList.add('drag-ghost');
    document.body.appendChild(ghost);
    pieceEl.classList.add('drag-source-hidden');
    const lift = adaptiveLift(ghostCell, piece.shape, window.innerHeight);
    this.snapper.reset();
    this.drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      pieceIndex,
      piece,
      source: pieceEl,
      ghost,
      anchorCol,
      anchorRow,
      cell: ghostCell,
      lift,
      valid: false,
      row: -99,
      col: -99,
      lastSnapKey: '',
      thresholdPassed: false,
      preview: null,
      lastMoveTime: performance.now()
    };
    ghost.style.setProperty('--drag-scale', window.innerHeight < 700 ? '1.045' : '1.08');
    this.audio.play('place');
    this.machine.set(DRAG_STATE.GRABBED);
    this.moveGhost(event.clientX, event.clientY);
  }

  pointerMove(event) {
    if (!this.drag || !this.pointer.matches(event.pointerId)) return;
    event.preventDefault();
    this.pointer.update(pointFromEvent(event));
    const distance = Math.hypot(event.clientX - this.drag.startX, event.clientY - this.drag.startY);
    if (!this.drag.thresholdPassed && distance >= dragDistanceThreshold()) this.drag.thresholdPassed = true;
    this.machine.set(this.drag.thresholdPassed ? DRAG_STATE.DRAGGING : DRAG_STATE.GRABBED);
    this.moveGhost(event.clientX, event.clientY);
  }

  pointerUp(event) {
    if (!this.drag || !this.pointer.matches(event.pointerId)) return;
    event.preventDefault();
    this.machine.set(DRAG_STATE.RELEASE_PENDING);
    const { valid, row, col, pieceIndex } = this.drag;
    this.cleanupDrag();
    if (valid) {
      this.machine.set(DRAG_STATE.COMMITTING);
      this.onDrop(pieceIndex, row, col);
      this.machine.reset();
    } else {
      this.machine.set(DRAG_STATE.RETURNING);
      this.audio.play('bad');
      this.dragShake();
      const slot = this.tray.querySelector(`[data-slot="${pieceIndex}"]`);
      slot?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 180, easing: 'ease-out' });
      this.machine.reset();
    }
  }

  cancel(event = null) {
    if (event && !this.pointer.matches(event.pointerId)) return;
    if (!this.drag) return;
    this.machine.cancel();
    this.cleanupDrag();
    this.machine.reset();
  }

  cleanupDrag() {
    this.renderer.clearPreview();
    this.drag?.ghost.remove();
    this.drag?.source.classList.remove('drag-source-hidden');
    this.drag = null;
    this.pointer.release();
    this.snapper.reset();
  }

  destroy() {
    this.cleanupDrag();
    this.listeners.destroy();
  }

  moveGhost(x, y) {
    const d = this.drag;
    const originX = x - d.anchorCol * d.cell - d.cell * 0.5;
    const originY = y - d.anchorRow * d.cell - d.cell * 0.5 - d.lift;
    d.ghost.style.transform = `translate3d(${originX}px, ${originY}px, 0)`;
    const snap = this.snapper.snap(originX, originY, d.cell, d.piece.shape);
    const snapKey = `${snap.row}:${snap.col}:${Math.round(snap.confidence * 10)}`;
    if (snapKey === d.lastSnapKey) return;
    d.lastSnapKey = snapKey;
    d.row = snap.row;
    d.col = snap.col;
    const state = this.getState();
    const remainingTray = state.tray.filter((_, index) => index !== d.pieceIndex);
    const preview = this.renderer.showPreview(state.board, d.piece.shape, snap.row, snap.col, remainingTray, { snapConfidence: snap.confidence });
    d.preview = preview;
    d.valid = Boolean(preview.valid && snap.confidence >= 0.10);
    this.machine.set(d.valid ? DRAG_STATE.VALID_PREVIEW : DRAG_STATE.INVALID_PREVIEW);
    d.ghost.classList.toggle('drag-valid', d.valid);
    d.ghost.classList.toggle('drag-invalid', !d.valid);
    d.ghost.style.setProperty('--snap-confidence', String(snap.confidence.toFixed(2)));
  }

  dragShake() {
    const card = document.getElementById('gameCard');
    if (!card) return;
    card.animate([
      { transform: 'translateX(0)' },
      { transform: 'translateX(-6px)' },
      { transform: 'translateX(6px)' },
      { transform: 'translateX(0)' }
    ], { duration: 150, easing: 'ease-out' });
  }
}

export function adaptiveLift(cellSize, shape, viewportHeight) {
  const shapeBoost = Math.max(shape.width, shape.height) >= 4 ? 0.35 : 0;
  const compactFactor = viewportHeight < 700 ? 1.72 : 2.10 + shapeBoost;
  return Math.min(118, Math.max(70, cellSize * compactFactor));
}

export function dragDistanceThreshold(width = window.innerWidth) {
  return width < 420 ? 6 : 8;
}

function pointFromEvent(event) {
  return { x: event.clientX, y: event.clientY, time: performance.now() };
}

export { DRAG_STATE, DragStateMachine, PointerTracker, SnapCalculator };
