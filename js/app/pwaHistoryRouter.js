export const DEFAULT_ROUTE_STATE = Object.freeze({
  route: 'home',
  modal: null,
  mode: 'classic',
  timestamp: 0
});

const ROUTES = new Set(['home', 'modes', 'themes', 'daily', 'game', 'adventure']);
const MODALS = new Set([null, 'settings', 'result', 'pause', 'levelDetail']);
const HOME_BACK_WINDOW_MS = 1800;

export function normalizeRouteState(state = {}) {
  const route = ROUTES.has(state.route) ? state.route : DEFAULT_ROUTE_STATE.route;
  const modal = MODALS.has(state.modal ?? null) ? (state.modal ?? null) : null;
  const mode = typeof state.mode === 'string' && state.mode ? state.mode : DEFAULT_ROUTE_STATE.mode;
  const timestamp = Number.isFinite(state.timestamp) ? state.timestamp : Date.now();
  return { route, modal, mode, timestamp };
}

export function sameRouteState(a = {}, b = {}) {
  const left = normalizeRouteState(a);
  const right = normalizeRouteState(b);
  return left.route === right.route && left.modal === right.modal && left.mode === right.mode;
}

export class PwaHistoryRouter {
  constructor({
    win = globalThis.window,
    history = win?.history,
    now = () => Date.now(),
    onApplyState = () => {},
    onPauseRequest = () => {},
    onHomeBackPrompt = () => {},
    onExitAllowed = () => {}
  } = {}) {
    this.win = win;
    this.history = history;
    this.now = now;
    this.onApplyState = onApplyState;
    this.onPauseRequest = onPauseRequest;
    this.onHomeBackPrompt = onHomeBackPrompt;
    this.onExitAllowed = onExitAllowed;
    this.current = normalizeRouteState(DEFAULT_ROUTE_STATE);
    this.lastHomeBack = 0;
    this.started = false;
    this.silent = false;
    this.handlePopState = this.handlePopState.bind(this);
  }

  start(initialState = DEFAULT_ROUTE_STATE) {
    this.current = normalizeRouteState({ ...DEFAULT_ROUTE_STATE, ...initialState, timestamp: this.now() });
    this.history?.replaceState?.(this.current, '', this.currentUrl());
    this.history?.pushState?.({ ...this.current, guard: true }, '', this.currentUrl());
    this.win?.addEventListener?.('popstate', this.handlePopState);
    this.started = true;
    this.onApplyState(this.current);
    return this.current;
  }

  navigate(nextState = {}, { replace = false } = {}) {
    return this.commit({ ...this.current, modal: null, ...nextState }, { replace });
  }

  openModal(modal, nextState = {}, { replace = false } = {}) {
    return this.commit({ ...this.current, ...nextState, modal }, { replace });
  }

  closeModal({ replace = false } = {}) {
    if (!this.current.modal) return this.current;
    return this.commit({ ...this.current, modal: null }, { replace });
  }

  commit(nextState, { replace = false } = {}) {
    const normalized = normalizeRouteState({ ...nextState, timestamp: this.now() });
    const duplicate = sameRouteState(this.current, normalized);
    this.current = normalized;
    if (this.history && !duplicate) {
      const fn = replace ? 'replaceState' : 'pushState';
      this.history[fn]?.(normalized, '', this.currentUrl());
    } else if (this.history && duplicate) {
      this.history.replaceState?.(normalized, '', this.currentUrl());
    }
    this.onApplyState(this.current);
    return this.current;
  }

  handlePopState(event = {}) {
    const desired = normalizeRouteState(event.state ?? DEFAULT_ROUTE_STATE);

    if (this.current.modal) {
      this.current = desired;
      this.onApplyState(desired);
      return;
    }

    if (this.current.route === 'game') {
      this.restoreCurrentGuard();
      this.current = normalizeRouteState({ ...this.current, modal: 'pause', timestamp: this.now() });
      this.history?.pushState?.(this.current, '', this.currentUrl());
      this.onPauseRequest(this.current);
      this.onApplyState(this.current);
      return;
    }

    if (this.current.route === 'home' && desired.route === 'home') {
      const elapsed = this.now() - this.lastHomeBack;
      if (elapsed <= HOME_BACK_WINDOW_MS) {
        this.onExitAllowed();
        return;
      }
      this.lastHomeBack = this.now();
      this.restoreCurrentGuard();
      this.onHomeBackPrompt();
      return;
    }

    this.current = desired;
    this.onApplyState(this.current);
  }

  restoreCurrentGuard() {
    this.history?.pushState?.({ ...this.current, guard: true }, '', this.currentUrl());
  }

  currentUrl() {
    return this.win?.location?.href ?? undefined;
  }

  destroy() {
    this.win?.removeEventListener?.('popstate', this.handlePopState);
  }
}

export { HOME_BACK_WINDOW_MS };
