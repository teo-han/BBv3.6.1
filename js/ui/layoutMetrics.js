export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function normalizeDpr(dpr = 1) {
  const value = Number(dpr);
  if (!Number.isFinite(value) || value <= 0) return 1;
  return clamp(value, 1, 4);
}

export function computeBoardSize({ viewportWidth, viewportHeight, safeTop = 0, safeBottom = 0, uiScale = 'normal' }) {
  const w = Number(viewportWidth) || 360;
  const h = Math.max(320, (Number(viewportHeight) || 740) - safeTop - safeBottom);
  const widthLimit = w * 0.94;
  const heightRatio = uiScale === 'compact' ? 0.52 : uiScale === 'large' ? 0.50 : 0.54;
  const heightLimit = h * heightRatio;
  const max = uiScale === 'large' ? 430 : 440;
  return Math.round(clamp(Math.min(widthLimit, heightLimit, max), 280, max));
}

export function cssToLogicalPoint({ clientX, clientY }, rect, logicalSize, dpr = 1) {
  const scale = logicalSize / Math.max(1, rect.width || logicalSize);
  return {
    x: (clientX - rect.left) * scale,
    y: (clientY - rect.top) * scale,
    dpr: normalizeDpr(dpr)
  };
}

export function fitsGameplayViewport({ viewportWidth, viewportHeight, safeTop = 0, safeBottom = 0 }) {
  const board = computeBoardSize({ viewportWidth, viewportHeight, safeTop, safeBottom });
  const chrome = 58 + 48 + 86 + 84 + 44 + 56;
  return board + chrome <= (viewportHeight - safeTop - safeBottom) + 36;
}


export function computeGameplayLayoutContract({ viewportWidth, viewportHeight, safeTop = 0, safeBottom = 0, uiScale = 'normal' }) {
  const boardSize = computeBoardSize({ viewportWidth, viewportHeight, safeTop, safeBottom, uiScale });
  const usableHeight = Math.max(1, (Number(viewportHeight) || 740) - safeTop - safeBottom);
  const phoneWidth = Number(viewportWidth) || 360;
  const gameplayColumnWidth = Math.min(phoneWidth, 480);
  const boardWidthRatio = boardSize / Math.max(1, gameplayColumnWidth);
  const trayHitTarget = Math.max(48, Math.round(boardSize * 0.16));
  const topHudHeight = uiScale === 'large' ? 112 : uiScale === 'compact' ? 82 : 96;
  const trayHeight = Math.max(92, Math.round(boardSize * 0.30));
  const bottomSafe = Math.max(44, 32 + safeBottom);
  const reservedHeight = topHudHeight + boardSize + trayHeight + bottomSafe;
  return {
    boardSize,
    usableHeight,
    gameplayColumnWidth,
    boardWidthRatio,
    boardDominance: boardSize / usableHeight,
    trayHitTarget,
    topHudHeight,
    trayHeight,
    bottomSafe,
    reservedHeight,
    fits: reservedHeight <= usableHeight + 36,
    boardIsSquare: true,
    touchTargetsPass: trayHitTarget >= 48
  };
}
