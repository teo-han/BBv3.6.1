import { COLORS, EMPTY, GRID_SIZE } from '../core/constants.js';
import { canPlace } from '../core/rules.js';
import { boardToMask } from '../engine/boardMask.js';
import { analyzeForPreview } from '../engine/blockAnalyzer.js';
import { blockAriaLabel, blockSkinClasses, blockSkinForTheme } from './blockSkin.js';
import { EffectsLayer } from './effectsLayer.js';
import { clearClassForTier, clearDurationForTier, clearTier, effectBudget, floatingVariantForTier } from './effectTiers.js';

export class Renderer {
  constructor({ boardEl, trayEl, floatingLayer, settings = {} }) {
    this.boardEl = boardEl;
    this.trayEl = trayEl;
    this.floatingLayer = floatingLayer;
    this.settings = { ...settings };
    this.previewCells = [];
    this.hintCells = [];
    this.effects = new EffectsLayer({ boardEl, floatingLayer, settings });
    this.lastState = null;
    this.lastVisualEffectId = 0;
    this.renderBoardShell();
  }

  updateSettings(settings = {}) {
    this.settings = { ...this.settings, ...settings };
    this.effects.updateSettings(this.settings);
  }

  render(state) {
    const visualChanged = (state.visualEffectId ?? 0) !== this.lastVisualEffectId;
    const hasClears = Array.isArray(state.lastClears) && state.lastClears.length > 0;
    const newVisualEffect = visualChanged && hasClears;
    const clears = newVisualEffect ? state.lastClears.slice() : [];
    const floating = visualChanged ? (state.floatingText ?? '') : '';
    this.renderBoard(state, { animateClears: newVisualEffect });
    this.renderTray(state);
    this.renderHint(state.hint, state.tray);
    this.effects.pressure(state);
    if (floating) this.floatText(floating, floatingVariant(floating));
    if (clears.length) {
      this.effects.placementBurst(clears, { lines: inferLinesFromClearCells(clears), combo: state.combo, perfect: /PERFECT/i.test(floating) });
    }
    this.lastVisualEffectId = state.visualEffectId ?? this.lastVisualEffectId;
    this.lastState = state;
  }

