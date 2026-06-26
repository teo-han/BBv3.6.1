export class ListenerBag {
  constructor() {
    this.cleanups = [];
  }

  listen(target, type, handler, options) {
    if (!target || typeof target.addEventListener !== 'function') return () => {};
    target.addEventListener(type, handler, options);
    const cleanup = () => target.removeEventListener(type, handler, options);
    this.cleanups.push(cleanup);
    return cleanup;
  }

  destroy() {
    const cleanups = this.cleanups.splice(0);
    for (const cleanup of cleanups.reverse()) cleanup();
  }

  get size() {
    return this.cleanups.length;
  }
}

export function listen(target, type, handler, options) {
  const bag = new ListenerBag();
  const cleanup = bag.listen(target, type, handler, options);
  return { cleanup, destroy: () => bag.destroy() };
}
