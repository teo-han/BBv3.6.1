import { boardToMask } from './boardMask.js';
import { placementEvalsCached, simulateBestSequence } from './blockSearch.js';
import { analyzeMask } from './blockAnalyzer.js';

export function bestHint(board, pieces) {
  const mask = boardToMask(board);
  const current = analyzeMask(mask, pieces.map((p) => p?.shape).filter(Boolean));
  let best = null;
  let bestScore = -Infinity;
  for (let i = 0; i < pieces.length; i++) {
    const piece = pieces[i];
    if (!piece?.shape) continue;
    const remaining = pieces.filter((_, index) => index !== i).map((p) => p?.shape).filter(Boolean);
    for (const evalItem of placementEvalsCached(mask, piece.shape, 18)) {
      const future = simulateBestSequence(evalItem.result.maskRows, remaining, Math.min(2, remaining.length));
      const remainingPlayable = remaining.length === 0 || future.playable !== false;
      const pressureRelief = Math.max(-0.35, Math.min(0.45, current.danger - evalItem.dangerAfter));
      const explanation = explainHint(evalItem, future);
      const score = evalItem.score +
        evalItem.lineCount * 30 +
        evalItem.comboSetup * 46 +
        pressureRelief * 42 +
        future.lines * 31 +
        future.comboSetup * 42 +
        future.openArea * 22 -
        future.danger * 40 +
        (evalItem.result.perfectClear ? 110 : 0) -
        (remainingPlayable ? 0 : 150);
      if (score > bestScore) {
        bestScore = score;
        best = { pieceIndex: i, row: evalItem.row, col: evalItem.col, score, explanation, reasonKey: explanation };
      }
    }
  }
  return best;
}

function explainHint(evalItem, future) {
  if (evalItem.result.perfectClear) return 'perfect-clear';
  if (evalItem.lineCount >= 2) return 'multi-clear';
  if (evalItem.lineCount === 1) return 'line-clear';
  if (future.lines > 0) return 'future-clear';
  if (evalItem.reserve3x3) return 'reserve-safe';
  return 'board-open';
}