  renderBoardShell() {
    this.boardEl.replaceChildren();
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = document.createElement('div');
        cell.className = 'board-cell';
        cell.dataset.row = r;
        cell.dataset.col = c;
        cell.setAttribute('role', 'gridcell');
        this.boardEl.appendChild(cell);
      }
    }
  }

  renderBoard(state, { animateClears = true } = {}) {
    const cells = this.boardEl.children;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const index = r * GRID_SIZE + c;
        const value = state.board[r][c];
        const cell = cells[index];
        const old = cell.querySelector('.block');
        if (value === EMPTY) {
          if (old) old.remove();
        } else if (!old || old.dataset.value !== String(value)) {
          if (old) old.remove();
          cell.appendChild(this.block(value - 1));
        }
      }
    }
    if (animateClears && state.lastClears?.length) {
      const lineCount = inferLinesFromClearCells(state.lastClears);
      const tier = clearTier({ lines: lineCount, combo: state.combo, perfect: /PERFECT/i.test(state.floatingText ?? '') });
      const clearClass = clearClassForTier(tier);
      const duration = clearDurationForTier(tier, effectBudget(this.settings));
      for (const { row, col } of state.lastClears) {
        const cell = this.cellAt(row, col);
        cell?.classList.add(clearClass);
        this.effects.scheduler.after(duration, () => cell?.classList.remove(clearClass));
      }
    }
  }

  renderTray(state) {
    this.trayEl.replaceChildren();
    for (let i = 0; i < 3; i++) {
      const slot = document.createElement('div');
      slot.className = 'piece-slot';
      slot.dataset.slot = i;
      const piece = state.tray[i];
      if (!piece?.shape) {
        slot.classList.add('empty');
      } else {
        const pieceEl = this.createPieceElement(piece, i);
        if (!canPlace(state.board, piece.shape, 0, 0) && !state.metrics?.legalPlacementsByShape?.[piece.shape.name]) pieceEl.classList.add('low-fit');
        slot.appendChild(pieceEl);
      }
      this.trayEl.appendChild(slot);
    }
  }

  createPieceElement(piece, index, cellSize = null) {
    const el = document.createElement('div');
    el.className = 'piece';
    el.dataset.pieceIndex = index;
    el.dataset.shape = piece.shape.name;
    el.style.setProperty('--shape-w', piece.shape.width);
    el.style.setProperty('--shape-h', piece.shape.height);
    if (cellSize) el.style.setProperty('--piece-cell', `${cellSize}px`);
    else el.style.setProperty('--piece-cell', this.pieceCellSize(piece.shape));
    for (const cell of piece.shape.cells) {
      const mini = document.createElement('div');
      mini.className = 'piece-mini-cell';
      mini.style.setProperty('--x', cell.col);
      mini.style.setProperty('--y', cell.row);
      mini.appendChild(this.block(piece.color, { mini: true }));
      el.appendChild(mini);
    }
    return el;
  }

  block(colorIndex, options = {}) {
    const block = document.createElement('div');
    const skin = blockSkinForTheme(this.settings.theme, this.settings.highContrast);
    block.className = blockSkinClasses(colorIndex, {
      ...options,
      skin,
      colorblind: this.settings.colorblind,
      highContrast: this.settings.highContrast
    });
    block.dataset.value = String(colorIndex + 1);
    block.setAttribute('aria-label', blockAriaLabel(colorIndex));
    block.style.setProperty('--block-bg', COLORS[colorIndex % COLORS.length].css);
    block.style.setProperty('--block-pattern', `var(--block-pattern-${(colorIndex % COLORS.length) + 1}, transparent)`);
    return block;
  }

  pieceCellSize(shape) {
    const max = Math.max(shape.width, shape.height);
    if (max <= 2) return '31px';
    if (max === 3) return '28px';
    if (max === 4) return '24px';
    return '20px';
  }

  getBoardMetrics() {
    const rect = this.boardEl.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(this.boardEl).gap) || 0;
    const cell = (rect.width - gap * (GRID_SIZE - 1) - gap * 2) / GRID_SIZE;
    return { rect, gap, cell, innerLeft: rect.left + gap, innerTop: rect.top + gap };
  }

  showPreview(board, shape, row, col, remainingTray = [], options = {}) {
    this.clearPreview();
    const preview = {
      ...analyzeForPreview(boardToMask(board), shape, row, col, remainingTray.map((piece) => piece?.shape ?? piece).filter(Boolean)),
      snapConfidence: Number.isFinite(options.snapConfidence) ? options.snapConfidence : 1
    };
    const valid = preview.valid;
    for (const sc of shape.cells) {
      const r = row + sc.row;
      const c = col + sc.col;
      const cell = this.cellAt(r, c);
      if (cell) {
        cell.classList.add(valid ? 'preview-valid' : 'preview-invalid');
        cell.classList.toggle('preview-low-confidence', preview.snapConfidence < 0.38);
        if (!valid && preview.reason) cell.dataset.invalidReason = preview.reason;
        if (valid && preview.comboHeat >= 0.58) cell.classList.add('preview-combo-heat');
        this.previewCells.push(cell);
      }
    }
    if (valid) {
      const clearClass = preview.isRainbowCandidate ? 'preview-rainbow-clear' : preview.isMultiClear ? 'preview-mega-clear' : preview.isSingleClear ? 'preview-clear' : 'preview-valid';
      for (const r of preview.projectedRows ?? preview.rows ?? []) {
        for (let c = 0; c < GRID_SIZE; c++) this.addPreviewCell(r, c, clearClass);
      }
      for (const c of preview.projectedCols ?? preview.cols ?? []) {
        for (let r = 0; r < GRID_SIZE; r++) this.addPreviewCell(r, c, clearClass);
      }
    }
    this.currentPreview = preview;
    return preview;
  }

  addPreviewCell(row, col, className) {
    const target = this.cellAt(row, col);
    if (!target) return;
    target.classList.add('preview-valid', className);
    this.previewCells.push(target);
  }

  clearPreview() {
    const classes = ['preview-valid', 'preview-invalid', 'preview-clear', 'preview-mega-clear', 'preview-rainbow-clear', 'preview-combo-heat', 'preview-low-confidence'];
    this.previewCells.forEach((cell) => { cell.classList.remove(...classes); delete cell.dataset.invalidReason; });
    Array.from(this.boardEl.children).forEach((cell) => { cell.classList.remove(...classes); delete cell.dataset.invalidReason; });
    this.previewCells = [];
    this.currentPreview = null;
  }

  renderHint(hint, tray) {
    this.clearHint();
    if (!hint) return;
    const shape = tray[hint.pieceIndex]?.shape;
    if (!shape) return;
    for (const cell of shape.cells) {
      const target = this.cellAt(hint.row + cell.row, hint.col + cell.col);
      if (target) {
        target.classList.add('hint-cell');
        this.hintCells.push(target);
      }
    }
    const piece = this.trayEl.querySelector(`[data-piece-index="${hint.pieceIndex}"]`);
    if (piece) piece.classList.add('hint-piece');
  }

  clearHint() {
    this.hintCells.forEach((cell) => cell.classList.remove('hint-cell'));
    this.hintCells = [];
    this.trayEl.querySelectorAll('.piece').forEach((piece) => { piece.classList.remove('hint-piece'); });
  }

  cellAt(row, col) {
    if (row < 0 || col < 0 || row >= GRID_SIZE || col >= GRID_SIZE) return null;
    return this.boardEl.children[row * GRID_SIZE + col];
  }

  floatText(text, variant = 'normal') {
    this.effects.announce(text, variant);
  }
}

function inferLinesFromClearCells(cells = []) {
  if (!cells.length) return 0;
  const rows = new Map();
  const cols = new Map();
  for (const cell of cells) {
    rows.set(cell.row, (rows.get(cell.row) ?? 0) + 1);
    cols.set(cell.col, (cols.get(cell.col) ?? 0) + 1);
  }
  return [...rows.values()].filter((v) => v >= GRID_SIZE).length + [...cols.values()].filter((v) => v >= GRID_SIZE).length;
}

function floatingVariant(text = '') {
  const tier = /PERFECT/i.test(text) ? 'perfect' : /MEGA/i.test(text) ? 'rainbow' : /COMBO/i.test(text) ? 'combo' : 'single';
  return floatingVariantForTier(tier);
}
