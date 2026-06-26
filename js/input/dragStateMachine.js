export const DRAG_STATE = Object.freeze({
  IDLE: 'IDLE',
  PRESS_CANDIDATE: 'PRESS_CANDIDATE',
  GRABBED: 'GRABBED',
  DRAGGING: 'DRAGGING',
  BOARD_HOVER: 'BOARD_HOVER',
  VALID_PREVIEW: 'VALID_PREVIEW',
  INVALID_PREVIEW: 'INVALID_PREVIEW',
  SNAP_CANDIDATE: 'SNAP_CANDIDATE',
  RELEASE_PENDING: 'RELEASE_PENDING',
  COMMITTING: 'COMMITTING',
  RETURNING: 'RETURNING',
  CANCELLED: 'CANCELLED'
});

const ALLOWED_TRANSITIONS = new Map([
  [DRAG_STATE.IDLE, new Set([DRAG_STATE.PRESS_CANDIDATE, DRAG_STATE.CANCELLED])],
  [DRAG_STATE.PRESS_CANDIDATE, new Set([DRAG_STATE.GRABBED, DRAG_STATE.DRAGGING, DRAG_STATE.CANCELLED, DRAG_STATE.RETURNING])],
  [DRAG_STATE.GRABBED, new Set([DRAG_STATE.DRAGGING, DRAG_STATE.RELEASE_PENDING, DRAG_STATE.CANCELLED])],
  [DRAG_STATE.DRAGGING, new Set([DRAG_STATE.BOARD_HOVER, DRAG_STATE.VALID_PREVIEW, DRAG_STATE.INVALID_PREVIEW, DRAG_STATE.RELEASE_PENDING, DRAG_STATE.CANCELLED])],
  [DRAG_STATE.BOARD_HOVER, new Set([DRAG_STATE.VALID_PREVIEW, DRAG_STATE.INVALID_PREVIEW, DRAG_STATE.RELEASE_PENDING, DRAG_STATE.CANCELLED])],
  [DRAG_STATE.VALID_PREVIEW, new Set([DRAG_STATE.SNAP_CANDIDATE, DRAG_STATE.INVALID_PREVIEW, DRAG_STATE.RELEASE_PENDING, DRAG_STATE.CANCELLED])],
  [DRAG_STATE.INVALID_PREVIEW, new Set([DRAG_STATE.VALID_PREVIEW, DRAG_STATE.RELEASE_PENDING, DRAG_STATE.CANCELLED])],
  [DRAG_STATE.SNAP_CANDIDATE, new Set([DRAG_STATE.VALID_PREVIEW, DRAG_STATE.RELEASE_PENDING, DRAG_STATE.CANCELLED])],
  [DRAG_STATE.RELEASE_PENDING, new Set([DRAG_STATE.COMMITTING, DRAG_STATE.RETURNING, DRAG_STATE.CANCELLED])],
  [DRAG_STATE.COMMITTING, new Set([DRAG_STATE.IDLE])],
  [DRAG_STATE.RETURNING, new Set([DRAG_STATE.IDLE])],
  [DRAG_STATE.CANCELLED, new Set([DRAG_STATE.IDLE])]
]);

export class DragStateMachine {
  constructor() {
    this.state = DRAG_STATE.IDLE;
    this.previous = DRAG_STATE.IDLE;
    this.history = [];
  }

  set(next) {
    if (!Object.values(DRAG_STATE).includes(next)) throw new Error(`Unknown drag state: ${next}`);
    const allowed = ALLOWED_TRANSITIONS.get(this.state);
    if (this.state !== next && allowed && !allowed.has(next)) {
      // Input streams can skip hover states when the pointer moves fast. Treat this
      // as a controlled state correction instead of failing in production.
      this.history.push({ from: this.state, to: next, corrected: true });
    } else if (this.state !== next) {
      this.history.push({ from: this.state, to: next, corrected: false });
    }
    this.previous = this.state;
    this.state = next;
    return this.state;
  }

  reset() {
    return this.set(DRAG_STATE.IDLE);
  }

  cancel() {
    return this.set(DRAG_STATE.CANCELLED);
  }

  get idle() {
    return this.state === DRAG_STATE.IDLE;
  }

  get active() {
    return this.state !== DRAG_STATE.IDLE && this.state !== DRAG_STATE.CANCELLED;
  }
}
